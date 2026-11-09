using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using ECashier.Models;

namespace ECashier.Services;

public class ReceiptPdfService
{
    public byte[] GenerateReceipt(Payment payment, Student student)
    {
        QuestPDF.Settings.License = LicenseType.Community;

        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(50);
                page.DefaultTextStyle(x => x.FontSize(11));

                page.Header().Element(ComposeHeader);
                page.Content().Element(content => ComposeContent(content, payment, student));
                page.Footer().AlignCenter().Text(text =>
                {
                    text.Span("Generated on ");
                    text.Span(DateTime.Now.ToString("MMMM dd, yyyy hh:mm tt")).SemiBold();
                });
            });
        });

        return document.GeneratePdf();
    }

    void ComposeHeader(IContainer container)
    {
        container.Row(row =>
        {
            row.RelativeItem().Column(column =>
            {
                column.Item().Text("E-CASHIER PORTAL").FontSize(20).SemiBold().FontColor(Colors.Blue.Darken2);
                column.Item().Text("Official Payment Receipt").FontSize(12).FontColor(Colors.Grey.Darken1);
                column.Item().PaddingTop(5).Text("School Payment System").FontSize(9).FontColor(Colors.Grey.Medium);
            });

            row.ConstantItem(100).Height(50).Placeholder();
        });
    }

    void ComposeContent(IContainer container, Payment payment, Student student)
    {
        container.PaddingVertical(20).Column(column =>
        {
            column.Spacing(15);

            column.Item().Background(Colors.Blue.Lighten4).Padding(10).Row(row =>
            {
                row.RelativeItem().Text($"Receipt #{payment.Id:D6}").FontSize(16).SemiBold();
                row.RelativeItem().AlignRight().Text(GetStatusBadge(payment.Status)).FontSize(12).SemiBold();
            });

            column.Item().PaddingTop(10).Text("STUDENT INFORMATION").FontSize(13).SemiBold().FontColor(Colors.Blue.Darken2);
            column.Item().LineHorizontal(1).LineColor(Colors.Grey.Lighten2);
            column.Item().PaddingTop(5).Row(row =>
            {
                row.RelativeItem().Column(col =>
                {
                    col.Item().Row(r =>
                    {
                        r.ConstantItem(120).Text("Student Number:").SemiBold();
                        r.RelativeItem().Text(student.StudentNumber);
                    });
                    col.Item().Row(r =>
                    {
                        r.ConstantItem(120).Text("Full Name:").SemiBold();
                        r.RelativeItem().Text(student.FullName);
                    });
                    col.Item().Row(r =>
                    {
                        r.ConstantItem(120).Text("Email:").SemiBold();
                        r.RelativeItem().Text(student.Email);
                    });
                });
            });

            column.Item().PaddingTop(15).Text("PAYMENT DETAILS").FontSize(13).SemiBold().FontColor(Colors.Blue.Darken2);
            column.Item().LineHorizontal(1).LineColor(Colors.Grey.Lighten2);
            column.Item().PaddingTop(5).Column(col =>
            {
                col.Item().Row(r =>
                {
                    r.ConstantItem(150).Text("Payment Type:").SemiBold();
                    r.RelativeItem().Text(payment.PaymentType);
                });
                col.Item().Row(r =>
                {
                    r.ConstantItem(150).Text("Description:").SemiBold();
                    r.RelativeItem().Text(payment.Description ?? "N/A");
                });
                col.Item().Row(r =>
                {
                    r.ConstantItem(150).Text("Transaction Date:").SemiBold();
                    r.RelativeItem().Text(payment.CreatedAt.ToString("MMMM dd, yyyy hh:mm tt"));
                });
                if (payment.PaidAt.HasValue)
                {
                    col.Item().Row(r =>
                    {
                        r.ConstantItem(150).Text("Payment Date:").SemiBold();
                        r.RelativeItem().Text(payment.PaidAt.Value.ToString("MMMM dd, yyyy hh:mm tt"));
                    });
                }
                if (!string.IsNullOrEmpty(payment.ExternalReferenceId))
                {
                    col.Item().Row(r =>
                    {
                        r.ConstantItem(150).Text("Reference ID:").SemiBold();
                        r.RelativeItem().Text(payment.ExternalReferenceId).FontSize(9);
                    });
                }
            });

            column.Item().PaddingTop(20).Background(Colors.Grey.Lighten3).Padding(15).Row(row =>
            {
                row.RelativeItem().Text("TOTAL AMOUNT PAID").FontSize(14).SemiBold();
                row.RelativeItem().AlignRight().Text($"₱{payment.Amount:N2}").FontSize(18).SemiBold().FontColor(Colors.Green.Darken2);
            });

            column.Item().PaddingTop(20).BorderTop(1).BorderColor(Colors.Grey.Lighten2).PaddingTop(10).Column(col =>
            {
                col.Item().Text("IMPORTANT NOTES:").FontSize(10).SemiBold();
                col.Item().PaddingTop(5).Text("• This is an official receipt for your payment transaction.").FontSize(9);
                col.Item().Text("• Please keep this receipt for your records.").FontSize(9);
                col.Item().Text("• For any inquiries, please contact the school cashier office.").FontSize(9);
                if (payment.Status == "Success")
                {
                    col.Item().PaddingTop(5).Text("✓ Payment successfully processed and verified.").FontSize(9).FontColor(Colors.Green.Darken1).SemiBold();
                }
            });
        });
    }

    string GetStatusBadge(string status)
    {
        return status switch
        {
            "Success" => "✓ PAID",
            "Pending" => "⏳ PENDING",
            "Failed" => "✗ FAILED",
            _ => status.ToUpper()
        };
    }
}
