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
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;
using Xunit;

namespace SOMS.UnitTests;

public class StudentPortalProfileTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public StudentPortalProfileTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClient(Mock<IStudentPortalService> studentServiceMock)
    {
        return _factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IStudentPortalService>();
                services.AddScoped(_ => studentServiceMock.Object);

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
        if (role != null)
        {
            request.Headers.Add(TestAuthHandler.RoleHeader, role);
        }
        if (userId.HasValue)
        {
            request.Headers.Add(TestAuthHandler.UserIdHeader, userId.Value.ToString());
        }
        if (body != null)
        {
            request.Content = JsonContent.Create(body);
        }
        return request;
    }

    [Theory]
    [InlineData("GET", "/api/student/me")]
    [InlineData("GET", "/api/student/dashboard")]
    [InlineData("GET", "/api/student/class")]
    [InlineData("PUT", "/api/student/profile")]
    public async Task StudentEndpoints_WhenUnauthenticated_Return401Unauthorized(string method, string url)
    {
        var mock = new Mock<IStudentPortalService>(MockBehavior.Strict);
        using var client = CreateClient(mock);

        var body = method == "PUT" ? new UpdateStudentContactDto { Phone = "0912345678" } : null;
        using var request = CreateRequest(new HttpMethod(method), url, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("parent", "GET", "/api/student/me")]
    [InlineData("teacher", "GET", "/api/student/dashboard")]
    [InlineData("accountant", "GET", "/api/student/class")]
    [InlineData("parent", "PUT", "/api/student/profile")]
    public async Task StudentEndpoints_WhenWrongRole_Return403Forbidden(string role, string method, string url)
    {
        var mock = new Mock<IStudentPortalService>(MockBehavior.Strict);
        using var client = CreateClient(mock);

        var body = method == "PUT" ? new UpdateStudentContactDto { Phone = "0912345678" } : null;
        using var request = CreateRequest(new HttpMethod(method), url, userId: Guid.NewGuid(), role: role, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task GetProfile_WhenMissingUserIdClaim_Returns401AndNeverFallsBackToDefaultStudent()
    {
        var mock = new Mock<IStudentPortalService>(MockBehavior.Strict);
        using var client = CreateClient(mock);

        using var request = CreateRequest(HttpMethod.Get, "/api/student/me", userId: null, role: "student");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        mock.Verify(s => s.GetProfileAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GetProfile_AsStudent_ReturnsOnlyOwnProfileFromSource()
    {
        var studentUserId = Guid.NewGuid();
        var mock = new Mock<IStudentPortalService>();
        mock.Setup(s => s.GetProfileAsync(studentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new StudentProfileDto
            {
                Id = Guid.NewGuid(),
                UserId = studentUserId,
                StudentCode = "HS2026001",
                FullName = "Trần Bảo Ngọc",
                ClassName = "10A2",
                GradeLevel = "Khối 10",
                AcademicYear = "2025 – 2026",
                HomeroomTeacher = "Thầy Nguyễn Văn An",
                SchoolName = "Trường THPT Nguyễn Trãi"
            });

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Get, "/api/student/me", userId: studentUserId, role: "student");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var profile = await response.Content.ReadFromJsonAsync<StudentProfileDto>();
        Assert.NotNull(profile);
        Assert.Equal(studentUserId, profile.UserId);
        Assert.Equal("HS2026001", profile.StudentCode);
        Assert.Equal("Trần Bảo Ngọc", profile.FullName);
        Assert.Equal("10A2", profile.ClassName);
        Assert.Equal("Thầy Nguyễn Văn An", profile.HomeroomTeacher);
        mock.Verify(s => s.GetProfileAsync(studentUserId, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetProfile_WhenStudentRecordNotFound_Returns404NotFound()
    {
        var studentUserId = Guid.NewGuid();
        var mock = new Mock<IStudentPortalService>();
        mock.Setup(s => s.GetProfileAsync(studentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((StudentProfileDto?)null);

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Get, "/api/student/me", userId: studentUserId, role: "student");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetClassInfo_AsStudent_ReturnsMatchingClassAndHomeroomTeacher()
    {
        var studentUserId = Guid.NewGuid();
        var classId = Guid.NewGuid();
        var mock = new Mock<IStudentPortalService>();
        mock.Setup(s => s.GetClassInfoAsync(studentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new StudentClassDto
            {
                ClassId = classId,
                ClassName = "10A2",
                GradeLevel = "Khối 10",
                AcademicYear = "2025 – 2026",
                HomeroomTeacherName = "Thầy Nguyễn Văn An",
                TotalStudents = 38
            });

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Get, "/api/student/class", userId: studentUserId, role: "student");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var classInfo = await response.Content.ReadFromJsonAsync<StudentClassDto>();
        Assert.NotNull(classInfo);
        Assert.Equal(classId, classInfo.ClassId);
        Assert.Equal("10A2", classInfo.ClassName);
        Assert.Equal("Thầy Nguyễn Văn An", classInfo.HomeroomTeacherName);
        Assert.Equal(38, classInfo.TotalStudents);
    }

    [Fact]
    public async Task UpdateProfile_WithAllowedFields_Returns200AndForwardsTrimmedValues()
    {
        var studentUserId = Guid.NewGuid();
        UpdateStudentContactDto? captured = null;
        var mock = new Mock<IStudentPortalService>();
        mock.Setup(s => s.UpdateContactAsync(studentUserId, It.IsAny<UpdateStudentContactDto>(), It.IsAny<CancellationToken>()))
            .Callback<Guid, UpdateStudentContactDto, CancellationToken>((_, dto, _) => captured = dto)
            .ReturnsAsync(true);

        using var client = CreateClient(mock);
        using var request = CreateRequest(
            HttpMethod.Put,
            "/api/student/profile",
            userId: studentUserId,
            role: "student",
            body: new UpdateStudentContactDto
            {
                Phone = " 0912 345 678 ",
                ContactAddress = " 123 Đường Láng, Hà Nội "
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(captured);
        Assert.Equal("0912 345 678", captured.Phone);
        Assert.Equal("123 Đường Láng, Hà Nội", captured.ContactAddress);
        Assert.Null(captured.StudentEmail);
    }

    [Fact]
    public async Task UpdateProfile_WithDisallowedEmailField_Returns400BadRequest()
    {
        var studentUserId = Guid.NewGuid();
        var mock = new Mock<IStudentPortalService>(MockBehavior.Strict);

        using var client = CreateClient(mock);
        using var request = CreateRequest(
            HttpMethod.Put,
            "/api/student/profile",
            userId: studentUserId,
            role: "student",
            body: new UpdateStudentContactDto
            {
                Phone = "0912345678",
                StudentEmail = "hacked@school.edu.vn"
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData("12345")]
    [InlineData("abc-invalid")]
    [InlineData("091234567890123456")]
    public async Task UpdateProfile_WithInvalidPhone_Returns400BadRequest(string invalidPhone)
    {
        var studentUserId = Guid.NewGuid();
        var mock = new Mock<IStudentPortalService>(MockBehavior.Strict);

        using var client = CreateClient(mock);
        using var request = CreateRequest(
            HttpMethod.Put,
            "/api/student/profile",
            userId: studentUserId,
            role: "student",
            body: new UpdateStudentContactDto { Phone = invalidPhone });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateProfile_WithEmptyPayload_Returns400BadRequest()
    {
        var studentUserId = Guid.NewGuid();
        var mock = new Mock<IStudentPortalService>(MockBehavior.Strict);

        using var client = CreateClient(mock);
        using var request = CreateRequest(
            HttpMethod.Put,
            "/api/student/profile",
            userId: studentUserId,
            role: "student",
            body: new UpdateStudentContactDto());

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task GetDashboard_WithEmptyData_Returns200WithEmptyCollections()
    {
        var studentUserId = Guid.NewGuid();
        var mock = new Mock<IStudentPortalService>();
        mock.Setup(s => s.GetDashboardAsync(studentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new StudentDashboardDto
            {
                Profile = new StudentProfileDto { UserId = studentUserId },
                TodayLessonsCount = 0,
                AttendanceRate = 0,
                UpcomingExamsCount = 0,
                UnreadAnnouncementsCount = 0,
                TodayTimetable = new List<TimetableItemDto>(),
                UpcomingExams = new List<ExamItemDto>(),
                RecentAnnouncements = new List<AnnouncementItemDto>(),
                AcademicSummary = new StudentAcademicSummaryDto(),
                AttendanceSummary = new AttendanceSummaryDto(),
                LatestFee = null,
                TotalUnpaidFeeBalance = 0,
                UnpaidFeesCount = 0,
                PendingHomeworkCount = 0
            });

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Get, "/api/student/dashboard", userId: studentUserId, role: "student");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var dashboard = await response.Content.ReadFromJsonAsync<StudentDashboardDto>();
        Assert.NotNull(dashboard);
        Assert.Equal(0, dashboard.TodayLessonsCount);
        Assert.Equal(0, dashboard.AttendanceRate);
        Assert.Empty(dashboard.TodayTimetable);
        Assert.Empty(dashboard.UpcomingExams);
        Assert.Empty(dashboard.RecentAnnouncements);
        Assert.Equal(string.Empty, dashboard.Profile.FullName);
        Assert.Equal(string.Empty, dashboard.Profile.ClassName);
    }

    private sealed class TestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "TestScheme";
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
