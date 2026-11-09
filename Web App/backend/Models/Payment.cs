namespace ECashier.Models;

public class Payment
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int? FeeStructureId { get; set; }
    public string PaymentType { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Status { get; set; } = "Pending";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? PaidAt { get; set; }
    public string? ExternalReferenceId { get; set; }
    public string? Description { get; set; }
    
    public Student Student { get; set; } = null!;
    public FeeStructure? FeeStructure { get; set; }
}
