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
using SOMS.Application.Modules.ParentMeetings.DTOs;
using SOMS.Application.Modules.ParentMeetings.Interfaces;
using SOMS.Application.Modules.ParentPortal.DTOs;
using SOMS.Application.Modules.ParentPortal.Interfaces;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;
using SOMS.Infrastructure.Services;
using Xunit;

namespace SOMS.UnitTests;

/// <summary>
/// Kiểm thử tích hợp liên module & ma trận phân quyền 9 Actor (SOMS-70 / Issue #75).
/// </summary>
public class SystemIntegrationTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public SystemIntegrationTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClient(
        Mock<IStudentPortalService>? studentMock = null,
        Mock<IParentPortalService>? parentMock = null,
        ISharedNotificationService? notificationService = null,
        IParentMeetingService? meetingService = null)
    {
        return _factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureTestServices(services =>
            {
                if (studentMock != null)
                {
                    services.RemoveAll<IStudentPortalService>();
                    services.AddScoped(_ => studentMock.Object);
                }

                if (parentMock != null)
                {
                    services.RemoveAll<IParentPortalService>();
                    services.AddScoped(_ => parentMock.Object);
                }

                if (notificationService != null)
                {
                    services.RemoveAll<ISharedNotificationService>();
                    services.AddSingleton(notificationService);
                }

                if (meetingService != null)
                {
                    services.RemoveAll<IParentMeetingService>();
                    services.AddSingleton(meetingService);
                }

                services.AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme = IntegrationTestAuthHandler.SchemeName;
                    options.DefaultChallengeScheme = IntegrationTestAuthHandler.SchemeName;
                    options.DefaultForbidScheme = IntegrationTestAuthHandler.SchemeName;
                }).AddScheme<AuthenticationSchemeOptions, IntegrationTestAuthHandler>(
                    IntegrationTestAuthHandler.SchemeName, _ => { });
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
        if (role != null) request.Headers.Add(IntegrationTestAuthHandler.RoleHeader, role);
        if (userId.HasValue) request.Headers.Add(IntegrationTestAuthHandler.UserIdHeader, userId.Value.ToString());
        if (body != null) request.Content = JsonContent.Create(body);
        return request;
    }

    [Theory]
    [InlineData("parent", "GET", "/api/student/dashboard")]
    [InlineData("teacher", "GET", "/api/student/grades")]
    [InlineData("accountant", "GET", "/api/student/fees")]
    [InlineData("facility_manager", "GET", "/api/parent/children")]
    [InlineData("student", "GET", "/api/parent/leave-requests")]
    [InlineData("department_head", "GET", "/api/parent/messages")]
    [InlineData("student", "POST", "/api/notifications/dispatch")]
    [InlineData("parent", "POST", "/api/parent-meetings")]
    [InlineData("facility_manager", "POST", "/api/notifications/dispatch")]
    public async Task NineActorRbacMatrix_UnauthorizedCrossPortalAccess_Returns403Forbidden(
        string actorRole, string method, string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));
        object? body = url == "/api/notifications/dispatch"
            ? new DispatchNotificationRequest { Title = "Test", Content = "Body", RecipientUserIds = new() { Guid.NewGuid() } }
            : url == "/api/parent-meetings"
                ? new CreateParentMeetingRequest { Title = "Họp", ClassName = "11A1", MeetingDate = "2026-12-22", StartTime = "08:00" }
                : null;

        using var request = CreateRequest(new HttpMethod(method), url, userId: Guid.NewGuid(), role: actorRole, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Flow1_And_Flow2_StudentParentPortal_LeaveRequest_AndIsolation()
    {
        var studentUserId = Guid.NewGuid();
        var parentUserId = Guid.NewGuid();
        var linkedChildId = Guid.NewGuid();
        var unlinkedChildId = Guid.NewGuid();

        var studentMock = new Mock<IStudentPortalService>();
        studentMock.Setup(s => s.GetDashboardAsync(studentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new StudentDashboardDto());
        studentMock.Setup(s => s.GetTimetableAsync(studentUserId, null, null, null, null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<TimetableItemDto>());

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto>
            {
                new() { StudentId = linkedChildId, FullName = "Nguyễn Minh", ClassName = "11A1" }
            });
        parentMock.Setup(s => s.CreateLeaveRequestAsync(parentUserId, It.IsAny<CreateParentLeaveRequestDto>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentLeaveRequestDto
            {
                Id = Guid.NewGuid(),
                StudentId = linkedChildId,
                Status = "pending"
            });

        using var client = CreateClient(studentMock, parentMock);

        // Student views own dashboard & timetable -> 200
        using var stuDashReq = CreateRequest(HttpMethod.Get, "/api/student/dashboard", userId: studentUserId, role: "student");
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(stuDashReq)).StatusCode);

        using var stuTtReq = CreateRequest(HttpMethod.Get, "/api/student/timetable", userId: studentUserId, role: "student");
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(stuTtReq)).StatusCode);

        // Parent submits leave request for linked child -> 201
        using var leaveOkReq = CreateRequest(
            HttpMethod.Post,
            "/api/parent/leave-requests",
            userId: parentUserId,
            role: "parent",
            body: new CreateParentLeaveRequestDto
            {
                StudentId = linkedChildId,
                StartDate = "2026-12-20",
                EndDate = "2026-12-21",
                Reason = "Bị sốt"
            });
        Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(leaveOkReq)).StatusCode);

        // Parent blocked from submitting leave request for unlinked child -> 403
        using var leaveForbiddenReq = CreateRequest(
            HttpMethod.Post,
            "/api/parent/leave-requests",
            userId: parentUserId,
            role: "parent",
            body: new CreateParentLeaveRequestDto
            {
                StudentId = unlinkedChildId,
                StartDate = "2026-12-20",
                EndDate = "2026-12-21",
                Reason = "Ngoài phạm vi"
            });
        Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(leaveForbiddenReq)).StatusCode);
    }

    [Fact]
    public async Task Flow3_SharedNotificationDispatch_Deduplication_AndSecretProtection()
    {
        const string secretPassword = "E2E_TOP_SECRET_SMTP_PASS";
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Notifications:Email:Enabled"] = "true",
                ["Notifications:Email:Provider"] = "SMTP",
                ["Notifications:Email:SmtpPassword"] = secretPassword
            })
            .Build();
        var notifService = new SharedNotificationService(null, config, NullLogger<SharedNotificationService>.Instance);

        using var client = CreateClient(notificationService: notifService);
        var recipientId = Guid.NewGuid();
        var accountantId = Guid.NewGuid();

        var dispatchPayload = new DispatchNotificationRequest
        {
            SourceModule = "accountant",
            TemplateCode = "FEE_REMINDER",
            TemplateVariables = new()
            {
                ["student_name"] = "Nguyễn Minh",
                ["fee_name"] = "Học phí HK1",
                ["amount"] = "1.500.000đ",
                ["due_date"] = "30/12/2026"
            },
            RecipientUserIds = new() { recipientId },
            Channels = new() { "in_app" },
            DeduplicationKey = "e2e-fee-reminder-001"
        };

        using var firstReq = CreateRequest(HttpMethod.Post, "/api/notifications/dispatch", userId: accountantId, role: "accountant", body: dispatchPayload);
        var firstResp = await client.SendAsync(firstReq);
        Assert.Equal(HttpStatusCode.OK, firstResp.StatusCode);
        var firstData = await firstResp.Content.ReadFromJsonAsync<DispatchNotificationResponse>();
        Assert.Equal(1, firstData!.SentCount);

        using var dupReq = CreateRequest(HttpMethod.Post, "/api/notifications/dispatch", userId: accountantId, role: "accountant", body: dispatchPayload);
        var dupResp = await client.SendAsync(dupReq);
        Assert.Equal(HttpStatusCode.OK, dupResp.StatusCode);
        var dupData = await dupResp.Content.ReadFromJsonAsync<DispatchNotificationResponse>();
        Assert.Equal(1, dupData!.SkippedDuplicateCount);

        using var chReq = CreateRequest(HttpMethod.Get, "/api/notifications/channels", userId: Guid.NewGuid(), role: "school_management");
        var chResp = await client.SendAsync(chReq);
        Assert.Equal(HttpStatusCode.OK, chResp.StatusCode);
        var rawJson = await chResp.Content.ReadAsStringAsync();
        Assert.DoesNotContain(secretPassword, rawJson);
    }

    [Fact]
    public async Task Flow4_ParentMeetings_EndToEnd_AndScopeIsolation()
    {
        var teacherA = Guid.NewGuid();
        var teacherB = Guid.NewGuid();
        var parentId = Guid.NewGuid();
        var childId = Guid.NewGuid();

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto>
            {
                new() { StudentId = childId, FullName = "Nguyễn Minh", ClassName = "11A1" }
            });

        var meetingService = new ParentMeetingService();
        using var client = CreateClient(parentMock: parentMock, meetingService: meetingService);

        using var createReq = CreateRequest(
            HttpMethod.Post,
            "/api/parent-meetings",
            userId: teacherA,
            role: "teacher",
            body: new CreateParentMeetingRequest
            {
                Title = "Họp cuối HK1 lớp 11A1",
                ClassName = "11A1",
                MeetingDate = "2026-12-26",
                StartTime = "08:00",
                TargetStudentIds = new() { childId }
            });
        var createResp = await client.SendAsync(createReq);
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        var meeting = await createResp.Content.ReadFromJsonAsync<ParentMeetingDto>();

        using var confirmReq = CreateRequest(
            HttpMethod.Post,
            $"/api/parent-meetings/{meeting!.Id}/confirm",
            userId: parentId,
            role: "parent",
            body: new ConfirmParentMeetingRequest { StudentId = childId, Status = "attending" });
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(confirmReq)).StatusCode);

        using var ownerSummaryReq = CreateRequest(HttpMethod.Get, $"/api/parent-meetings/{meeting.Id}/confirmations", userId: teacherA, role: "teacher");
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(ownerSummaryReq)).StatusCode);

        using var otherTeacherReq = CreateRequest(HttpMethod.Get, $"/api/parent-meetings/{meeting.Id}/confirmations", userId: teacherB, role: "teacher");
        Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(otherTeacherReq)).StatusCode);
    }

    [Fact]
    public async Task Flow5_FeesReceipts_AndPortalCannotModifyTransactions()
    {
        var studentId = Guid.NewGuid();
        var parentId = Guid.NewGuid();

        var studentMock = new Mock<IStudentPortalService>();
        studentMock.Setup(s => s.GetFeesAsync(studentId, null, null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new StudentFeeSummaryDto { TotalPayable = 2000000, TotalPaid = 1000000, RemainingBalance = 1000000 });

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = studentId, FullName = "Nguyễn Minh" } });
        parentMock.Setup(s => s.GetChildFeesAsync(parentId, studentId, null, null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ChildFeeSummaryDto { TotalAssigned = 2000000, TotalPaid = 1000000, OutstandingBalance = 1000000 });

        using var client = CreateClient(studentMock, parentMock);

        using var stuFeesReq = CreateRequest(HttpMethod.Get, "/api/student/fees", userId: studentId, role: "student");
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(stuFeesReq)).StatusCode);

        using var parFeesReq = CreateRequest(HttpMethod.Get, $"/api/parent/children/{studentId}/fees", userId: parentId, role: "parent");
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(parFeesReq)).StatusCode);

        // User portals must NEVER confirm/modify transactions directly
        using var stuModifyReq = CreateRequest(HttpMethod.Post, $"/api/student/fees/simulate-confirm/{Guid.NewGuid()}", userId: studentId, role: "student");
        Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(stuModifyReq)).StatusCode);

        using var parModifyReq = CreateRequest(HttpMethod.Post, $"/api/parent/children/{studentId}/fees/simulate-confirm/{Guid.NewGuid()}", userId: parentId, role: "parent");
        Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(parModifyReq)).StatusCode);
    }

    private sealed class IntegrationTestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "IntegrationTestScheme";
        public const string RoleHeader = "X-Test-Role";
        public const string UserIdHeader = "X-Test-UserId";

        public IntegrationTestAuthHandler(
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
