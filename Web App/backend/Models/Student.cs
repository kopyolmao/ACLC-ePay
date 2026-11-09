namespace ECashier.Models;

public class Student
{
    public int Id { get; set; }
    public string StudentNumber { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = "Student";
    public bool MustChangePassword { get; set; } = false;
    public string? Address { get; set; }
    public string? Course { get; set; }
    public string? YearLevel { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
    public ICollection<FeeStructure> FeeStructures { get; set; } = new List<FeeStructure>();
}
