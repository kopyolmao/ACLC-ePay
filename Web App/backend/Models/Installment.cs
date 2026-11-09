namespace ECashier.Models;

public class Installment
{
    public int Id { get; set; }
    public int FeeStructureId { get; set; }
    public string PeriodName { get; set; } = string.Empty; // Prelim, Midterm, Prefinal, Final
    public int InstallmentNumber { get; set; }
    public decimal Amount { get; set; }
    public DateTime DueDate { get; set; }
    public bool IsPaid { get; set; } = false;
    public DateTime? PaidAt { get; set; }
    
    public FeeStructure FeeStructure { get; set; } = null!;
}
