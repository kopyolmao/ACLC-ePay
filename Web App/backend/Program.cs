using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;
using ECashier.Data;
using ECashier.Services;
using ECashier.Jobs;
using ECashier.Models;
using Quartz;

var builder = WebApplication.CreateBuilder(args);

// Add DbContext
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// Add JWT Authentication
var jwtKey = builder.Configuration["Jwt:Key"];
var jwtIssuer = builder.Configuration["Jwt:Issuer"];
var jwtAudience = builder.Configuration["Jwt:Audience"];

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey!))
        };
    });

builder.Services.AddAuthorization();

// Add HttpClient for PayMongo
builder.Services.AddHttpClient();

// Add Email Settings
builder.Services.Configure<EmailSettings>(builder.Configuration.GetSection("EmailSettings"));
builder.Services.AddScoped<IEmailService, EmailService>();

// Add PDF Service
builder.Services.AddScoped<ReceiptPdfService>();

// Add Quartz Cron Jobs
builder.Services.AddQuartz(q =>
{
    // Job 1: Check pending payment status every 30 seconds
    var jobKey1 = new JobKey("PaymentStatusCheckJob");
    q.AddJob<PaymentStatusCheckJob>(opts => opts.WithIdentity(jobKey1));
    q.AddTrigger(opts => opts
        .ForJob(jobKey1)
        .WithIdentity("PaymentStatusCheckJob-trigger")
        .WithSimpleSchedule(x => x
            .WithIntervalInSeconds(30)
            .RepeatForever()));

    // Job 2: Mark abandoned payments every 5 minutes
    var jobKey2 = new JobKey("AbandonedPaymentJob");
    q.AddJob<AbandonedPaymentJob>(opts => opts.WithIdentity(jobKey2));
    q.AddTrigger(opts => opts
        .ForJob(jobKey2)
        .WithIdentity("AbandonedPaymentJob-trigger")
        .WithCronSchedule("0 0/5 * * * ?"));
});

builder.Services.AddQuartzHostedService(q => q.WaitForJobsToComplete = true);

// Add Controllers
builder.Services.AddControllers();

// Add CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                  "http://localhost:5173",
                  "http://127.0.0.1:5173",
                  "http://localhost:3000",
                  "http://127.0.0.1:3000",
                  "http://localhost:8081")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// Add Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "E-Cashier API", Version = "v1" });
    
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme. Enter 'Bearer' [space] and then your token.",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// Configure middleware
app.UseSwagger();
app.UseSwaggerUI();

// Comment out HTTPS redirection for local development
// app.UseHttpsRedirection();
app.UseCors("AllowFrontend");
app.UseAuthentication();

// A user flagged for a mandatory password change may only call the change-password endpoint.
app.Use(async (context, next) =>
{
    var mustChange = context.User.FindFirst("mustChangePassword")?.Value;
    if (mustChange == "true" &&
        !context.Request.Path.StartsWithSegments("/api/auth/change-password"))
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        await context.Response.WriteAsJsonAsync(new { message = "Password change required" });
        return;
    }

    await next();
});

app.UseAuthorization();
app.MapControllers();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

    // Ensure a new or existing local database has the schema required for login
    // before querying or seeding accounts.
    await db.Database.MigrateAsync();

    // Collapse the old "Abandoned" status into Failed so only Pending/Success/Failed remain.
    await db.Database.ExecuteSqlRawAsync("UPDATE Payments SET Status = N'Failed' WHERE Status = N'Abandoned'");

    var adminEmail = "admin@ecashier.com";
    var admin = await db.Students.FirstOrDefaultAsync(s =>
        s.Email == adminEmail || s.StudentNumber == "ADMIN001");

    if (admin == null)
    {
        db.Students.Add(new Student
        {
            StudentNumber = "ADMIN001",
            FullName = "System Administrator",
            Email = adminEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin123"),
            Role = "Admin"
        });
        await db.SaveChangesAsync();
    }
}

app.Run();
