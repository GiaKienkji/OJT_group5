using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Moq;
using SOMS.Application.Modules.ParentPortal.DTOs;
using SOMS.Application.Modules.ParentPortal.Interfaces;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;
using Xunit;

namespace SOMS.UnitTests;

public class AttendancePortalTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public AttendancePortalTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClient(
        Mock<IStudentPortalService>? studentMock = null,
        Mock<IParentPortalService>? parentMock = null)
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

                services.AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme = TestAuthHandler.SchemeName;
                    options.DefaultChallengeScheme = TestAuthHandler.SchemeName;
                    options.DefaultForbidScheme = TestAuthHandler.SchemeName;
                }).AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(TestAuthHandler.SchemeName, _ => { });
            });
        }).CreateClient();
    }

    private static HttpRequestMessage CreateRequest(HttpMethod method, string url, Guid? userId = null, string? role = null, object? body = null)
    {
        var request = new HttpRequestMessage(method, url);
        if (role != null) request.Headers.Add(TestAuthHandler.RoleHeader, role);
        if (userId.HasValue) request.Headers.Add(TestAuthHandler.UserIdHeader, userId.Value.ToString());
        if (body != null) request.Content = JsonContent.Create(body);
        return request;
    }

    [Theory]
    [InlineData("GET", "/api/student/attendance")]
    [InlineData("GET", "/api/student/attendance/disputes")]
    [InlineData("GET", "/api/parent/children/11111111-1111-1111-1111-111111111111/attendance")]
    [InlineData("POST", "/api/parent/attendance/absence-alert")]
    public async Task AttendanceEndpoints_WhenUnauthenticated_Return401Unauthorized(string method, string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));

        var body = method == "POST" ? new { targetParentUserId = Guid.NewGuid(), studentId = Guid.NewGuid(), sessionDate = "2026-12-09", status = "absent_unexcused" } : null;
        using var request = CreateRequest(new HttpMethod(method), url, body: body);
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("parent", "GET", "/api/student/attendance")]
    [InlineData("teacher", "GET", "/api/student/attendance/disputes")]
    [InlineData("student", "GET", "/api/parent/children/11111111-1111-1111-1111-111111111111/attendance")]
    [InlineData("parent", "POST", "/api/parent/attendance/absence-alert")]
    [InlineData("student", "POST", "/api/parent/attendance/absence-alert")]
    public async Task AttendanceEndpoints_WhenWrongRole_Return403Forbidden(string role, string method, string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));

        var body = method == "POST" ? new { targetParentUserId = Guid.NewGuid(), studentId = Guid.NewGuid(), sessionDate = "2026-12-09", status = "absent_unexcused" } : null;
        using var request = CreateRequest(new HttpMethod(method), url, userId: Guid.NewGuid(), role: role, body: body);
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("/api/student/attendance?semester=HK3")]
    [InlineData("/api/student/attendance?month=13")]
    [InlineData("/api/student/attendance?month=2026-99")]
    public async Task StudentAttendance_WithInvalidFilters_Returns400BadRequest(string url)
    {
        using var client = CreateClient(studentMock: new Mock<IStudentPortalService>(MockBehavior.Strict));

        using var request = CreateRequest(HttpMethod.Get, url, userId: Guid.NewGuid(), role: "student");
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task ParentChildAttendance_WithInvalidSemester_Returns400BadRequest()
    {
        using var client = CreateClient(parentMock: new Mock<IParentPortalService>(MockBehavior.Strict));

        using var request = CreateRequest(HttpMethod.Get, $"/api/parent/children/{Guid.NewGuid()}/attendance?semester=invalid", userId: Guid.NewGuid(), role: "parent");
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task ParentChildAttendance_WhenChildNotLinked_Returns403Forbidden()
    {
        var parentUserId = Guid.NewGuid();
        var linkedChildId = Guid.NewGuid();
        var unlinkedChildId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = linkedChildId, FullName = "Con Hợp Lệ" } });

        using var client = CreateClient(parentMock: mock);
        using var request = CreateRequest(HttpMethod.Get, $"/api/parent/children/{unlinkedChildId}/attendance?semester=HK1", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        mock.Verify(s => s.GetChildAttendanceAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task DispatchAbsenceAlert_WhenParentNotLinkedToStudent_Returns403Forbidden()
    {
        var parentUserId = Guid.NewGuid();
        var unlinkedChildId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto>());

        using var client = CreateClient(parentMock: mock);
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent/attendance/absence-alert",
            userId: Guid.NewGuid(),
            role: "teacher",
            body: new
            {
                targetParentUserId = parentUserId,
                studentId = unlinkedChildId,
                sessionDate = "2026-12-09",
                status = "absent_unexcused",
                note = "Vắng tiết 1"
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task DispatchAbsenceAlert_WhenCalledTwiceForSameSession_SendsOnceAndDeduplicatesSecond()
    {
        var parentUserId = Guid.NewGuid();
        var childId = Guid.NewGuid();
        var teacherUserId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = childId, FullName = "Nguyễn Gia An" } });

        using var client = CreateClient(parentMock: mock);
        var payload = new
        {
            targetParentUserId = parentUserId,
            studentId = childId,
            sessionDate = "2026-12-09",
            status = "absent_unexcused",
            note = "Vắng buổi sáng không phép"
        };

        using var firstReq = CreateRequest(HttpMethod.Post, "/api/parent/attendance/absence-alert", userId: teacherUserId, role: "teacher", body: payload);
        var firstResp = await client.SendAsync(firstReq);
        Assert.Equal(HttpStatusCode.OK, firstResp.StatusCode);
        var firstJson = await firstResp.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(firstJson.GetProperty("sent").GetBoolean());
        Assert.False(firstJson.GetProperty("deduplicated").GetBoolean());
        Assert.Equal(parentUserId, firstJson.GetProperty("targetParentUserId").GetGuid());

        using var secondReq = CreateRequest(HttpMethod.Post, "/api/parent/attendance/absence-alert", userId: teacherUserId, role: "teacher", body: payload);
        var secondResp = await client.SendAsync(secondReq);
        Assert.Equal(HttpStatusCode.OK, secondResp.StatusCode);
        var secondJson = await secondResp.Content.ReadFromJsonAsync<JsonElement>();
        Assert.False(secondJson.GetProperty("sent").GetBoolean());
        Assert.True(secondJson.GetProperty("deduplicated").GetBoolean());
    }

    [Fact]
    public async Task StudentAndParentAttendance_WhenAuthorized_ReturnMatchingSummaries()
    {
        var studentUserId = Guid.NewGuid();
        var parentUserId = Guid.NewGuid();
        var childId = Guid.NewGuid();

        var studentMock = new Mock<IStudentPortalService>();
        studentMock.Setup(s => s.GetAttendanceAsync(studentUserId, "Học kỳ I", "11", null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new AttendanceSummaryDto
            {
                TotalSessions = 20,
                PresentCount = 19,
                UnexcusedAbsenceCount = 1,
                AttendanceRate = 95.0
            });

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = childId, FullName = "Nguyễn Gia An" } });
        parentMock.Setup(s => s.GetChildAttendanceAsync(parentUserId, childId, "Học kỳ I", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ChildAttendanceSummaryDto
            {
                Semester = "Học kỳ I",
                TotalSessions = 20,
                PresentCount = 19,
                UnexcusedAbsenceCount = 1,
                AttendanceRate = 95.0
            });

        using var client = CreateClient(studentMock, parentMock);

        using var stuReq = CreateRequest(HttpMethod.Get, "/api/student/attendance?semester=H%E1%BB%8Dc%20k%E1%BB%B3%20I&month=11", userId: studentUserId, role: "student");
        var stuResp = await client.SendAsync(stuReq);
        Assert.Equal(HttpStatusCode.OK, stuResp.StatusCode);
        var stuData = await stuResp.Content.ReadFromJsonAsync<AttendanceSummaryDto>();
        Assert.NotNull(stuData);
        Assert.Equal(20, stuData.TotalSessions);
        Assert.Equal(95.0, stuData.AttendanceRate);

        using var parReq = CreateRequest(HttpMethod.Get, $"/api/parent/children/{childId}/attendance?semester=H%E1%BB%8Dc%20k%E1%BB%B3%20I", userId: parentUserId, role: "parent");
        var parResp = await client.SendAsync(parReq);
        Assert.Equal(HttpStatusCode.OK, parResp.StatusCode);
        var parData = await parResp.Content.ReadFromJsonAsync<ChildAttendanceSummaryDto>();
        Assert.NotNull(parData);
        Assert.Equal(20, parData.TotalSessions);
        Assert.Equal(1, parData.UnexcusedAbsenceCount);
    }

    private sealed class TestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "AttendanceTestScheme";
        public const string RoleHeader = "X-Test-Role";
        public const string UserIdHeader = "X-Test-UserId";

        public TestAuthHandler(
            IOptionsMonitor<AuthenticationSchemeOptions> options,
            ILoggerFactory logger,
            UrlEncoder encoder) : base(options, logger, encoder)
        {
        }

        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            if (!Request.Headers.TryGetValue(RoleHeader, out var roleValues) || string.IsNullOrWhiteSpace(roleValues))
            {
                return Task.FromResult(AuthenticateResult.NoResult());
            }

            var claims = new List<Claim>
            {
                new(ClaimTypes.Role, roleValues.ToString())
            };

            if (Request.Headers.TryGetValue(UserIdHeader, out var userIdValues) && !string.IsNullOrWhiteSpace(userIdValues))
            {
                claims.Add(new Claim(ClaimTypes.NameIdentifier, userIdValues.ToString()));
            }

            var identity = new ClaimsIdentity(claims, SchemeName);
            var principal = new ClaimsPrincipal(identity);
            var ticket = new AuthenticationTicket(principal, SchemeName);
            return Task.FromResult(AuthenticateResult.Success(ticket));
        }
    }
}
