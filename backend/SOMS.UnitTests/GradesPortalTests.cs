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

public class GradesPortalTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public GradesPortalTests(WebApplicationFactory<Program> factory)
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
    [InlineData("/api/student/grades")]
    [InlineData("/api/student/grades/alerts")]
    [InlineData("/api/student/grades/history")]
    [InlineData("/api/parent/children/11111111-1111-1111-1111-111111111111/grades")]
    public async Task GradesEndpoints_WhenUnauthenticated_Return401Unauthorized(string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));

        using var request = CreateRequest(HttpMethod.Get, url);
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("parent", "/api/student/grades")]
    [InlineData("teacher", "/api/student/grades/alerts")]
    [InlineData("accountant", "/api/student/grades/history")]
    public async Task StudentGradesEndpoints_WhenWrongRole_Return403Forbidden(string role, string url)
    {
        using var client = CreateClient(studentMock: new Mock<IStudentPortalService>(MockBehavior.Strict));

        using var request = CreateRequest(HttpMethod.Get, url, userId: Guid.NewGuid(), role: role);
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("student")]
    [InlineData("teacher")]
    public async Task ParentGradesEndpoint_WhenWrongRole_Returns403Forbidden(string role)
    {
        using var client = CreateClient(parentMock: new Mock<IParentPortalService>(MockBehavior.Strict));

        using var request = CreateRequest(HttpMethod.Get, $"/api/parent/children/{Guid.NewGuid()}/grades", userId: Guid.NewGuid(), role: role);
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("HK3")]
    [InlineData("invalid-semester")]
    public async Task StudentGrades_WithInvalidSemester_Returns400BadRequest(string invalidSemester)
    {
        using var client = CreateClient(studentMock: new Mock<IStudentPortalService>(MockBehavior.Strict));

        using var request = CreateRequest(HttpMethod.Get, $"/api/student/grades?semester={Uri.EscapeDataString(invalidSemester)}", userId: Guid.NewGuid(), role: "student");
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData("HK3")]
    [InlineData("unknown")]
    public async Task ParentChildGrades_WithInvalidSemester_Returns400BadRequest(string invalidSemester)
    {
        using var client = CreateClient(parentMock: new Mock<IParentPortalService>(MockBehavior.Strict));

        using var request = CreateRequest(HttpMethod.Get, $"/api/parent/children/{Guid.NewGuid()}/grades?semester={Uri.EscapeDataString(invalidSemester)}", userId: Guid.NewGuid(), role: "parent");
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task ParentChildGrades_WhenChildNotLinked_Returns403Forbidden()
    {
        var parentUserId = Guid.NewGuid();
        var linkedChildId = Guid.NewGuid();
        var unlinkedChildId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = linkedChildId, FullName = "Con Hợp Lệ" } });

        using var client = CreateClient(parentMock: mock);
        using var request = CreateRequest(HttpMethod.Get, $"/api/parent/children/{unlinkedChildId}/grades?semester=HK1", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        mock.Verify(s => s.GetChildGradesAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<string?>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData("student", "/api/student/grades")]
    [InlineData("parent", "/api/parent/children/11111111-1111-1111-1111-111111111111/grades")]
    public async Task StudentAndParent_CannotModifyGradesDirectly(string role, string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));

        using var request = CreateRequest(HttpMethod.Put, url, userId: Guid.NewGuid(), role: role, body: new { score = 10 });
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.MethodNotAllowed, response.StatusCode);
    }

    [Fact]
    public async Task StudentGrades_WithValidSemesterFilter_ReturnsMatchingSemesterSummary()
    {
        var studentUserId = Guid.NewGuid();
        var mock = new Mock<IStudentPortalService>();
        mock.Setup(s => s.GetGradesAsync(studentUserId, "Học kỳ II", "2025 – 2026", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new StudentAcademicSummaryDto
            {
                AcademicYear = "2025 – 2026",
                Semester = "Học kỳ II",
                OverallGpa = 8.9,
                AcademicRank = "Tốt",
                Subjects = new List<SubjectGradeDto>
                {
                    new() { SubjectCode = "TOAN", SubjectName = "Toán", AverageScore = 9.0, Evaluation = "Tốt" }
                }
            });

        using var client = CreateClient(studentMock: mock);
        using var request = CreateRequest(
            HttpMethod.Get,
            "/api/student/grades?semester=H%E1%BB%8Dc%20k%E1%BB%B3%20II&academicYear=2025%20%E2%80%93%202026",
            userId: studentUserId,
            role: "student");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var grades = await response.Content.ReadFromJsonAsync<StudentAcademicSummaryDto>();
        Assert.NotNull(grades);
        Assert.Equal("Học kỳ II", grades.Semester);
        Assert.Equal(8.9, grades.OverallGpa);
        Assert.Single(grades.Subjects);
    }

    [Fact]
    public async Task ParentChildGrades_WhenChildIsLinkedAndSemesterFiltered_ReturnsMatchingGrades()
    {
        var parentUserId = Guid.NewGuid();
        var childId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = childId, FullName = "Trần Minh Quân" } });
        mock.Setup(s => s.GetChildGradesAsync(parentUserId, childId, "Học kỳ I", null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ChildGradesSummaryDto
            {
                AcademicYear = "2025 – 2026",
                Semester = "Học kỳ I",
                OverallGpa = 8.5,
                AcademicRank = "Tốt",
                Subjects = new List<ChildSubjectGradeDto>
                {
                    new() { SubjectCode = "VAN", SubjectName = "Ngữ văn", AverageScore = 8.5, Evaluation = "Tốt" }
                }
            });

        using var client = CreateClient(parentMock: mock);
        using var request = CreateRequest(
            HttpMethod.Get,
            $"/api/parent/children/{childId}/grades?semester=H%E1%BB%8Dc%20k%E1%BB%B3%20I",
            userId: parentUserId,
            role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var grades = await response.Content.ReadFromJsonAsync<ChildGradesSummaryDto>();
        Assert.NotNull(grades);
        Assert.Equal("Học kỳ I", grades.Semester);
        Assert.Equal(8.5, grades.OverallGpa);
        Assert.Single(grades.Subjects);
    }

    private sealed class TestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "GradesTestScheme";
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
