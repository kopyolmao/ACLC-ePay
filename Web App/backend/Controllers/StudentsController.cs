using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ECashier.Data;
using ECashier.Services;
using System.Security.Claims;

namespace ECashier.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class StudentsController : ControllerBase
{
    private readonly AppDbContext _context;

    public StudentsController(AppDbContext context)
    {
        _context = context;
    }

    // ACLC Mandaue college programs. Keep in sync with the admin student form.
    private static readonly string[] AllowedCourses =
    {
        "BS Information Technology",
        "BS Computer Science",
        "BS Business Administration",
        "BS Hospitality Management",
        "BS Accountancy"
    };

    private static readonly string[] AllowedYearLevels = { "1st Year", "2nd Year", "3rd Year", "4th Year" };

    private static string? NormalizeCourse(string? course)
    {
        if (string.IsNullOrWhiteSpace(course)) return null;

        var value = course.Trim();
        var alias = value.ToUpperInvariant() switch
        {
            "BSIT" => "BS Information Technology",
            "BSCS" => "BS Computer Science",
            "BSBA" => "BS Business Administration",
            "BSHM" => "BS Hospitality Management",
            "BSA" => "BS Accountancy",
            _ => value
        };

        return AllowedCourses.FirstOrDefault(c => c.Equals(alias, StringComparison.OrdinalIgnoreCase));
    }

    private static string? NormalizeYearLevel(string? yearLevel)
    {
        if (string.IsNullOrWhiteSpace(yearLevel)) return null;
        return AllowedYearLevels.FirstOrDefault(y => y.Equals(yearLevel.Trim(), StringComparison.OrdinalIgnoreCase));
    }

    [HttpGet]
    public async Task<IActionResult> GetAllStudents(
        [FromQuery] string? search,
        [FromQuery] string? course,
        [FromQuery] string? yearLevel,
        [FromQuery] string? role,
        [FromQuery] string? sortBy = "createdAt",
        [FromQuery] string? sortOrder = "desc")
    {
        var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
        if (userRole?.ToLower() != "admin")
            return Forbid();

        var query = _context.Students
            .Include(s => s.Payments)
            .Include(s => s.FeeStructures)
            .AsQueryable();

        // Search filter
        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.ToLower();
            query = query.Where(s => 
                s.FullName.ToLower().Contains(search) ||
                s.StudentNumber.ToLower().Contains(search) ||
                s.Email.ToLower().Contains(search));
        }

        // Course filter
        if (!string.IsNullOrWhiteSpace(course))
        {
            query = query.Where(s => s.Course == course);
        }

        // Year Level filter
        if (!string.IsNullOrWhiteSpace(yearLevel))
        {
            query = query.Where(s => s.YearLevel == yearLevel);
        }

        // Role filter
        if (!string.IsNullOrWhiteSpace(role))
        {
            query = query.Where(s => s.Role.ToLower() == role.ToLower());
        }

        var students = await query
            .Select(s => new
            {
                s.Id,
                s.StudentNumber,
                s.FullName,
                s.Email,
                s.Role,
                s.Address,
                s.Course,
                s.YearLevel,
                s.CreatedAt,
                TuitionRecords = s.FeeStructures.Count,
                PaidPayments = s.Payments.Count(p => p.Status == "Success"),
                TotalPaid = s.Payments.Where(p => p.Status == "Success").Sum(p => p.Amount),
                TotalFees = s.FeeStructures.Sum(f => f.TotalAmount)
            })
            .ToListAsync();

        // Sorting
        students = sortBy?.ToLower() switch
        {
            "name" => sortOrder == "asc" ? students.OrderBy(s => s.FullName).ToList() : students.OrderByDescending(s => s.FullName).ToList(),
            "studentnumber" => sortOrder == "asc" ? students.OrderBy(s => s.StudentNumber).ToList() : students.OrderByDescending(s => s.StudentNumber).ToList(),
            "course" => sortOrder == "asc" ? students.OrderBy(s => s.Course).ToList() : students.OrderByDescending(s => s.Course).ToList(),
            "totalpaid" => sortOrder == "asc" ? students.OrderBy(s => s.TotalPaid).ToList() : students.OrderByDescending(s => s.TotalPaid).ToList(),
            _ => sortOrder == "asc" ? students.OrderBy(s => s.CreatedAt).ToList() : students.OrderByDescending(s => s.CreatedAt).ToList()
        };

