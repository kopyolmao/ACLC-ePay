using ECashier.Data;
using ECashier.Models;
using ECashier.Services;
using Microsoft.EntityFrameworkCore;
using Quartz;

namespace ECashier.Jobs;

public class PaymentStatusCheckJob : IJob
{
    private readonly AppDbContext _context;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<PaymentStatusCheckJob> _logger;
    private readonly IEmailService _emailService;

    public PaymentStatusCheckJob(AppDbContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration, ILogger<PaymentStatusCheckJob> logger, IEmailService emailService)
    {
        _context = context;
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;
        _emailService = emailService;
    }

    public async Task Execute(IJobExecutionContext context)
    {
        _logger.LogInformation("PaymentStatusCheckJob started at {time}", DateTime.UtcNow);

        var pendingPayments = await _context.Payments
            .Where(p => p.Status == "Pending" && p.ExternalReferenceId != null)
            .ToListAsync();

        _logger.LogInformation("Found {count} pending payments to check", pendingPayments.Count);

        foreach (var payment in pendingPayments)
        {
            try
            {
                var client = _httpClientFactory.CreateClient();
                var secretKey = _configuration["PayMongo:SecretKey"];
                var authToken = Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes($"{secretKey}:"));
                client.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Basic", authToken);

                var response = await client.GetAsync($"https://api.paymongo.com/v1/checkout_sessions/{payment.ExternalReferenceId}");
                
                if (response.IsSuccessStatusCode)
                {
                    var content = await response.Content.ReadAsStringAsync();
                    _logger.LogInformation("PayMongo response for payment {id}: {response}", payment.Id, content);
                    
                    var json = System.Text.Json.JsonDocument.Parse(content);
                    var attributes = json.RootElement.GetProperty("data").GetProperty("attributes");
                    
                    // Check if paid_at exists (means payment was completed)
                    if (attributes.TryGetProperty("paid_at", out var paidAtElement) && paidAtElement.ValueKind != System.Text.Json.JsonValueKind.Null)
                    {
                        payment.Status = "Success";
                        payment.PaidAt = DateTime.UtcNow;
                        
                        // Allocate payment to fee periods
                        if (payment.FeeStructureId.HasValue)
                        {
                            await AllocatePaymentToFee(payment);
                        }
                        
                        _logger.LogInformation("Payment {id} marked as Success (paid_at found)", payment.Id);
                        
                        // Send payment confirmation email
                        await SendPaymentConfirmationEmail(payment);
                    }
                    else
                    {
                        var status = attributes.GetProperty("status").GetString();
                        _logger.LogInformation("Payment {id} still has status: {status}, no paid_at", payment.Id, status);
                        
                        if (status == "expired")
                        {
                            payment.Status = "Failed";
                            _logger.LogInformation("Payment {id} marked as Failed (expired)", payment.Id);
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking payment {id}", payment.Id);
            }
        }

        await _context.SaveChangesAsync();
        _logger.LogInformation("PaymentStatusCheckJob completed at {time}", DateTime.UtcNow);
    }

    private async Task AllocatePaymentToFee(Payment payment)
    {
        var fee = await _context.FeeStructures
            .Include(f => f.PaymentPeriods)
            .FirstOrDefaultAsync(f => f.Id == payment.FeeStructureId);

        if (fee == null) return;

        fee.PaidAmount = Math.Min(fee.PaidAmount + payment.Amount, fee.TotalAmount);
        
        if (fee.PaidAmount >= fee.TotalAmount)
            fee.Status = "Paid";
        else if (fee.PaidAmount > 0)
            fee.Status = "Partial";

        // Extract selected period IDs from description
        var selectedPeriodIds = ExtractPeriodIds(payment.Description);
        
        if (selectedPeriodIds.Count > 0)
        {
            foreach (var periodId in selectedPeriodIds)
            {
                var period = fee.PaymentPeriods.FirstOrDefault(p => p.Id == periodId);
                if (period != null && !period.IsPaid)
                {
                    period.IsPaid = true;
                    period.PaidAt = DateTime.UtcNow;
                    _logger.LogInformation("Period {periodId} ({periodName}) marked as paid", period.Id, period.PeriodName);
                }
            }
        }
    }

    private List<int> ExtractPeriodIds(string? description)
    {
        if (string.IsNullOrEmpty(description)) return new List<int>();
        
        var parts = description.Split('|');
        if (parts.Length < 2) return new List<int>();
        
        var periodPart = parts.FirstOrDefault(p => p.StartsWith("PERIODS:"));
        if (periodPart == null) return new List<int>();
        
        var ids = periodPart.Replace("PERIODS:", "").Split(',');
        return ids.Select(id => int.TryParse(id, out var result) ? result : 0)
                  .Where(id => id > 0)
                  .ToList();
    }

    private async Task SendPaymentConfirmationEmail(Payment payment)
    {
        try
        {
            _logger.LogInformation("[Job] Fetching student {studentId} for email notification", payment.StudentId);
            var student = await _context.Students.FindAsync(payment.StudentId);
            
            if (student != null)
            {
                _logger.LogInformation("[Job] Student found: {name}, Email: {email}", student.FullName, student.Email);
                _logger.LogInformation("[Job] Sending payment confirmation email to {email}", student.Email);
                
                await _emailService.SendPaymentConfirmationEmailAsync(student.Email, student.FullName, payment.Amount, payment.PaymentType);
                
                _logger.LogInformation("[Job] Payment confirmation email sent successfully to {email}", student.Email);
            }
            else
            {
                _logger.LogWarning("[Job] Student not found with ID: {studentId}", payment.StudentId);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "[Job] Failed to send payment confirmation email for payment {paymentId}", payment.Id);
        }
    }
}
