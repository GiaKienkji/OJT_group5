using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using SOMS.Application.Modules.Notifications.DTOs;
using SOMS.Application.Modules.Notifications.Interfaces;
using SOMS.Infrastructure.Services;
using Xunit;

namespace SOMS.UnitTests;

public class SharedNotificationServiceTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public SharedNotificationServiceTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClient(
        ISharedNotificationService? customService = null,
        Dictionary<string, string?>? extraConfig = null)
    {
        return _factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            if (extraConfig != null)
            {
                builder.ConfigureAppConfiguration((_, configBuilder) =>
                {
                    configBuilder.AddInMemoryCollection(extraConfig);
                });
            }

            builder.ConfigureTestServices(services =>
            {
                if (customService != null)
                {
                    services.RemoveAll<ISharedNotificationService>();
                    services.AddSingleton(customService);
                }

                services.AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme = NotificationsTestAuthHandler.SchemeName;
                    options.DefaultChallengeScheme = NotificationsTestAuthHandler.SchemeName;
                    options.DefaultForbidScheme = NotificationsTestAuthHandler.SchemeName;
                }).AddScheme<AuthenticationSchemeOptions, NotificationsTestAuthHandler>(
                    NotificationsTestAuthHandler.SchemeName, _ => { });
            });
        }).CreateClient();
    }

    private static HttpRequestMessage CreateRequest(
        HttpMethod method,
        string url,
        Guid? userId = null,
        string? role = null,
        object? body = null)
    {
        var request = new HttpRequestMessage(method, url);
        if (role != null) request.Headers.Add(NotificationsTestAuthHandler.RoleHeader, role);
        if (userId.HasValue) request.Headers.Add(NotificationsTestAuthHandler.UserIdHeader, userId.Value.ToString());
        if (body != null) request.Content = JsonContent.Create(body);
        return request;
    }

    [Theory]
    [InlineData("POST", "/api/notifications/dispatch")]
    [InlineData("GET", "/api/notifications/templates")]
    [InlineData("GET", "/api/notifications/channels")]
    [InlineData("GET", "/api/notifications/logs")]
    public async Task NotificationEndpoints_WhenUnauthenticated_Return401Unauthorized(string method, string url)
    {
        using var client = CreateClient(new Mock<ISharedNotificationService>(MockBehavior.Strict).Object);
        var body = method == "POST"
            ? new DispatchNotificationRequest
            {
                Title = "Test",
                Content = "Body",
                RecipientUserIds = new() { Guid.NewGuid() }
            }
            : null;
        using var request = CreateRequest(new HttpMethod(method), url, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("student", "POST", "/api/notifications/dispatch")]
    [InlineData("parent", "POST", "/api/notifications/dispatch")]
    [InlineData("student", "GET", "/api/notifications/channels")]
    [InlineData("parent", "GET", "/api/notifications/logs")]
    public async Task NotificationEndpoints_WhenWrongRole_Return403Forbidden(string role, string method, string url)
    {
        using var client = CreateClient(new Mock<ISharedNotificationService>(MockBehavior.Strict).Object);
        var body = method == "POST"
            ? new DispatchNotificationRequest
            {
                Title = "Test",
                Content = "Body",
                RecipientUserIds = new() { Guid.NewGuid() }
            }
            : null;
        using var request = CreateRequest(new HttpMethod(method), url, userId: Guid.NewGuid(), role: role, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("teacher", "student")]
    [InlineData("accountant", "all")]
    public async Task Dispatch_WhenRoleExceedsBroadcastScope_Returns403Forbidden(string senderRole, string targetRole)
    {
        var mock = new Mock<ISharedNotificationService>(MockBehavior.Strict);
        using var client = CreateClient(mock.Object);

        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/notifications/dispatch",
            userId: Guid.NewGuid(),
            role: senderRole,
            body: new DispatchNotificationRequest
            {
                Title = "Thông báo diện rộng",
                Content = "Nội dung kiểm thử phạm vi gửi.",
                RecipientRoles = new() { targetRole }
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Dispatch_WhenMissingRecipients_Returns400BadRequest()
    {
        using var client = CreateClient(new Mock<ISharedNotificationService>(MockBehavior.Strict).Object);
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/notifications/dispatch",
            userId: Guid.NewGuid(),
            role: "school_management",
            body: new DispatchNotificationRequest
            {
                Title = "Thiếu người nhận",
                Content = "Nội dung hợp lệ"
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Dispatch_WhenUnsupportedChannel_Returns400BadRequest()
    {
        using var client = CreateClient(new Mock<ISharedNotificationService>(MockBehavior.Strict).Object);
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/notifications/dispatch",
            userId: Guid.NewGuid(),
            role: "school_management",
            body: new DispatchNotificationRequest
            {
                Title = "Kênh sai",
                Content = "Nội dung",
                RecipientUserIds = new() { Guid.NewGuid() },
                Channels = new() { "telegram_unknown" }
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Dispatch_WhenUnknownTemplate_Returns400BadRequest()
    {
        var mock = new Mock<ISharedNotificationService>();
        mock.Setup(s => s.GetTemplates()).Returns(new List<NotificationTemplateDto>());

        using var client = CreateClient(mock.Object);
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/notifications/dispatch",
            userId: Guid.NewGuid(),
            role: "accountant",
            body: new DispatchNotificationRequest
            {
                TemplateCode = "NON_EXISTENT_TEMPLATE",
                RecipientUserIds = new() { Guid.NewGuid() }
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task GetChannels_NeverExposesConfiguredSecretsInResponseBody()
    {
        const string smtpSecret = "SUPER_SECRET_SMTP_PASS_999";
        const string smsKey = "LIVE_SMS_API_KEY_XYZ_777";

        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Notifications:Email:Enabled"] = "true",
                ["Notifications:Email:Provider"] = "SendGrid",
                ["Notifications:Email:SmtpPassword"] = smtpSecret,
                ["Notifications:Sms:Enabled"] = "true",
                ["Notifications:Sms:Provider"] = "ZaloOA",
                ["Notifications:Sms:ApiKey"] = smsKey
            })
            .Build();

        var service = new SharedNotificationService(null, config, NullLogger<SharedNotificationService>.Instance);
        using var client = CreateClient(service);
        using var request = CreateRequest(
            HttpMethod.Get,
            "/api/notifications/channels",
            userId: Guid.NewGuid(),
            role: "school_management");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var rawJson = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain(smtpSecret, rawJson, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain(smsKey, rawJson, StringComparison.OrdinalIgnoreCase);

        var channels = await response.Content.ReadFromJsonAsync<List<NotificationChannelConfigDto>>();
        Assert.NotNull(channels);
        var email = Assert.Single(channels!, c => c.Channel == "email");
        Assert.True(email.Enabled);
        Assert.True(email.HasCredentialsConfigured);
    }

    [Fact]
    public async Task Dispatch_AndLogs_ScopedCorrectlyForAuthorizedModule()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection().Build();
        var service = new SharedNotificationService(null, config, NullLogger<SharedNotificationService>.Instance);
        using var client = CreateClient(service);

        var teacherA = Guid.NewGuid();
        var teacherB = Guid.NewGuid();
        var recipientId = Guid.NewGuid();

        using var reqA = CreateRequest(
            HttpMethod.Post,
            "/api/notifications/dispatch",
            userId: teacherA,
            role: "teacher",
            body: new DispatchNotificationRequest
            {
                SourceModule = "teacher",
                Title = "Nhắc bài tập",
                Content = "Hoàn thành bài tập trước thứ 6.",
                RecipientUserIds = new() { recipientId },
                Channels = new() { "in_app" }
            });

        var respA = await client.SendAsync(reqA);
        Assert.Equal(HttpStatusCode.OK, respA.StatusCode);
        var resultA = await respA.Content.ReadFromJsonAsync<DispatchNotificationResponse>();
        Assert.NotNull(resultA);
        Assert.Equal(1, resultA!.SentCount);

        // Teacher B should not see Teacher A's logs
        using var logReqB = CreateRequest(HttpMethod.Get, "/api/notifications/logs", userId: teacherB, role: "teacher");
        var logRespB = await client.SendAsync(logReqB);
        Assert.Equal(HttpStatusCode.OK, logRespB.StatusCode);
        var logsB = await logRespB.Content.ReadFromJsonAsync<List<NotificationLogItemDto>>();
        Assert.NotNull(logsB);
        Assert.Empty(logsB!);

        // School management can see all logs
        using var logReqMgmt = CreateRequest(HttpMethod.Get, "/api/notifications/logs", userId: Guid.NewGuid(), role: "school_management");
        var logRespMgmt = await client.SendAsync(logReqMgmt);
        Assert.Equal(HttpStatusCode.OK, logRespMgmt.StatusCode);
        var logsMgmt = await logRespMgmt.Content.ReadFromJsonAsync<List<NotificationLogItemDto>>();
        Assert.NotNull(logsMgmt);
        Assert.Single(logsMgmt!);
    }

    [Fact]
    public async Task SharedNotificationService_RendersTemplateAndDeduplicatesRecipients()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection().Build();
        var service = new SharedNotificationService(null, config, NullLogger<SharedNotificationService>.Instance);
        var recipient = Guid.NewGuid();

        var response = await service.DispatchAsync(
            Guid.NewGuid(),
            "accountant",
            new DispatchNotificationRequest
            {
                SourceModule = "accountant",
                TemplateCode = "FEE_REMINDER",
                TemplateVariables = new()
                {
                    ["student_name"] = "Nguyễn Văn A",
                    ["fee_name"] = "Học phí HK1",
                    ["amount"] = "1.500.000đ",
                    ["due_date"] = "30/12/2026"
                },
                RecipientUserIds = new() { recipient, recipient }, // duplicate recipient ID
                Channels = new() { "in_app" }
            });

        Assert.Equal(1, response.TotalRecipients);
        Assert.Equal(1, response.SentCount);
        Assert.Contains("Học phí HK1", response.ResolvedTitle);
        Assert.Contains("Nguyễn Văn A", response.ResolvedContent);
    }

    [Fact]
    public async Task SharedNotificationService_SuppressesDuplicateByDeduplicationKey()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection().Build();
        var service = new SharedNotificationService(null, config, NullLogger<SharedNotificationService>.Instance);
        var senderId = Guid.NewGuid();
        var recipientId = Guid.NewGuid();

        var payload = new DispatchNotificationRequest
        {
            SourceModule = "accountant",
            Title = "Nhắc đóng học phí",
            Content = "Vui lòng hoàn tất học phí.",
            RecipientUserIds = new() { recipientId },
            Channels = new() { "in_app" },
            DeduplicationKey = "fee-2026-hk1-inv-001",
            DeduplicationWindowMinutes = 60
        };

        var first = await service.DispatchAsync(senderId, "accountant", payload);
        var second = await service.DispatchAsync(senderId, "accountant", payload);

        Assert.Equal(1, first.SentCount);
        Assert.Equal(0, first.SkippedDuplicateCount);

        Assert.Equal(0, second.SentCount);
        Assert.Equal(1, second.SkippedDuplicateCount);
        Assert.Equal("DUPLICATE_SUPPRESSED", second.Deliveries[0].ErrorCode);
    }

    [Fact]
    public async Task SharedNotificationService_RecordsFailureWhenChannelDisabledOrUnconfigured()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Notifications:Email:Enabled"] = "false",
                ["Notifications:Sms:Enabled"] = "true"
                // No SMS ApiKey configured -> CHANNEL_NOT_CONFIGURED
            })
            .Build();
        var service = new SharedNotificationService(null, config, NullLogger<SharedNotificationService>.Instance);
        var recipientId = Guid.NewGuid();

        var result = await service.DispatchAsync(
            Guid.NewGuid(),
            "school_management",
            new DispatchNotificationRequest
            {
                SourceModule = "management",
                Title = "Thông báo đa kênh",
                Content = "Kiểm tra ghi nhận lỗi kênh.",
                RecipientUserIds = new() { recipientId },
                Channels = new() { "in_app", "email", "sms" }
            });

        Assert.Equal(1, result.SentCount);
        Assert.Equal(2, result.FailedCount);
        Assert.Contains(result.Deliveries, d => d.Channel == "email" && d.Status == "failed" && d.ErrorCode == "CHANNEL_DISABLED");
        Assert.Contains(result.Deliveries, d => d.Channel == "sms" && d.Status == "failed" && d.ErrorCode == "CHANNEL_NOT_CONFIGURED");
    }

    [Fact]
    public void SanitizeErrorMessage_RedactsSensitiveTokensAndPasswords()
    {
        var raw = "SMTP failed with Password=MySecretPass123; ApiKey=sk-live-98765; Bearer=jwt-secret-token";
        var sanitized = SharedNotificationService.SanitizeErrorMessage(raw);

        Assert.DoesNotContain("MySecretPass123", sanitized);
        Assert.DoesNotContain("sk-live-98765", sanitized);
        Assert.DoesNotContain("jwt-secret-token", sanitized);
        Assert.Contains("[REDACTED]", sanitized);
    }

    private sealed class NotificationsTestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "NotificationsTestScheme";
        public const string RoleHeader = "X-Test-Role";
        public const string UserIdHeader = "X-Test-UserId";

        public NotificationsTestAuthHandler(
            IOptionsMonitor<AuthenticationSchemeOptions> options,
            ILoggerFactory logger,
            UrlEncoder encoder)
            : base(options, logger, encoder)
        {
        }

        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            if (!Request.Headers.TryGetValue(RoleHeader, out var roleValues) ||
                string.IsNullOrWhiteSpace(roleValues.ToString()))
            {
                return Task.FromResult(AuthenticateResult.NoResult());
            }

            var userId = Request.Headers.TryGetValue(UserIdHeader, out var idValues) &&
                         !string.IsNullOrWhiteSpace(idValues.ToString())
                ? idValues.ToString()
                : Guid.NewGuid().ToString();

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim("sub", userId),
                new Claim(ClaimTypes.Role, roleValues.ToString())
            };

            var identity = new ClaimsIdentity(claims, SchemeName);
            var principal = new ClaimsPrincipal(identity);
            var ticket = new AuthenticationTicket(principal, SchemeName);
            return Task.FromResult(AuthenticateResult.Success(ticket));
        }
    }
}
