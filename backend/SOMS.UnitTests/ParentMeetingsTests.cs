using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Moq;
using SOMS.Application.Modules.ParentMeetings.DTOs;
using SOMS.Application.Modules.ParentMeetings.Interfaces;
using SOMS.Application.Modules.ParentPortal.DTOs;
using SOMS.Application.Modules.ParentPortal.Interfaces;
using SOMS.Infrastructure.Services;
using Xunit;

namespace SOMS.UnitTests;

public class ParentMeetingsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public ParentMeetingsTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClient(
        IParentMeetingService meetingService,
        Mock<IParentPortalService>? parentPortalMock = null)
    {
        return _factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IParentMeetingService>();
                services.AddSingleton(meetingService);

                if (parentPortalMock != null)
                {
                    services.RemoveAll<IParentPortalService>();
                    services.AddScoped(_ => parentPortalMock.Object);
                }

                services.AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme = ParentMeetingTestAuthHandler.SchemeName;
                    options.DefaultChallengeScheme = ParentMeetingTestAuthHandler.SchemeName;
                    options.DefaultForbidScheme = ParentMeetingTestAuthHandler.SchemeName;
                }).AddScheme<AuthenticationSchemeOptions, ParentMeetingTestAuthHandler>(
                    ParentMeetingTestAuthHandler.SchemeName, _ => { });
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
        if (role != null) request.Headers.Add(ParentMeetingTestAuthHandler.RoleHeader, role);
        if (userId.HasValue) request.Headers.Add(ParentMeetingTestAuthHandler.UserIdHeader, userId.Value.ToString());
        if (body != null) request.Content = JsonContent.Create(body);
        return request;
    }

    [Theory]
    [InlineData("POST", "/api/parent-meetings")]
    [InlineData("GET", "/api/parent-meetings/my-class")]
    [InlineData("GET", "/api/parent-meetings/parent")]
    [InlineData("POST", "/api/parent-meetings/11111111-1111-1111-1111-111111111111/confirm")]
    [InlineData("GET", "/api/parent-meetings/11111111-1111-1111-1111-111111111111/confirmations")]
    public async Task ParentMeetingEndpoints_WhenUnauthenticated_Return401Unauthorized(string method, string url)
    {
        using var client = CreateClient(new ParentMeetingService());
        object? body = url == "/api/parent-meetings"
            ? new CreateParentMeetingRequest { Title = "Họp", ClassName = "11A1", MeetingDate = "2026-12-20", StartTime = "08:00" }
            : url.EndsWith("/confirm")
                ? new ConfirmParentMeetingRequest { StudentId = Guid.NewGuid(), Status = "attending" }
                : null;
        using var request = CreateRequest(new HttpMethod(method), url, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("student", "POST", "/api/parent-meetings")]
    [InlineData("parent", "POST", "/api/parent-meetings")]
    [InlineData("student", "GET", "/api/parent-meetings/parent")]
    [InlineData("teacher", "POST", "/api/parent-meetings/11111111-1111-1111-1111-111111111111/confirm")]
    [InlineData("parent", "GET", "/api/parent-meetings/11111111-1111-1111-1111-111111111111/confirmations")]
    public async Task ParentMeetingEndpoints_WhenWrongRole_Return403Forbidden(string role, string method, string url)
    {
        using var client = CreateClient(new ParentMeetingService());
        object? body = url == "/api/parent-meetings"
            ? new CreateParentMeetingRequest { Title = "Họp", ClassName = "11A1", MeetingDate = "2026-12-20", StartTime = "08:00" }
            : url.EndsWith("/confirm")
                ? new ConfirmParentMeetingRequest { StudentId = Guid.NewGuid(), Status = "attending" }
                : null;
        using var request = CreateRequest(new HttpMethod(method), url, userId: Guid.NewGuid(), role: role, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("", "11A1", "2026-12-20", "08:00", "in_person")]
    [InlineData("Họp cuối kỳ", "", "2026-12-20", "08:00", "in_person")]
    [InlineData("Họp cuối kỳ", "11A1", "invalid-date", "08:00", "in_person")]
    [InlineData("Họp cuối kỳ", "11A1", "2026-12-20", "08:00", "teleport")]
    public async Task CreateMeeting_WithInvalidInput_Returns400BadRequest(
        string title, string className, string date, string startTime, string mode)
    {
        using var client = CreateClient(new ParentMeetingService());
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent-meetings",
            userId: Guid.NewGuid(),
            role: "teacher",
            body: new CreateParentMeetingRequest
            {
                Title = title,
                ClassName = className,
                MeetingDate = date,
                StartTime = startTime,
                MeetingMode = mode
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task ConfirmAttendance_WithInvalidStatus_Returns400BadRequest()
    {
        var service = new ParentMeetingService();
        var meeting = service.CreateMeeting(Guid.NewGuid(), "GVCN", new CreateParentMeetingRequest
        {
            Title = "Họp phụ huynh HK1",
            ClassName = "11A1",
            MeetingDate = "2026-12-20",
            StartTime = "08:30"
        });

        using var client = CreateClient(service);
        using var request = CreateRequest(
            HttpMethod.Post,
            $"/api/parent-meetings/{meeting.Id}/confirm",
            userId: Guid.NewGuid(),
            role: "parent",
            body: new ConfirmParentMeetingRequest
            {
                StudentId = Guid.NewGuid(),
                Status = "maybe_later"
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task ParentMeetings_FullWorkflow_FiltersByLinkedClass_PreventsDuplicates_AndEnforcesTeacherScope()
    {
        var service = new ParentMeetingService();
        var teacherA = Guid.NewGuid();
        var teacherB = Guid.NewGuid();
        var parentId = Guid.NewGuid();
        var child11A1 = Guid.NewGuid();
        var unlinkedChild12B2 = Guid.NewGuid();

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto>
            {
                new() { StudentId = child11A1, FullName = "Nguyễn Minh", ClassName = "11A1" }
            });

        using var client = CreateClient(service, parentMock);

        // 1. Teacher A creates meeting for 11A1; Teacher B creates meeting for 12B2
        using var createAReq = CreateRequest(
            HttpMethod.Post,
            "/api/parent-meetings",
            userId: teacherA,
            role: "teacher",
            body: new CreateParentMeetingRequest
            {
                Title = "Họp phụ huynh học kỳ I - 11A1",
                ClassName = "11A1",
                MeetingDate = "2026-12-22",
                StartTime = "08:00",
                Location = "Phòng A203",
                TargetStudentIds = new() { child11A1 }
            });
        var createAResp = await client.SendAsync(createAReq);
        Assert.Equal(HttpStatusCode.Created, createAResp.StatusCode);
        var meetingA = await createAResp.Content.ReadFromJsonAsync<ParentMeetingDto>();
        Assert.NotNull(meetingA);

        using var createBReq = CreateRequest(
            HttpMethod.Post,
            "/api/parent-meetings",
            userId: teacherB,
            role: "teacher",
            body: new CreateParentMeetingRequest
            {
                Title = "Họp phụ huynh học kỳ I - 12B2",
                ClassName = "12B2",
                MeetingDate = "2026-12-22",
                StartTime = "09:00",
                Location = "Phòng B101",
                TargetStudentIds = new() { unlinkedChild12B2 }
            });
        var createBResp = await client.SendAsync(createBReq);
        Assert.Equal(HttpStatusCode.Created, createBResp.StatusCode);
        var meetingB = await createBResp.Content.ReadFromJsonAsync<ParentMeetingDto>();
        Assert.NotNull(meetingB);

        // 2. Parent only sees meeting for 11A1 (linked child), NOT 12B2
        using var parentListReq = CreateRequest(HttpMethod.Get, "/api/parent-meetings/parent", userId: parentId, role: "parent");
        var parentListResp = await client.SendAsync(parentListReq);
        Assert.Equal(HttpStatusCode.OK, parentListResp.StatusCode);
        var parentMeetings = await parentListResp.Content.ReadFromJsonAsync<List<ParentMeetingDto>>();
        Assert.NotNull(parentMeetings);
        var visibleMeeting = Assert.Single(parentMeetings!);
        Assert.Equal(meetingA!.Id, visibleMeeting.Id);

        // 3. Parent cannot confirm for unlinked child or out-of-scope meeting -> 403
        using var outOfScopeReq = CreateRequest(
            HttpMethod.Post,
            $"/api/parent-meetings/{meetingB!.Id}/confirm",
            userId: parentId,
            role: "parent",
            body: new ConfirmParentMeetingRequest { StudentId = child11A1, Status = "attending" });
        var outOfScopeResp = await client.SendAsync(outOfScopeReq);
        Assert.Equal(HttpStatusCode.Forbidden, outOfScopeResp.StatusCode);

        // 4. Parent confirms attendance twice -> upserted (no duplicate record created)
        using var confirm1Req = CreateRequest(
            HttpMethod.Post,
            $"/api/parent-meetings/{meetingA.Id}/confirm",
            userId: parentId,
            role: "parent",
            body: new ConfirmParentMeetingRequest { StudentId = child11A1, Status = "attending", AttendeeName = "Phụ huynh A" });
        var confirm1Resp = await client.SendAsync(confirm1Req);
        Assert.Equal(HttpStatusCode.OK, confirm1Resp.StatusCode);
        var conf1 = await confirm1Resp.Content.ReadFromJsonAsync<ParentMeetingConfirmationDto>();
        Assert.NotNull(conf1);
        Assert.False(conf1!.IsUpdated);

        using var confirm2Req = CreateRequest(
            HttpMethod.Post,
            $"/api/parent-meetings/{meetingA.Id}/confirm",
            userId: parentId,
            role: "parent",
            body: new ConfirmParentMeetingRequest { StudentId = child11A1, Status = "delegated", AttendeeName = "Người đại diện", Note = "Công tác" });
        var confirm2Resp = await client.SendAsync(confirm2Req);
        Assert.Equal(HttpStatusCode.OK, confirm2Resp.StatusCode);
        var conf2 = await confirm2Resp.Content.ReadFromJsonAsync<ParentMeetingConfirmationDto>();
        Assert.NotNull(conf2);
        Assert.True(conf2!.IsUpdated);
        Assert.Equal(conf1.ConfirmationId, conf2.ConfirmationId); // Same record updated, no duplicate

        // 5. Teacher B cannot view Teacher A's meeting confirmations -> 403
        using var wrongTeacherReq = CreateRequest(
            HttpMethod.Get,
            $"/api/parent-meetings/{meetingA.Id}/confirmations",
            userId: teacherB,
            role: "teacher");
        var wrongTeacherResp = await client.SendAsync(wrongTeacherReq);
        Assert.Equal(HttpStatusCode.Forbidden, wrongTeacherResp.StatusCode);

        // 6. Teacher A views confirmation summary -> sees exactly 1 confirmation (delegated)
        using var summaryReq = CreateRequest(
            HttpMethod.Get,
            $"/api/parent-meetings/{meetingA.Id}/confirmations",
            userId: teacherA,
            role: "teacher");
        var summaryResp = await client.SendAsync(summaryReq);
        Assert.Equal(HttpStatusCode.OK, summaryResp.StatusCode);
        var summary = await summaryResp.Content.ReadFromJsonAsync<ParentMeetingConfirmationSummaryDto>();
        Assert.NotNull(summary);
        Assert.Single(summary!.Confirmations);
        Assert.Equal(0, summary.AttendingCount);
        Assert.Equal(1, summary.DelegatedCount);
    }

    private sealed class ParentMeetingTestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "ParentMeetingTestScheme";
        public const string RoleHeader = "X-Test-Role";
        public const string UserIdHeader = "X-Test-UserId";

        public ParentMeetingTestAuthHandler(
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
