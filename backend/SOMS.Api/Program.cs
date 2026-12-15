using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc.Controllers;
using SOMS.Api.Controllers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi.Models;
using SOMS.Api.Authorization;
using SOMS.Infrastructure;
using SOMS.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);

// Load local .env file if present in solution or project directory (Development only)
if (builder.Environment.IsDevelopment())
{
    var envFiles = new[]
    {
        Path.Combine(builder.Environment.ContentRootPath, ".env"),
        Path.Combine(builder.Environment.ContentRootPath, "..", ".env"),
        Path.Combine(builder.Environment.ContentRootPath, "..", "..", ".env")
    };

    foreach (var envPath in envFiles)
    {
        if (File.Exists(envPath))
        {
            var localSettings = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase);
            foreach (var line in File.ReadAllLines(envPath))
            {
                var trimmed = line.Trim();
                if (string.IsNullOrEmpty(trimmed) || trimmed.StartsWith('#')) continue;
                var parts = trimmed.Split('=', 2);
                if (parts.Length == 2)
                {
                    var key = parts[0].Trim();
                    var value = parts[1].Trim().Trim('"', '\'');
                    if (key.Length > 0)
                        localSettings[key.Replace("__", ":")] = value;
                }
            }
            builder.Configuration.AddInMemoryCollection(localSettings);
            break;
        }
    }

    // Load local gitignored appsettings overrides if present
    builder.Configuration.AddJsonFile(
        $"appsettings.{builder.Environment.EnvironmentName}.local.json",
        optional: true,
        reloadOnChange: true);

    // Process settings take precedence over the local file.
    builder.Configuration.AddEnvironmentVariables();
    builder.Configuration.AddUserSecrets<Program>(optional: true);
}

// Add services to the container
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddControllers().AddJsonOptions(options =>
    options.JsonSerializerOptions.Converters.Add(new SOMS.Api.Controllers.Tv4RowJsonConverter()));
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<SOMS.Application.Common.Models.ITv4Identity, SOMS.Api.Controllers.HttpTv4Identity>();
builder.Services.AddEndpointsApiExplorer();

// Configure CORS for Vite React frontend (local dev + production origins via Cors__AllowedOrigins)
var defaultOrigins = new[]
{
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "https://localhost:5173"
};
var configuredOrigins = (builder.Configuration["Cors:AllowedOrigins"] ?? string.Empty)
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
var allowedOrigins = defaultOrigins
    .Concat(configuredOrigins)
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// Configure Permission-Based Policy Provider
builder.Services.AddSingleton<IAuthorizationPolicyProvider, PermissionPolicyProvider>();

// Configure Swagger with JWT Bearer authentication support
builder.Services.AddSwaggerGen(c =>
{
    c.CustomSchemaIds(type => type.FullName?.Replace("+", ".") ?? type.Name);
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "SOMS Web API (School Operations Management System)",
        Version = "v1",
        Description = "ASP.NET Core Web API with Complete RBAC & Supabase PostgreSQL database."
    });

    var securityScheme = new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Description = "Enter JWT Bearer token: Bearer {token}",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Reference = new OpenApiReference
        {
            Id = "Bearer",
            Type = ReferenceType.SecurityScheme
        }
    };

    c.AddSecurityDefinition("Bearer", securityScheme);
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        { securityScheme, Array.Empty<string>() }
    });
});

// Register Infrastructure services (DbContext, Health Services, Npgsql, Auth, JWT)
builder.Services.AddInfrastructure(builder.Configuration);

var app = builder.Build();

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment() || builder.Configuration.GetValue<bool>("Swagger:Enabled"))
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "SOMS API v1");
    });
}

var uploadsRoot = Path.Combine(builder.Environment.ContentRootPath, "wwwroot");
Directory.CreateDirectory(uploadsRoot);
app.Use(async (context, next) =>
{
    var segments = (context.Request.Path.Value ?? "").Split(['/', '\\'], StringSplitOptions.RemoveEmptyEntries);
    if (segments.Length >= 2
        && segments[0].Equals("uploads", StringComparison.OrdinalIgnoreCase)
        && segments[1].Equals("leave-requests", StringComparison.OrdinalIgnoreCase))
    {
        context.Response.StatusCode = StatusCodes.Status404NotFound;
        return;
    }
    await next(context);
});
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(uploadsRoot),
    RequestPath = ""
});

app.UseCors("AllowFrontend");

// Only translate database exceptions for TV1. Other modules own their error contracts.
app.UseWhen(context =>
{
    var controller = context.GetEndpoint()?.Metadata.GetMetadata<ControllerActionDescriptor>()?.ControllerTypeInfo;
    return controller == typeof(AuthController) ||
        controller != null && typeof(SchoolScopedController).IsAssignableFrom(controller);
}, branch => branch.Use(async (context, next) =>
{
    try { await next(); }
    catch (Exception ex) when (!context.Response.HasStarted && !context.RequestAborted.IsCancellationRequested)
    {
        var conflict = ex is DbUpdateConcurrencyException ||
            ex.GetBaseException() is Npgsql.PostgresException { SqlState: "23505" or "23503" or "23514" };
        app.Logger.LogError("Request failed: {ErrorType}", ex.GetType().Name);
        context.Response.StatusCode = conflict ? 409 : 500;
        await context.Response.WriteAsJsonAsync(new { message = conflict
            ? "Dữ liệu đã thay đổi, bị trùng hoặc không hợp lệ. Hãy tải lại."
            : "Máy chủ không thể xử lý dữ liệu. Vui lòng thử lại." });
    }
}));
app.UseAuthentication();
app.Use(async (context, next) =>
{
    if (Guid.TryParse(context.User.FindFirst("soms_session")?.Value, out var sessionId))
    {
        var db = context.RequestServices.GetRequiredService<SomsDbContext>();
        var session = await db.UserSessions
            .Where(s => s.Id == sessionId && s.RevokedAt == null && s.ExpiresAt > DateTimeOffset.UtcNow)
            .Select(s => new { s.Profile.Status })
            .SingleOrDefaultAsync(context.RequestAborted);
        if (session == null)
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return;
        }
        if (session.Status != "active")
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return;
        }
    }
    await next();
});
app.UseAuthorization();

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));
app.MapControllers();

if (app.Environment.IsDevelopment() && builder.Configuration.GetValue<bool>("SeedDemoData"))
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var logger = services.GetRequiredService<ILogger<Program>>();
    try
    {
        var context = services.GetRequiredService<SomsDbContext>();
        await DbInitializer.SeedAsync(context, logger);
    }
    catch (Exception ex)
    {
        logger.LogWarning(ex, "DbInitializer bypassed or skipped during startup.");
    }
}

app.Run();

// Required for integration testing or WebApplicationFactory
public partial class Program { }
