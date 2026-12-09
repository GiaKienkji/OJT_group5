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
using SOMS.Application.Modules.ParentPortal.DTOs;
using SOMS.Application.Modules.ParentPortal.Interfaces;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;
using Xunit;

namespace SOMS.UnitTests;

public class SchedulePortalTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public SchedulePortalTests(WebApplicationFactory<Program> factory)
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

    private static HttpRequestMessage CreateRequest(string url, Guid? userId = null, string? role = null)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, url);
        if (role != null) request.Headers.Add(TestAuthHandler.RoleHeader, role);
        if (userId.HasValue) request.Headers.Add(TestAuthHandler.UserIdHeader, userId.Value.ToString());
        return request;
    }

    [Theory]
    [InlineData("/api/student/timetable")]
    [InlineData("/api/student/timetable/changes")]
    [InlineData("/api/student/exams")]
    [InlineData("/api/student/exams/summary")]
    [InlineData("/api/parent/children/11111111-1111-1111-1111-111111111111/timetable")]
    [InlineData("/api/parent/children/11111111-1111-1111-1111-111111111111/exams")]
    public async Task ScheduleEndpoints_WhenUnauthenticated_Return401Unauthorized(string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));

        using var request = CreateRequest(url);
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("parent", "/api/student/timetable")]
    [InlineData("teacher", "/api/student/timetable/changes")]
    [InlineData("parent", "/api/student/exams")]
    [InlineData("accountant", "/api/student/exams/summary")]
    public async Task StudentScheduleEndpoints_WhenWrongRole_Return403Forbidden(string role, string url)
    {
        using var client = CreateClient(studentMock: new Mock<IStudentPortalService>(MockBehavior.Strict));

        using var request = CreateRequest(url, userId: Guid.NewGuid(), role: role);
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("student", "/api/parent/children/11111111-1111-1111-1111-111111111111/timetable")]
    [InlineData("teacher", "/api/parent/children/11111111-1111-1111-1111-111111111111/exams")]
    public async Task ParentScheduleEndpoints_WhenWrongRole_Return403Forbidden(string role, string url)
    {
        using var client = CreateClient(parentMock: new Mock<IParentPortalService>(MockBehavior.Strict));

        using var request = CreateRequest(url, userId: Guid.NewGuid(), role: role);
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("/api/student/timetable?weekday=1")]
    [InlineData("/api/student/timetable?weekday=9")]
    [InlineData("/api/student/timetable?session=evening")]
    [InlineData("/api/student/timetable?weekNo=0")]
    [InlineData("/api/student/timetable?weekNo=53")]
    public async Task StudentTimetable_WithInvalidFilters_Returns400BadRequest(string url)
    {
        var mock = new Mock<IStudentPortalService>(MockBehavior.Strict);
        using var client = CreateClient(studentMock: mock);

        using var request = CreateRequest(url, userId: Guid.NewGuid(), role: "student");
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData(1)]
    [InlineData(9)]
    public async Task ParentChildTimetable_WithInvalidWeekday_Returns400BadRequest(int weekday)
    {
        var mock = new Mock<IParentPortalService>(MockBehavior.Strict);
        using var client = CreateClient(parentMock: mock);

        using var request = CreateRequest(
            $"/api/parent/children/{Guid.NewGuid()}/timetable?weekday={weekday}",
            userId: Guid.NewGuid(),
            role: "parent");
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task StudentTimetable_WithValidFilters_ReturnsPublishedLessonsReflectingSubstitutions()
    {
        var studentUserId = Guid.NewGuid();
        var mock = new Mock<IStudentPortalService>();
        mock.Setup(s => s.GetTimetableAsync(studentUserId, 2, "morning", 12, null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<TimetableItemDto>
            {
                new()
                {
                    Weekday = 2,
                    PeriodNo = 1,
                    PeriodName = "Tiết 1",
                    StartTime = "07:00",
                    EndTime = "07:45",
                    SubjectName = "Toán",
                    SubjectCode = "TOAN11",
                    TeacherName = "Thầy Lê Văn Minh (Dạy thay)",
                    RoomName = "A205",
                    Session = "morning",
                    IsSubstitute = true,
                    IsRoomChanged = true
                }
            });

        using var client = CreateClient(studentMock: mock);
        using var request = CreateRequest("/api/student/timetable?weekday=2&session=morning&weekNo=12", userId: studentUserId, role: "student");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var items = await response.Content.ReadFromJsonAsync<List<TimetableItemDto>>();
        Assert.NotNull(items);
        var lesson = Assert.Single(items);
        Assert.Equal("Toán", lesson.SubjectName);
        Assert.True(lesson.IsSubstitute);
        Assert.True(lesson.IsRoomChanged);
    }

    [Fact]
    public async Task StudentExams_AsStudent_ReturnsPublishedExams()
    {
        var studentUserId = Guid.NewGuid();
        var mock = new Mock<IStudentPortalService>();
        mock.Setup(s => s.GetExamsAsync(studentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<ExamItemDto>
            {
                new()
                {
                    Id = Guid.NewGuid(),
                    SubjectName = "Vật lí",
                    ExamTitle = "Kiểm tra giữa kỳ",
                    RoomName = "P301",
                    DurationMinutes = 45
                }
            });

        using var client = CreateClient(studentMock: mock);
        using var request = CreateRequest("/api/student/exams", userId: studentUserId, role: "student");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var exams = await response.Content.ReadFromJsonAsync<List<ExamItemDto>>();
        Assert.NotNull(exams);
        Assert.Single(exams);
        Assert.Equal("Vật lí", exams[0].SubjectName);
    }

    [Fact]
    public async Task ParentChildTimetable_WhenChildNotLinked_Returns403Forbidden()
    {
        var parentUserId = Guid.NewGuid();
        var linkedChildId = Guid.NewGuid();
        var unlinkedChildId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = linkedChildId, FullName = "Con Hợp Lệ" } });

        using var client = CreateClient(parentMock: mock);
        using var request = CreateRequest($"/api/parent/children/{unlinkedChildId}/timetable?weekday=2", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        mock.Verify(s => s.GetChildTimetableAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<int?>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ParentChildTimetableAndExams_WhenChildIsLinked_Return200WithMatchingData()
    {
        var parentUserId = Guid.NewGuid();
        var childId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = childId, FullName = "Nguyễn Gia Hân", ClassName = "10A1" } });
        mock.Setup(s => s.GetChildTimetableAsync(parentUserId, childId, 3, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<ChildTimetableItemDto>
            {
                new() { Weekday = 3, PeriodNo = 2, PeriodName = "Tiết 2", SubjectName = "Hóa học", TeacherName = "Cô Mai", RoomName = "A102" }
            });
        mock.Setup(s => s.GetChildExamsAsync(parentUserId, childId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<ChildExamItemDto>
            {
                new() { Id = Guid.NewGuid(), SubjectName = "Ngữ văn", ExamName = "Kiểm tra – Ngữ văn", RoomName = "A102", DurationMinutes = 90 }
            });

        using var client = CreateClient(parentMock: mock);

        using var ttReq = CreateRequest($"/api/parent/children/{childId}/timetable?weekday=3", userId: parentUserId, role: "parent");
        var ttResp = await client.SendAsync(ttReq);
        Assert.Equal(HttpStatusCode.OK, ttResp.StatusCode);
        var tt = await ttResp.Content.ReadFromJsonAsync<List<ChildTimetableItemDto>>();
        Assert.NotNull(tt);
        Assert.Single(tt);
        Assert.Equal("Hóa học", tt[0].SubjectName);

        using var exReq = CreateRequest($"/api/parent/children/{childId}/exams", userId: parentUserId, role: "parent");
        var exResp = await client.SendAsync(exReq);
        Assert.Equal(HttpStatusCode.OK, exResp.StatusCode);
        var exams = await exResp.Content.ReadFromJsonAsync<List<ChildExamItemDto>>();
        Assert.NotNull(exams);
        Assert.Single(exams);
        Assert.Equal("Ngữ văn", exams[0].SubjectName);
    }

    private sealed class TestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "ScheduleTestScheme";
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
