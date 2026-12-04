using ECashier.Data;
using Microsoft.EntityFrameworkCore;
using Quartz;

namespace ECashier.Jobs;

public class AbandonedPaymentJob : IJob
{
    private readonly AppDbContext _context;
    private readonly ILogger<AbandonedPaymentJob> _logger;

    public AbandonedPaymentJob(AppDbContext context, ILogger<AbandonedPaymentJob> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task Execute(IJobExecutionContext context)
    {
        _logger.LogInformation("AbandonedPaymentJob started at {time}", DateTime.UtcNow);

        var cutoffTime = DateTime.UtcNow.AddMinutes(-5);
        
        var stalePayments = await _context.Payments
            .Where(p => p.Status == "Pending" && p.CreatedAt < cutoffTime)
            .ToListAsync();

        _logger.LogInformation("Found {count} stale pending payments", stalePayments.Count);

        foreach (var payment in stalePayments)
        {
            payment.Status = "Failed";
            _logger.LogInformation("Payment {id} marked as Failed (stale pending)", payment.Id);
        }

        await _context.SaveChangesAsync();
        _logger.LogInformation("AbandonedPaymentJob completed at {time}", DateTime.UtcNow);
    }
}
