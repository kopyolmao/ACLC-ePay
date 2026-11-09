using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Options;
using ECashier.Models;

namespace ECashier.Services;

public interface IEmailService
{
    Task SendEmailAsync(string toEmail, string subject, string body);
    Task SendPasswordResetEmailAsync(string toEmail, string studentName, string newPassword);
    Task SendPaymentConfirmationEmailAsync(string toEmail, string studentName, decimal amount, string paymentType);
    Task SendWelcomeEmailAsync(string toEmail, string studentName, string studentNumber, string defaultPassword);
}

public class EmailService : IEmailService
{
    private readonly EmailSettings _emailSettings;

    public EmailService(IOptions<EmailSettings> emailSettings)
    {
        _emailSettings = emailSettings.Value;
    }

    public async Task SendEmailAsync(string toEmail, string subject, string body)
    {
        try
        {
            using var smtpClient = new SmtpClient(_emailSettings.SmtpServer, _emailSettings.SmtpPort)
            {
                EnableSsl = true,
                Credentials = new NetworkCredential(_emailSettings.Username, _emailSettings.Password)
            };

            var mailMessage = new MailMessage
            {
                From = new MailAddress(_emailSettings.SenderEmail, _emailSettings.SenderName),
                Subject = subject,
                Body = body,
                IsBodyHtml = true
            };

            mailMessage.To.Add(toEmail);

            await smtpClient.SendMailAsync(mailMessage);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Failed to send email: {ex.Message}");
            throw;
        }
    }

    public async Task SendPasswordResetEmailAsync(string toEmail, string studentName, string newPassword)
    {
        var subject = "Password Reset - E-Cashier System";
        var body = $@"
            <html>
            <body style='font-family: Arial, sans-serif;'>
                <div style='max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;'>
                    <div style='background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;'>
                        <h1 style='color: white; margin: 0;'>Password Reset</h1>
                    </div>
                    <div style='background: white; padding: 30px; border-radius: 0 0 10px 10px;'>
                        <p>Hello <strong>{studentName}</strong>,</p>
                        <p>Your password has been reset by an administrator.</p>
                        <div style='background-color: #f0f0f0; padding: 15px; border-radius: 5px; margin: 20px 0;'>
                            <p style='margin: 0;'><strong>New Password:</strong></p>
                            <p style='font-size: 24px; color: #667eea; font-weight: bold; margin: 10px 0;'>{newPassword}</p>
                        </div>
                        <p>Please login and change your password immediately for security purposes.</p>
                        <p style='color: #666; font-size: 12px; margin-top: 30px;'>
                            This is an automated email from E-Cashier System. Please do not reply.
                        </p>
                    </div>
                </div>
            </body>
            </html>
        ";

        await SendEmailAsync(toEmail, subject, body);
    }

    public async Task SendPaymentConfirmationEmailAsync(string toEmail, string studentName, decimal amount, string paymentType)
    {
        var subject = "Payment Confirmation - E-Cashier System";
        var body = $@"
            <html>
            <body style='font-family: Arial, sans-serif;'>
                <div style='max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;'>
                    <div style='background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;'>
                        <h1 style='color: white; margin: 0;'>Payment Successful</h1>
                    </div>
                    <div style='background: white; padding: 30px; border-radius: 0 0 10px 10px;'>
                        <p>Hello <strong>{studentName}</strong>,</p>
                        <p>Your payment has been successfully processed.</p>
                        <div style='background-color: #f0f0f0; padding: 20px; border-radius: 5px; margin: 20px 0;'>
                            <table style='width: 100%;'>
                                <tr>
                                    <td style='padding: 10px 0;'><strong>Payment Type:</strong></td>
                                    <td style='text-align: right;'>{paymentType}</td>
                                </tr>
                                <tr>
                                    <td style='padding: 10px 0;'><strong>Amount:</strong></td>
                                    <td style='text-align: right; font-size: 24px; color: #10b981; font-weight: bold;'>₱{amount:N2}</td>
                                </tr>
                                <tr>
                                    <td style='padding: 10px 0;'><strong>Date:</strong></td>
                                    <td style='text-align: right;'>{DateTime.Now:MMMM dd, yyyy hh:mm tt}</td>
                                </tr>
                            </table>
                        </div>
                        <p>Thank you for your payment!</p>
                        <p style='color: #666; font-size: 12px; margin-top: 30px;'>
                            This is an automated email from E-Cashier System. Please do not reply.
                        </p>
                    </div>
                </div>
            </body>
            </html>
        ";

        await SendEmailAsync(toEmail, subject, body);
    }

    public async Task SendWelcomeEmailAsync(string toEmail, string studentName, string studentNumber, string defaultPassword)
    {
        var subject = "Welcome to E-Cashier System";
        var body = $@"
            <html>
            <body style='font-family: Arial, sans-serif;'>
                <div style='max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;'>
                    <div style='background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;'>
                        <h1 style='color: white; margin: 0;'>Welcome to E-Cashier!</h1>
                    </div>
                    <div style='background: white; padding: 30px; border-radius: 0 0 10px 10px;'>
                        <p>Hello <strong>{studentName}</strong>,</p>
                        <p>Your account has been successfully created in the E-Cashier System.</p>
                        <div style='background-color: #f0f0f0; padding: 20px; border-radius: 5px; margin: 20px 0;'>
                            <h3 style='margin-top: 0; color: #667eea;'>Your Login Credentials:</h3>
                            <table style='width: 100%;'>
                                <tr>
                                    <td style='padding: 8px 0;'><strong>Student Number:</strong></td>
                                    <td style='text-align: right;'>{studentNumber}</td>
                                </tr>
                                <tr>
                                    <td style='padding: 8px 0;'><strong>Email:</strong></td>
                                    <td style='text-align: right;'>{toEmail}</td>
                                </tr>
                                <tr>
                                    <td style='padding: 8px 0;'><strong>Default Password:</strong></td>
                                    <td style='text-align: right; font-size: 20px; color: #667eea; font-weight: bold;'>{defaultPassword}</td>
                                </tr>
                            </table>
                        </div>
                        <div style='background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;'>
                            <p style='margin: 0; color: #856404;'><strong>⚠️ Important:</strong> Please login and change your password immediately for security purposes.</p>
                        </div>
                        <p>You can now access the E-Cashier System to view your balance, make payments, and track your payment history.</p>
                        <p style='color: #666; font-size: 12px; margin-top: 30px;'>
                            This is an automated email from E-Cashier System. Please do not reply.
                        </p>
                    </div>
                </div>
            </body>
            </html>
        ";

        await SendEmailAsync(toEmail, subject, body);
    }
}
