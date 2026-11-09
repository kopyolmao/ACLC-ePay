using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ECashier.Data;
using System.Security.Claims;

namespace ECashier.Controllers;

[ApiController]
[Route("api/auth")]
public class PasswordController : ControllerBase
{
    private readonly AppDbContext _context;

    public PasswordController(AppDbContext context)
    {
        _context = context;
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest dto)
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            return Unauthorized(new { message = "Invalid user" });

        var student = await _context.Students.FindAsync(userId);
        if (student == null)
            return NotFound(new { message = "Student not found" });

        // Verify current password
        if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, student.PasswordHash))
            return BadRequest(new { message = "Current password is incorrect" });

        // Update password
        student.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        student.MustChangePassword = false;
        await _context.SaveChangesAsync();

        return Ok(new { message = "Password changed successfully" });
    }
}

public record ChangePasswordRequest(string CurrentPassword, string NewPassword);
