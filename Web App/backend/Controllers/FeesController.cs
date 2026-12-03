using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ECashier.Data;
using ECashier.Models;
using System.Security.Claims;

namespace ECashier.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class FeesController : ControllerBase
{
    private readonly AppDbContext _context;

    public FeesController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet("student/{studentId}")]
    public async Task<IActionResult> GetStudentFees(int studentId)
    {
        var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

        if (userRole?.ToLower() != "admin" && userId != studentId)
            return Forbid();

        var fees = await _context.FeeStructures
            .Include(f => f.PaymentPeriods)
            .Where(f => f.StudentId == studentId)
            .OrderByDescending(f => f.CreatedAt)
            .ToListAsync();

        var result = fees.Select(f => new
        {
            f.Id,
            f.FeeType,
            f.Semester,
            f.TotalAmount,
            f.PaidAmount,
            Balance = f.TotalAmount - f.PaidAmount,
            f.DueDate,
            f.Status,
            f.CreatedAt,
            PaymentPeriods = f.PaymentPeriods.Select(p => new
            {
                p.Id,
                p.PeriodName,
                p.Amount,
                p.IsPaid,
                p.PaidAt
            }).OrderBy(p => p.PeriodName).ToList()
        }).ToList();

        return Ok(result);
    }

    [HttpGet("my-balance")]
    public async Task<IActionResult> GetMyBalance()
    {
        var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

        var fees = await _context.FeeStructures
            .Include(f => f.PaymentPeriods)
            .Where(f => f.StudentId == userId)
            .ToListAsync();

        var summary = new
        {
            TotalDue = fees.Sum(f => f.TotalAmount),
            TotalPaid = fees.Sum(f => f.PaidAmount),
            TotalBalance = fees.Sum(f => f.Balance),
            OverdueAmount = fees.Where(f => f.DueDate < DateTime.UtcNow && f.Balance > 0).Sum(f => f.Balance),
            Fees = fees.Select(f => new
            {
                f.Id,
                f.FeeType,
                f.Semester,
                f.TotalAmount,
                f.PaidAmount,
                Balance = f.Balance,
                f.DueDate,
                f.Status,
                IsOverdue = f.DueDate < DateTime.UtcNow && f.Balance > 0,
                PaymentPeriods = f.PaymentPeriods.Select(p => new
                {
                    p.Id,
                    p.PeriodName,
                    p.Amount,
                    p.IsPaid,
                    p.PaidAt
                }).OrderBy(p => p.PeriodName)
            }).OrderBy(f => f.DueDate)
        };

        return Ok(summary);
    }

    [HttpPost("create")]
    public async Task<IActionResult> CreateFee([FromBody] CreateFeeRequest request)
    {
        var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
        if (userRole?.ToLower() != "admin")
            return Forbid();

        var student = await _context.Students.FindAsync(request.StudentId);
        if (student == null)
            return NotFound(new { message = "Student not found" });

        if (request.TotalAmount <= 0)
            return BadRequest(new { message = "Total amount must be greater than zero" });

        var isTuition = request.FeeType.Equals("Tuition", StringComparison.OrdinalIgnoreCase);
        var periods = request.PeriodAmounts?.Where(p => p.Amount > 0).ToList() ?? new List<PeriodAmountDto>();

        if (isTuition)
        {
            if (periods.Count == 0)
                return BadRequest(new { message = "Tuition fees require payment periods" });

            var periodTotal = periods.Sum(p => p.Amount);
            if (Math.Round(periodTotal, 2) != Math.Round(request.TotalAmount, 2))
                return BadRequest(new { message = "Payment periods must add up to the total amount" });
        }

        var fee = new FeeStructure
        {
            StudentId = request.StudentId,
            FeeType = request.FeeType,
            Semester = request.Semester,
            TotalAmount = request.TotalAmount,
            DueDate = request.DueDate,
            Status = "Unpaid"
        };

        _context.FeeStructures.Add(fee);
        await _context.SaveChangesAsync();

        if (isTuition)
        {
            foreach (var period in periods)
            {
                _context.PaymentPeriods.Add(new PaymentPeriod
                {
                    FeeStructureId = fee.Id,
                    PeriodName = period.PeriodName,
                    Amount = period.Amount
                });
            }
        }
        else
        {
            // Non-tuition fees are settled in one payment so students can pay them.
            _context.PaymentPeriods.Add(new PaymentPeriod
            {
                FeeStructureId = fee.Id,
                PeriodName = "Full Payment",
                Amount = request.TotalAmount
            });
        }

        await _context.SaveChangesAsync();

        return Ok(new { message = "Fee created successfully", feeId = fee.Id });
    }

    [HttpPut("{feeId}/allocate-payment")]
    public async Task<IActionResult> AllocatePayment(int feeId, [FromBody] AllocatePaymentRequest request)
    {
        var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
        if (userRole?.ToLower() != "admin")
            return Forbid();

        if (request.Amount <= 0)
            return BadRequest(new { message = "Amount must be greater than zero" });

        var fee = await _context.FeeStructures
            .Include(f => f.PaymentPeriods)
            .FirstOrDefaultAsync(f => f.Id == feeId);

        if (fee == null)
            return NotFound(new { message = "Fee not found" });

        if (request.Amount > fee.Balance)
            return BadRequest(new { message = "Payment amount exceeds balance" });

        fee.PaidAmount = Math.Min(fee.PaidAmount + request.Amount, fee.TotalAmount);
        
        if (fee.PaidAmount >= fee.TotalAmount)
            fee.Status = "Paid";
        else if (fee.PaidAmount > 0)
            fee.Status = "Partial";

        if (request.SelectedPeriodIds != null && request.SelectedPeriodIds.Count > 0)
        {
            foreach (var periodId in request.SelectedPeriodIds)
            {
                var period = fee.PaymentPeriods.FirstOrDefault(p => p.Id == periodId);
                if (period != null && !period.IsPaid)
                {
                    period.IsPaid = true;
                    period.PaidAt = DateTime.UtcNow;
                }
            }
        }

        await _context.SaveChangesAsync();

        return Ok(new { message = "Payment allocated successfully", newBalance = fee.Balance });
    }

    [HttpGet("all")]
    public async Task<IActionResult> GetAllFees()
    {
        var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
        if (userRole?.ToLower() != "admin")
            return Forbid();

        var fees = await _context.FeeStructures
            .Include(f => f.Student)
            .Include(f => f.PaymentPeriods)
            .OrderByDescending(f => f.CreatedAt)
            .Select(f => new
            {
                f.Id,
                f.StudentId,
                StudentNumber = f.Student.StudentNumber,
                StudentName = f.Student.FullName,
                f.FeeType,
                f.Semester,
                f.TotalAmount,
                f.PaidAmount,
                Balance = f.TotalAmount - f.PaidAmount,
                f.DueDate,
                f.Status,
                f.CreatedAt
            })
            .ToListAsync();

        return Ok(fees);
    }

    [HttpPost("bulk-upload")]
    public async Task<IActionResult> BulkUploadFees([FromBody] List<BulkFeeDto> fees)
    {
        var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
        if (userRole?.ToLower() != "admin")
            return Forbid();

        int created = 0;
        int skipped = 0;

        foreach (var feeDto in fees)
        {
            var student = await _context.Students.FirstOrDefaultAsync(s => s.StudentNumber == feeDto.StudentNumber);
            if (student == null || feeDto.TotalAmount <= 0)
            {
                skipped++;
                continue;
            }

            var existingFee = await _context.FeeStructures
                .FirstOrDefaultAsync(f => f.StudentId == student.Id && 
                                         f.FeeType == feeDto.FeeType && 
                                         f.Semester == feeDto.Semester);
            
            if (existingFee != null)
            {
                skipped++;
                continue;
            }

            var fee = new FeeStructure
            {
                StudentId = student.Id,
                FeeType = feeDto.FeeType,
                Semester = feeDto.Semester,
                TotalAmount = feeDto.TotalAmount,
                DueDate = feeDto.DueDate,
                Status = "Unpaid"
            };

            _context.FeeStructures.Add(fee);
            await _context.SaveChangesAsync();

            var periodAmounts = new (string Name, decimal Amount)[]
            {
                ("Prelim", feeDto.PrelimAmount),
                ("Midterm", feeDto.MidtermAmount),
                ("Prefinal", feeDto.PrefinalAmount),
                ("Final", feeDto.FinalAmount)
            };

            if (periodAmounts.Any(p => p.Amount > 0))
            {
                foreach (var period in periodAmounts.Where(p => p.Amount > 0))
                {
                    _context.PaymentPeriods.Add(new PaymentPeriod
                    {
                        FeeStructureId = fee.Id,
                        PeriodName = period.Name,
                        Amount = period.Amount
                    });
                }
            }
            else if (feeDto.FeeType.Equals("Tuition", StringComparison.OrdinalIgnoreCase))
            {
                var perPeriod = Math.Round(feeDto.TotalAmount / 4, 2);
                _context.PaymentPeriods.Add(new PaymentPeriod { FeeStructureId = fee.Id, PeriodName = "Prelim", Amount = perPeriod });
                _context.PaymentPeriods.Add(new PaymentPeriod { FeeStructureId = fee.Id, PeriodName = "Midterm", Amount = perPeriod });
                _context.PaymentPeriods.Add(new PaymentPeriod { FeeStructureId = fee.Id, PeriodName = "Prefinal", Amount = perPeriod });
                _context.PaymentPeriods.Add(new PaymentPeriod { FeeStructureId = fee.Id, PeriodName = "Final", Amount = feeDto.TotalAmount - (perPeriod * 3) });
            }
            else
            {
                _context.PaymentPeriods.Add(new PaymentPeriod
                {
                    FeeStructureId = fee.Id,
                    PeriodName = "Full Payment",
                    Amount = feeDto.TotalAmount
                });
            }

            await _context.SaveChangesAsync();
            created++;
        }

        return Ok(new { created, skipped });
    }
}

public class CreateFeeRequest
{
    public int StudentId { get; set; }
    public string FeeType { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public DateTime DueDate { get; set; }
    public List<PeriodAmountDto>? PeriodAmounts { get; set; }
}

public class PeriodAmountDto
{
    public string PeriodName { get; set; } = string.Empty;
    public decimal Amount { get; set; }
}

public class AllocatePaymentRequest
{
    public decimal Amount { get; set; }
    public List<int>? SelectedPeriodIds { get; set; }
}

public record BulkFeeDto(
    string StudentNumber,
    string FeeType,
    string Semester,
    decimal TotalAmount,
    DateTime DueDate,
    decimal PrelimAmount,
    decimal MidtermAmount,
    decimal PrefinalAmount,
    decimal FinalAmount
);