        return Ok(students);
    }

    [HttpGet("me")]
    public async Task<IActionResult> GetMyProfile()
    {
        var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
        
        var student = await _context.Students.FindAsync(userId);
        if (student == null)
            return NotFound(new { message = "Student not found" });

        return Ok(new
        {
            student.Id,
            student.StudentNumber,
            student.FullName,
            student.Email,
            student.Address,
            student.Course,
            student.YearLevel,
            student.Role
        });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateStudent(int id, [FromBody] UpdateStudentDto dto)
    {
        try
        {
            Console.WriteLine($"[UpdateStudent] Received PUT request for student ID: {id}");
            Console.WriteLine($"[UpdateStudent] DTO: FullName={dto.FullName}, Email={dto.Email}, Address={dto.Address}, Course={dto.Course}, YearLevel={dto.YearLevel}");
            
            var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            Console.WriteLine($"[UpdateStudent] User Role: {userRole}, User ID: {userId}");
            
            // Allow admin or the student themselves to update
            if (userRole?.ToLower() != "admin" && userId != id)
            {
                Console.WriteLine($"[UpdateStudent] Authorization failed: User {userId} cannot update student {id}");
                return Forbid();
            }

            Console.WriteLine($"[UpdateStudent] Finding student with ID: {id}");
            var student = await _context.Students.FindAsync(id);
            if (student == null)
            {
                Console.WriteLine($"[UpdateStudent] Student not found with ID: {id}");
                return NotFound(new { message = "Student not found" });
            }

            Console.WriteLine($"[UpdateStudent] Found student: {student.FullName} ({student.StudentNumber})");
            Console.WriteLine($"[UpdateStudent] Updating student fields...");
            
            // Check if email is being changed to a different email that already exists
            if (dto.Email != null && dto.Email != student.Email)
            {
                var emailExists = await _context.Students.AnyAsync(s => s.Email == dto.Email && s.Id != id);
                if (emailExists)
                {
                    Console.WriteLine($"[UpdateStudent] Email {dto.Email} already exists for another student");
                    return BadRequest(new { message = "This email is already registered by another student" });
                }
                student.Email = dto.Email;
            }
            
            student.FullName = dto.FullName ?? student.FullName;
            student.Address = dto.Address;
            if (userRole?.ToLower() == "admin")
            {
                if (!string.IsNullOrWhiteSpace(dto.Course) && NormalizeCourse(dto.Course) == null)
                    return BadRequest(new { message = "Select a valid ACLC Mandaue course." });
                if (!string.IsNullOrWhiteSpace(dto.YearLevel) && NormalizeYearLevel(dto.YearLevel) == null)
                    return BadRequest(new { message = "Select a valid year level (1st to 4th Year)." });

                student.Course = NormalizeCourse(dto.Course);
                student.YearLevel = NormalizeYearLevel(dto.YearLevel);
            }

            Console.WriteLine($"[UpdateStudent] Saving changes to database...");
            await _context.SaveChangesAsync();
            Console.WriteLine($"[UpdateStudent] Successfully updated student {id}");

            return Ok(new { message = "Student updated successfully", student });
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[UpdateStudent] ERROR: {ex.Message}");
            Console.WriteLine($"[UpdateStudent] Stack Trace: {ex.StackTrace}");
            Console.WriteLine($"[UpdateStudent] Inner Exception: {ex.InnerException?.Message}");
            return StatusCode(500, new { message = "Internal server error", error = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteStudent(int id)
    {
        var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
        if (userRole?.ToLower() != "admin")
            return Forbid();

        var currentUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "0");
        if (id == currentUserId)
            return BadRequest(new { message = "You cannot delete your own account" });

        var student = await _context.Students
            .Include(s => s.Payments)
            .Include(s => s.FeeStructures)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (student == null)
            return NotFound(new { message = "Student not found" });

        if (student.Role.Equals("Admin", StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { message = "Admin accounts cannot be deleted" });

        // Delete related records
        _context.Payments.RemoveRange(student.Payments);
        _context.FeeStructures.RemoveRange(student.FeeStructures);
        _context.Students.Remove(student);

        await _context.SaveChangesAsync();

        return Ok(new { message = "Student deleted successfully" });
    }

    [HttpPost("{id}/reset-password")]
    public async Task<IActionResult> ResetPassword(int id, [FromServices] IEmailService emailService)
    {
        var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
        if (userRole?.ToLower() != "admin")
            return Forbid();

        var student = await _context.Students.FindAsync(id);
        if (student == null)
            return NotFound(new { message = "Student not found" });

        var defaultPassword = "stud123";
        student.PasswordHash = BCrypt.Net.BCrypt.HashPassword(defaultPassword);
        await _context.SaveChangesAsync();

        try
        {
            await emailService.SendPasswordResetEmailAsync(student.Email, student.FullName, defaultPassword);
            return Ok(new { message = "Password reset to 'stud123' successfully. Email notification sent." });
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Failed to send email: {ex.Message}");
            return Ok(new { message = "Password reset to 'stud123' successfully. Email notification failed." });
        }
    }

    [HttpPost("bulk-upload")]
    public async Task<IActionResult> BulkUploadStudents([FromBody] List<BulkStudentDto> students, [FromServices] IEmailService emailService)
    {
        var userRole = User.FindFirst(ClaimTypes.Role)?.Value;
        if (userRole?.ToLower() != "admin")
            return Forbid();

        var createdCount = 0;
        var skippedCount = 0;
        var emailsSent = 0;
        var errors = new List<string>();

        foreach (var dto in students)
        {
            try
            {
                // Check if student already exists
                if (await _context.Students.AnyAsync(s => s.Email == dto.Email || s.StudentNumber == dto.StudentNumber))
                {
                    skippedCount++;
                    errors.Add($"Student {dto.StudentNumber} already exists");
                    continue;
                }

                var course = NormalizeCourse(dto.Course);
                var yearLevel = NormalizeYearLevel(dto.YearLevel);
                if (!string.IsNullOrWhiteSpace(dto.Course) && course == null)
                {
                    skippedCount++;
                    errors.Add($"Student {dto.StudentNumber}: invalid course");
                    continue;
                }
                if (!string.IsNullOrWhiteSpace(dto.YearLevel) && yearLevel == null)
                {
                    skippedCount++;
                    errors.Add($"Student {dto.StudentNumber}: invalid year level");
                    continue;
                }

                var defaultPassword = "stud123";
                var student = new ECashier.Models.Student
                {
                    StudentNumber = dto.StudentNumber,
                    FullName = dto.FullName,
                    Email = dto.Email,
                    Address = dto.Address,
                    Course = course,
                    YearLevel = yearLevel,
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword(defaultPassword),
                    Role = "Student",
                    MustChangePassword = true,
                    CreatedAt = DateTime.UtcNow
                };

                _context.Students.Add(student);
                await _context.SaveChangesAsync();
                createdCount++;

                // Send welcome email
                try
                {
                    await emailService.SendWelcomeEmailAsync(student.Email, student.FullName, student.StudentNumber, defaultPassword);
                    emailsSent++;
                }
                catch (Exception emailEx)
                {
                    Console.WriteLine($"Failed to send welcome email to {student.Email}: {emailEx.Message}");
                }
            }
            catch (Exception ex)
            {
                errors.Add($"Error creating student {dto.StudentNumber}: {ex.Message}");
                skippedCount++;
            }
        }

        return Ok(new
        {
            message = $"Bulk upload completed. Created: {createdCount}, Skipped: {skippedCount}, Emails sent: {emailsSent}",
            createdCount,
            skippedCount,
            emailsSent,
            errors
        });
    }
}

public record UpdateStudentDto(string? FullName, string? Email, string? Address, string? Course, string? YearLevel);
public record BulkStudentDto(string StudentNumber, string FullName, string Email, string? Address, string? Course, string? YearLevel);
