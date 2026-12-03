using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using ECashier.Data;
using ECashier.Models;
using ECashier.Services;

namespace ECashier.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PaymentsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _config;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ReceiptPdfService _pdfService;
    private readonly IEmailService _emailService;

    public PaymentsController(AppDbContext context, IConfiguration config, IHttpClientFactory httpClientFactory, ReceiptPdfService pdfService, IEmailService emailService)
    {
        _context = context;
        _config = config;
        _httpClientFactory = httpClientFactory;
        _pdfService = pdfService;
        _emailService = emailService;
    }

    [Authorize]
    [HttpGet("history")]
    public async Task<IActionResult> GetHistory()
    {
        var studentId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var philippineTimeZone = TimeZoneInfo.FindSystemTimeZoneById("Singapore Standard Time"); // UTC+8 for Philippines
        
        var payments = await _context.Payments
            .Where(p => p.StudentId == studentId)
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync();

        var result = payments.Select(p => new
        {
            p.Id,
            p.PaymentType,
            p.Amount,
            p.Status,
            CreatedAt = TimeZoneInfo.ConvertTimeFromUtc(p.CreatedAt, philippineTimeZone),
            PaidAt = p.PaidAt.HasValue ? TimeZoneInfo.ConvertTimeFromUtc(p.PaidAt.Value, philippineTimeZone) : (DateTime?)null,
            p.Description
        });

        return Ok(result);
    }

    [Authorize]
    [HttpPost("initiate")]
    public async Task<IActionResult> InitiatePayment([FromBody] InitiatePaymentDto dto)
    {
        if (dto.Amount <= 0)
            return BadRequest(new { message = "Amount must be greater than zero" });

        var studentId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var student = await _context.Students.FindAsync(studentId);

        if (student == null)
            return NotFound(new { message = "Student not found" });

        if (dto.FeeStructureId.HasValue)
        {
            var fee = await _context.FeeStructures
                .Include(f => f.PaymentPeriods)
                .FirstOrDefaultAsync(f => f.Id == dto.FeeStructureId.Value && f.StudentId == studentId);

            if (fee == null)
                return BadRequest(new { message = "Fee not found for this student" });

            if (dto.Amount > fee.Balance)
                return BadRequest(new { message = "Amount exceeds the outstanding balance" });

            if (fee.PaymentPeriods.Count > 0)
            {
                var selected = dto.SelectedPeriodIds ?? new List<int>();
                if (selected.Count == 0)
                    return BadRequest(new { message = "Select at least one payment period" });

                var periods = fee.PaymentPeriods.Where(p => selected.Contains(p.Id)).ToList();
                if (periods.Count != selected.Count)
                    return BadRequest(new { message = "One or more payment periods are invalid" });
                if (periods.Any(p => p.IsPaid))
                    return BadRequest(new { message = "One or more selected periods are already paid" });
                if (Math.Round(periods.Sum(p => p.Amount), 2) != Math.Round(dto.Amount, 2))
                    return BadRequest(new { message = "Payment amount does not match the selected periods" });
            }
        }

        var payment = new Payment
        {
            StudentId = studentId,
            PaymentType = dto.PaymentType,
            Amount = dto.Amount,
            Description = dto.Description,
            Status = "Pending",
            FeeStructureId = dto.FeeStructureId
        };

        _context.Payments.Add(payment);
        await _context.SaveChangesAsync();

        // Store selected period IDs in description for later use
        if (dto.SelectedPeriodIds != null && dto.SelectedPeriodIds.Count > 0)
        {
            payment.Description = $"{dto.Description}|PERIODS:{string.Join(",", dto.SelectedPeriodIds)}";
            await _context.SaveChangesAsync();
        }

        Console.WriteLine($"Payment created with ID: {payment.Id}");
        Console.WriteLine($"Attempting PayMongo checkout...");

        try
        {
            var paymongoResponse = await CreatePayMongoCheckout(payment, student);
            payment.ExternalReferenceId = paymongoResponse.Id;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                paymentId = payment.Id,
                checkoutUrl = paymongoResponse.CheckoutUrl,
                externalReferenceId = paymongoResponse.Id
            });
        }
        catch (Exception ex)
        {
            Console.WriteLine($"PayMongo Error: {ex.Message}");
            Console.WriteLine($"Stack Trace: {ex.StackTrace}");
            payment.Status = "Failed";
            await _context.SaveChangesAsync();
            return StatusCode(500, new { message = "Payment initiation failed", error = ex.Message });
        }
    }

    [HttpPost("webhook")]
    public async Task<IActionResult> PayMongoWebhook()
    {
        using var reader = new StreamReader(Request.Body);
        var body = await reader.ReadToEndAsync();

        try
        {
            var webhookData = JsonSerializer.Deserialize<PayMongoWebhookDto>(body);
            
            if (webhookData?.Data?.Attributes?.Data?.Attributes?.ReferenceNumber == null)
                return BadRequest();

            var referenceId = webhookData.Data.Attributes.Data.Attributes.ReferenceNumber;
            var payment = await _context.Payments.FirstOrDefaultAsync(p => p.ExternalReferenceId == referenceId);

            if (payment == null)
                return NotFound();

            var eventType = webhookData.Data.Attributes.Type;
            
            if (eventType == "source.chargeable" || eventType == "payment.paid")
            {
                var wasAlreadySuccessful = payment.Status == "Success";
                payment.Status = "Success";
                payment.PaidAt ??= DateTime.UtcNow;

                if (!wasAlreadySuccessful)
                {
                    Console.WriteLine($"[Webhook] Payment {payment.Id} marked as Success");

                    if (payment.FeeStructureId.HasValue)
                    {
                        var selectedPeriodIds = ExtractPeriodIds(payment.Description);
                        await AllocatePaymentToFee(payment.FeeStructureId.Value, payment.Amount, selectedPeriodIds);
                    }

                    // Send payment confirmation email
                    Console.WriteLine($"[Webhook] Fetching student {payment.StudentId} for email notification");
                    var student = await _context.Students.FindAsync(payment.StudentId);
                    if (student != null)
                    {
                        Console.WriteLine($"[Webhook] Student found: {student.FullName}, Email: {student.Email}");
                        try
                        {
                            Console.WriteLine($"[Webhook] Sending payment confirmation email to {student.Email}");
                            await _emailService.SendPaymentConfirmationEmailAsync(student.Email, student.FullName, payment.Amount, payment.PaymentType);
                            Console.WriteLine($"[Webhook] Payment confirmation email sent successfully to {student.Email}");
                        }
                        catch (Exception emailEx)
                        {
                            Console.WriteLine($"[Webhook] Failed to send payment confirmation email: {emailEx.Message}");
                            Console.WriteLine($"[Webhook] Email error stack trace: {emailEx.StackTrace}");
                        }
                    }
                    else
                    {
                        Console.WriteLine($"[Webhook] Student not found with ID: {payment.StudentId}");
                    }
                }
            }
            else if (eventType == "payment.failed")
            {
                payment.Status = "Failed";
            }

            await _context.SaveChangesAsync();
            return Ok();
        }
        catch
        {
            return BadRequest();
        }
    }

    [Authorize]
    [HttpGet("all")]
    public async Task<IActionResult> GetAllPayments()
    {
        // Check if user is admin
        var userRole = User.FindFirstValue(ClaimTypes.Role);
        if (userRole?.ToLower() != "admin")
            return Forbid();

        var payments = await _context.Payments
            .Include(p => p.Student)
            .OrderByDescending(p => p.CreatedAt)
            .Select(p => new
            {
                p.Id,
                p.StudentId,
                StudentName = p.Student.FullName,
                StudentNumber = p.Student.StudentNumber,
                p.PaymentType,
                p.Amount,
                p.Status,
                p.CreatedAt,
                p.PaidAt,
                p.Description,
                p.ExternalReferenceId
            })
            .ToListAsync();

        return Ok(payments);
    }

    [Authorize]
    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdatePaymentStatus(int id, [FromBody] UpdateStatusDto dto)
    {
        // Check if user is admin
        var userRole = User.FindFirstValue(ClaimTypes.Role);
        if (userRole?.ToLower() != "admin")
            return Forbid();

        var payment = await _context.Payments.FindAsync(id);
        if (payment == null)
            return NotFound(new { message = "Payment not found" });

        var allowedStatuses = new[] { "Pending", "Success", "Failed", "Abandoned" };
        var nextStatus = allowedStatuses.FirstOrDefault(s => s.Equals(dto.Status, StringComparison.OrdinalIgnoreCase));
        if (nextStatus == null)
            return BadRequest(new { message = "Invalid payment status" });

        payment.Status = nextStatus;
        if (nextStatus == "Success" && payment.PaidAt == null)
        {
            payment.PaidAt = DateTime.UtcNow;
            
            Console.WriteLine($"[UpdateStatus] Payment {payment.Id} marked as Success");
            
            if (payment.FeeStructureId.HasValue)
            {
                var selectedPeriodIds = ExtractPeriodIds(payment.Description);
                await AllocatePaymentToFee(payment.FeeStructureId.Value, payment.Amount, selectedPeriodIds);
            }
            
            // Send payment confirmation email
            Console.WriteLine($"[UpdateStatus] Fetching student {payment.StudentId} for email notification");
            var student = await _context.Students.FindAsync(payment.StudentId);
            if (student != null)
            {
                Console.WriteLine($"[UpdateStatus] Student found: {student.FullName}, Email: {student.Email}");
                try
                {
                    Console.WriteLine($"[UpdateStatus] Sending payment confirmation email to {student.Email}");
                    await _emailService.SendPaymentConfirmationEmailAsync(student.Email, student.FullName, payment.Amount, payment.PaymentType);
                    Console.WriteLine($"[UpdateStatus] Payment confirmation email sent successfully to {student.Email}");
                }
                catch (Exception emailEx)
                {
                    Console.WriteLine($"[UpdateStatus] Failed to send payment confirmation email: {emailEx.Message}");
                    Console.WriteLine($"[UpdateStatus] Email error stack trace: {emailEx.StackTrace}");
                }
            }
            else
            {
                Console.WriteLine($"[UpdateStatus] Student not found with ID: {payment.StudentId}");
            }
        }

        await _context.SaveChangesAsync();
        return Ok(new { message = "Payment status updated", payment });
    }

    [Authorize]
    [HttpPost("{id}/check-status")]
    public async Task<IActionResult> CheckPaymentStatus(int id)
    {
        var studentId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var userRole = User.FindFirstValue(ClaimTypes.Role);
        
        var payment = await _context.Payments.FirstOrDefaultAsync(p => p.Id == id);

        if (payment == null)
            return NotFound(new { message = "Payment not found" });

        if (userRole?.ToLower() != "admin" && payment.StudentId != studentId)
            return Forbid();

        if (payment.Status != "Pending" || payment.ExternalReferenceId == null)
            return Ok(new { message = "Payment is not pending or has no reference ID" });

        try
        {
            var client = _httpClientFactory.CreateClient();
            var secretKey = _config["PayMongo:SecretKey"];
            var authToken = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{secretKey}:"));
            client.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Basic", authToken);

            var response = await client.GetAsync($"https://api.paymongo.com/v1/checkout_sessions/{payment.ExternalReferenceId}");
            
            if (response.IsSuccessStatusCode)
            {
                var content = await response.Content.ReadAsStringAsync();
                var json = JsonDocument.Parse(content);
                var attributes = json.RootElement.GetProperty("data").GetProperty("attributes");

                // Check if paid_at exists (means payment was completed)
                if (attributes.TryGetProperty("paid_at", out var paidAtElement) && paidAtElement.ValueKind != JsonValueKind.Null)
                {
                    payment.Status = "Success";
                    payment.PaidAt = DateTime.UtcNow;
                    
                    Console.WriteLine($"[CheckStatus] Payment {payment.Id} confirmed as Success");
                    
                    if (payment.FeeStructureId.HasValue)
                    {
                        var selectedPeriodIds = ExtractPeriodIds(payment.Description);
                        await AllocatePaymentToFee(payment.FeeStructureId.Value, payment.Amount, selectedPeriodIds);
                    }
                    
                    // Send payment confirmation email
                    Console.WriteLine($"[CheckStatus] Fetching student {payment.StudentId} for email notification");
                    var student = await _context.Students.FindAsync(payment.StudentId);
                    if (student != null)
                    {
                        Console.WriteLine($"[CheckStatus] Student found: {student.FullName}, Email: {student.Email}");
                        try
                        {
                            Console.WriteLine($"[CheckStatus] Sending payment confirmation email to {student.Email}");
                            await _emailService.SendPaymentConfirmationEmailAsync(student.Email, student.FullName, payment.Amount, payment.PaymentType);
                            Console.WriteLine($"[CheckStatus] Payment confirmation email sent successfully to {student.Email}");
                        }
                        catch (Exception emailEx)
                        {
                            Console.WriteLine($"[CheckStatus] Failed to send payment confirmation email: {emailEx.Message}");
                            Console.WriteLine($"[CheckStatus] Email error stack trace: {emailEx.StackTrace}");
                        }
                    }
                    else
                    {
                        Console.WriteLine($"[CheckStatus] Student not found with ID: {payment.StudentId}");
                    }
                    
                    await _context.SaveChangesAsync();
                    return Ok(new { message = "Payment confirmed as successful!", status = "Success" });
                }
                else
                {
                    var status = attributes.GetProperty("status").GetString();
                    if (status == "expired")
                    {
                        payment.Status = "Failed";
                        await _context.SaveChangesAsync();
                        return Ok(new { message = "Payment has expired", status = "Failed" });
                    }
                    else
                    {
                        return Ok(new { message = $"Payment is still {status}", status });
                    }
                }
            }
            else
            {
                return StatusCode(500, new { message = "Failed to check PayMongo status" });
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error checking payment status: {ex.Message}");
            return StatusCode(500, new { message = "Error checking payment status" });
        }
    }

    [Authorize]
    [HttpGet("{id}/receipt")]
    public async Task<IActionResult> DownloadReceipt(int id)
    {
        var studentId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var userRole = User.FindFirstValue(ClaimTypes.Role);
        
        var payment = await _context.Payments
            .Include(p => p.Student)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (payment == null)
            return NotFound(new { message = "Payment not found" });

        if (userRole?.ToLower() != "admin" && payment.StudentId != studentId)
            return Forbid();

        var pdfBytes = _pdfService.GenerateReceipt(payment, payment.Student);
        var fileName = $"Receipt_{payment.Id:D6}_{DateTime.Now:yyyyMMdd}.pdf";

        return File(pdfBytes, "application/pdf", fileName);
    }

    private async Task<PayMongoCheckoutResponse> CreatePayMongoCheckout(Payment payment, Student student)
    {
        Console.WriteLine("=== CreatePayMongoCheckout Started ===");
        Console.WriteLine($"Payment ID: {payment.Id}, Amount: {payment.Amount}");
        
        var client = _httpClientFactory.CreateClient();
        var apiKey = _config["PayMongo:SecretKey"];
        Console.WriteLine($"API Key: {apiKey?.Substring(0, 10)}...");
        
        var authToken = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{apiKey}:"));

        client.DefaultRequestHeaders.Add("Authorization", $"Basic {authToken}");

        var payload = new
        {
            data = new
            {
                attributes = new
                {
                    billing = new
                    {
                        name = student.FullName,
                        email = student.Email
                    },
                    line_items = new[]
                    {
                        new
                        {
                            currency = "PHP",
                            amount = (long)(payment.Amount * 100),
                            name = payment.PaymentType,
                            quantity = 1
                        }
                    },
                    payment_method_types = new[] { "gcash", "card", "paymaya" },
                    success_url = $"http://localhost:5173/payments/history?payment_id={payment.Id}&status=success",
                    cancel_url = $"http://localhost:5173/payments/history?payment_id={payment.Id}&status=cancelled",
                    description = $"{payment.PaymentType} - {payment.Description}",
                    reference_number = payment.Id.ToString()
                }
            }
        };

        Console.WriteLine($"Payload: {JsonSerializer.Serialize(payload)}");
        
        var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
        
        Console.WriteLine("Sending request to PayMongo...");
        var response = await client.PostAsync("https://api.paymongo.com/v1/checkout_sessions", content);

        var responseBody = await response.Content.ReadAsStringAsync();
        
        Console.WriteLine($"PayMongo Response Status: {response.StatusCode}");
        Console.WriteLine($"PayMongo Response Body: {responseBody}");

        if (!response.IsSuccessStatusCode)
            throw new Exception($"PayMongo API call failed: {responseBody}");

        var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
        var result = JsonSerializer.Deserialize<PayMongoApiResponse>(responseBody, options);

        return new PayMongoCheckoutResponse
        {
            Id = result!.Data.Id,
            CheckoutUrl = result.Data.Attributes.CheckoutUrl ?? ""
        };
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

    private async Task AllocatePaymentToFee(int feeStructureId, decimal amount, List<int> selectedPeriodIds)
    {
        var fee = await _context.FeeStructures
            .Include(f => f.PaymentPeriods)
            .FirstOrDefaultAsync(f => f.Id == feeStructureId);

        if (fee == null) return;

        fee.PaidAmount = Math.Min(fee.PaidAmount + amount, fee.TotalAmount);
        
        if (fee.PaidAmount >= fee.TotalAmount)
            fee.Status = "Paid";
        else if (fee.PaidAmount > 0)
            fee.Status = "Partial";

        // Mark selected periods as paid
        if (selectedPeriodIds != null && selectedPeriodIds.Count > 0)
        {
            foreach (var periodId in selectedPeriodIds)
            {
                var period = fee.PaymentPeriods.FirstOrDefault(p => p.Id == periodId);
                if (period != null && !period.IsPaid)
                {
                    period.IsPaid = true;
                    period.PaidAt = DateTime.UtcNow;
                }
            }
        }
        else
        {
            // Fallback: allocate to unpaid periods in order
            var remainingAmount = amount;
            foreach (var period in fee.PaymentPeriods.Where(p => !p.IsPaid))
            {
                if (remainingAmount > 0)
                {
                    if (remainingAmount >= period.Amount)
                    {
                        period.IsPaid = true;
                        period.PaidAt = DateTime.UtcNow;
                        remainingAmount -= period.Amount;
                    }
                    else
                    {
                        break;
                    }
                }
            }
        }
    }
}

public record InitiatePaymentDto(string PaymentType, decimal Amount, string? Description, int? FeeStructureId, List<int>? SelectedPeriodIds);
public record UpdateStatusDto(string Status);

public class PayMongoWebhookDto
{
    public WebhookData Data { get; set; } = null!;
}

public class WebhookData
{
    public WebhookAttributes Attributes { get; set; } = null!;
}

public class WebhookAttributes
{
    public string Type { get; set; } = string.Empty;
    public WebhookDataNested Data { get; set; } = null!;
}

public class WebhookDataNested
{
    public WebhookDataAttributes Attributes { get; set; } = null!;
}

public class WebhookDataAttributes
{
    public string ReferenceNumber { get; set; } = string.Empty;
}

public class PayMongoApiResponse
{
    public PayMongoData Data { get; set; } = null!;
}

public class PayMongoData
{
    public string Id { get; set; } = string.Empty;
    public PayMongoAttributes Attributes { get; set; } = null!;
}

public class PayMongoAttributes
{
    [JsonPropertyName("checkout_url")]
    public string? CheckoutUrl { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class PayMongoCheckoutResponse
{
    public string Id { get; set; } = string.Empty;
    public string CheckoutUrl { get; set; } = string.Empty;
}
