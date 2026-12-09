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
using Xunit;

namespace SOMS.UnitTests;

public class ParentPortalProfileTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public ParentPortalProfileTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClient(Mock<IParentPortalService> parentServiceMock)
    {
        return _factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IParentPortalService>();
                services.AddScoped(_ => parentServiceMock.Object);

                services.AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme = TestAuthHandler.SchemeName;
                    options.DefaultChallengeScheme = TestAuthHandler.SchemeName;
                    options.DefaultForbidScheme = TestAuthHandler.SchemeName;
                }).AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(TestAuthHandler.SchemeName, _ => { });
            });
        }).CreateClient();
    }

    private static HttpRequestMessage CreateRequest(HttpMethod method, string url, Guid? userId = null, string? role = null)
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
        return request;
    }

    [Theory]
    [InlineData("/api/parent/me")]
    [InlineData("/api/parent/dashboard")]
    [InlineData("/api/parent/children")]
    [InlineData("/api/parent/children/11111111-1111-1111-1111-111111111111")]
    public async Task ParentEndpoints_WhenUnauthenticated_Return401Unauthorized(string url)
    {
        var mock = new Mock<IParentPortalService>(MockBehavior.Strict);
        using var client = CreateClient(mock);

        using var request = CreateRequest(HttpMethod.Get, url);
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("student", "/api/parent/me")]
    [InlineData("teacher", "/api/parent/dashboard")]
    [InlineData("accountant", "/api/parent/children")]
    [InlineData("student", "/api/parent/children/11111111-1111-1111-1111-111111111111")]
    public async Task ParentEndpoints_WhenWrongRole_Return403Forbidden(string role, string url)
    {
        var mock = new Mock<IParentPortalService>(MockBehavior.Strict);
        using var client = CreateClient(mock);

        using var request = CreateRequest(HttpMethod.Get, url, userId: Guid.NewGuid(), role: role);
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task GetProfile_WhenMissingUserIdClaim_Returns401Unauthorized()
    {
        var mock = new Mock<IParentPortalService>(MockBehavior.Strict);
        using var client = CreateClient(mock);

        using var request = CreateRequest(HttpMethod.Get, "/api/parent/me", userId: null, role: "parent");
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        mock.Verify(s => s.GetProfileAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GetProfile_AsParent_ReturnsOwnProfileFromSource()
    {
        var parentUserId = Guid.NewGuid();
        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetProfileAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentProfileDto
            {
                UserId = parentUserId,
                FullName = "Nguyễn Thị Hoa",
                ParentTitle = "Nguyễn Thị Hoa",
                Email = "hoa.ph@school.edu.vn",
                Phone = "0912345678",
                SchoolName = "Trường THPT Nguyễn Trãi",
                LinkedChildrenCount = 2
            });

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Get, "/api/parent/me", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var profile = await response.Content.ReadFromJsonAsync<ParentProfileDto>();
        Assert.NotNull(profile);
        Assert.Equal(parentUserId, profile.UserId);
        Assert.Equal("Nguyễn Thị Hoa", profile.FullName);
        Assert.Equal(2, profile.LinkedChildrenCount);
    }

    [Fact]
    public async Task GetProfile_WhenNotFound_Returns404NotFound()
    {
        var parentUserId = Guid.NewGuid();
        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetProfileAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((ParentProfileDto?)null);

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Get, "/api/parent/me", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetChildDetail_WhenChildNotLinked_Returns403Forbidden()
    {
        var parentUserId = Guid.NewGuid();
        var linkedChildId = Guid.NewGuid();
        var unlinkedChildId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto>
            {
                new() { StudentId = linkedChildId, FullName = "Con Hợp Lệ", ClassName = "10A1" }
            });

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Get, $"/api/parent/children/{unlinkedChildId}", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        mock.Verify(s => s.GetChildDetailAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GetDashboard_WhenStudentIdNotLinked_Returns403Forbidden()
    {
        var parentUserId = Guid.NewGuid();
        var linkedChildId = Guid.NewGuid();
        var unlinkedChildId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto>
            {
                new() { StudentId = linkedChildId, FullName = "Con Hợp Lệ", ClassName = "10A1" }
            });

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Get, $"/api/parent/dashboard?studentId={unlinkedChildId}", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        mock.Verify(s => s.GetDashboardSummaryAsync(It.IsAny<Guid>(), It.IsAny<Guid?>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData("timetable")]
    [InlineData("grades")]
    [InlineData("attendance")]
    [InlineData("exams")]
    [InlineData("fees")]
    public async Task ChildSubResources_WhenChildNotLinked_Return403Forbidden(string subPath)
    {
        var parentUserId = Guid.NewGuid();
        var unlinkedChildId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto>());

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Get, $"/api/parent/children/{unlinkedChildId}/{subPath}", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task GetChildDetail_WhenChildIsLinked_ReturnsMatchingClassAndHomeroomTeacher()
    {
        var parentUserId = Guid.NewGuid();
        var childId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto>
            {
                new() { StudentId = childId, StudentCode = "HS2026101", FullName = "Lê Gia Huy", ClassName = "11A3", HomeroomTeacher = "Cô Phạm Lan" }
            });
        mock.Setup(s => s.GetChildDetailAsync(parentUserId, childId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ChildProfileDetailDto
            {
                StudentId = childId,
                StudentCode = "HS2026101",
                FullName = "Lê Gia Huy",
                ClassName = "11A3",
                GradeLevel = "Khối 11",
                AcademicYear = "2025 – 2026",
                HomeroomTeacher = "Cô Phạm Lan",
                SchoolName = "Trường THPT Nguyễn Trãi"
            });

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Get, $"/api/parent/children/{childId}", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var detail = await response.Content.ReadFromJsonAsync<ChildProfileDetailDto>();
        Assert.NotNull(detail);
        Assert.Equal(childId, detail.StudentId);
        Assert.Equal("11A3", detail.ClassName);
        Assert.Equal("Cô Phạm Lan", detail.HomeroomTeacher);
    }

    [Fact]
    public async Task GetDashboard_WhenSwitchingBetweenLinkedChildren_ReturnsSelectedChildData()
    {
        var parentUserId = Guid.NewGuid();
        var childAId = Guid.NewGuid();
        var childBId = Guid.NewGuid();
        var children = new List<LinkedChildDto>
        {
            new() { StudentId = childAId, StudentCode = "HS101", FullName = "Nguyễn Gia Bảo", ClassName = "11A1", HomeroomTeacher = "Cô Lan" },
            new() { StudentId = childBId, StudentCode = "HS202", FullName = "Nguyễn Gia Hân", ClassName = "8A2", HomeroomTeacher = "Thầy Minh" }
        };

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(children);
        mock.Setup(s => s.GetDashboardSummaryAsync(parentUserId, childAId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentDashboardSummaryDto { SelectedChild = children[0], Children = children });
        mock.Setup(s => s.GetDashboardSummaryAsync(parentUserId, childBId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentDashboardSummaryDto { SelectedChild = children[1], Children = children });

        using var client = CreateClient(mock);

        using var reqA = CreateRequest(HttpMethod.Get, $"/api/parent/dashboard?studentId={childAId}", userId: parentUserId, role: "parent");
        var respA = await client.SendAsync(reqA);
        Assert.Equal(HttpStatusCode.OK, respA.StatusCode);
        var dashA = await respA.Content.ReadFromJsonAsync<ParentDashboardSummaryDto>();
        Assert.NotNull(dashA);
        Assert.Equal(childAId, dashA.SelectedChild.StudentId);
        Assert.Equal("11A1", dashA.SelectedChild.ClassName);

        using var reqB = CreateRequest(HttpMethod.Get, $"/api/parent/dashboard?studentId={childBId}", userId: parentUserId, role: "parent");
        var respB = await client.SendAsync(reqB);
        Assert.Equal(HttpStatusCode.OK, respB.StatusCode);
        var dashB = await respB.Content.ReadFromJsonAsync<ParentDashboardSummaryDto>();
        Assert.NotNull(dashB);
        Assert.Equal(childBId, dashB.SelectedChild.StudentId);
        Assert.Equal("8A2", dashB.SelectedChild.ClassName);
        Assert.Equal("Thầy Minh", dashB.SelectedChild.HomeroomTeacher);
    }

    [Fact]
    public async Task GetDashboard_WhenNoLinkedChildren_Returns200WithEmptyChildrenList()
    {
        var parentUserId = Guid.NewGuid();
        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetDashboardSummaryAsync(parentUserId, null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentDashboardSummaryDto
            {
                Parent = new ParentProfileDto { UserId = parentUserId, FullName = "Phụ huynh mới", LinkedChildrenCount = 0 },
                SelectedChild = new LinkedChildDto(),
                Children = new List<LinkedChildDto>()
            });

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Get, "/api/parent/dashboard", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var dash = await response.Content.ReadFromJsonAsync<ParentDashboardSummaryDto>();
        Assert.NotNull(dash);
        Assert.Empty(dash.Children);
        Assert.Equal(Guid.Empty, dash.SelectedChild.StudentId);
    }

    private sealed class TestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "ParentTestScheme";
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
