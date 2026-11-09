namespace ECashier.Models;

public class PaymentPeriod
{
    public int Id { get; set; }
    public int FeeStructureId { get; set; }
    public string PeriodName { get; set; } = string.Empty; // Prelim, Midterm, Prefinal, Final
    public decimal Amount { get; set; }
    public bool IsPaid { get; set; } = false;
    public DateTime? PaidAt { get; set; }
    
    public FeeStructure FeeStructure { get; set; } = null!;
}
