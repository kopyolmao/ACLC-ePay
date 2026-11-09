namespace ECashier.Models;

public class FeeStructure
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public string FeeType { get; set; } = string.Empty; // Tuition, Laboratory, Miscellaneous, etc.
    public string Semester { get; set; } = string.Empty; // e.g., "1st Sem 2024-2025"
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; } = 0;
    public decimal Balance => TotalAmount - PaidAmount;
    public DateTime DueDate { get; set; }
    public string Status { get; set; } = "Unpaid"; // Unpaid, Partial, Paid, Overdue
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    public Student Student { get; set; } = null!;
    public ICollection<PaymentPeriod> PaymentPeriods { get; set; } = new List<PaymentPeriod>();
}
