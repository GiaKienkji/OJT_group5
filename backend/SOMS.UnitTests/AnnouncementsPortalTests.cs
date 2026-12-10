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

public class AnnouncementsPortalTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public AnnouncementsPortalTests(WebApplicationFactory<Program> factory)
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
                    options.DefaultAuthenticateScheme = AnnouncementsTestAuthHandler.SchemeName;
                    options.DefaultChallengeScheme = AnnouncementsTestAuthHandler.SchemeName;
                    options.DefaultForbidScheme = AnnouncementsTestAuthHandler.SchemeName;
                }).AddScheme<AuthenticationSchemeOptions, AnnouncementsTestAuthHandler>(
                    AnnouncementsTestAuthHandler.SchemeName, _ => { });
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
        if (role != null) request.Headers.Add(AnnouncementsTestAuthHandler.RoleHeader, role);
        if (userId.HasValue) request.Headers.Add(AnnouncementsTestAuthHandler.UserIdHeader, userId.Value.ToString());
        if (body != null) request.Content = JsonContent.Create(body);
        return request;
    }

    [Theory]
    [InlineData("GET", "/api/student/announcements")]
    [InlineData("POST", "/api/student/announcements/11111111-1111-1111-1111-111111111111/read")]
    [InlineData("GET", "/api/parent/announcements")]
    [InlineData("PUT", "/api/parent/announcements/11111111-1111-1111-1111-111111111111/acknowledge")]
    [InlineData("POST", "/api/parent/announcements")]
    [InlineData("GET", "/api/parent/announcements/stats")]
    public async Task AnnouncementEndpoints_WhenUnauthenticated_Return401Unauthorized(string method, string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));
        var body = method == "POST" && url == "/api/parent/announcements"
            ? new CreateParentAnnouncementInput { Title = "Thông báo", Content = "Nội dung" }
            : null;
        using var request = CreateRequest(new HttpMethod(method), url, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("parent", "GET", "/api/student/announcements")]
    [InlineData("student", "GET", "/api/parent/announcements")]
    [InlineData("student", "POST", "/api/parent/announcements")]
    [InlineData("parent", "POST", "/api/parent/announcements")]
    [InlineData("parent", "GET", "/api/parent/announcements/stats")]
    public async Task AnnouncementEndpoints_WhenWrongRole_Return403Forbidden(string role, string method, string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));
        var body = method == "POST" && url == "/api/parent/announcements"
            ? new CreateParentAnnouncementInput { Title = "Thông báo", Content = "Nội dung" }
            : null;
        using var request = CreateRequest(new HttpMethod(method), url, userId: Guid.NewGuid(), role: role, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task CreateAnnouncement_WhenTeacherAttemptsSchoolWide_Returns403Forbidden()
    {
        var parentMock = new Mock<IParentPortalService>(MockBehavior.Strict);
        using var client = CreateClient(parentMock: parentMock);

        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent/announcements",
            userId: Guid.NewGuid(),
            role: "teacher",
            body: new CreateParentAnnouncementInput
            {
                Title = "Thông báo toàn trường trái phép",
                Content = "Giáo viên không có quyền gửi toàn trường.",
                StudentId = null
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        parentMock.Verify(
            s => s.CreateAnnouncementAsync(It.IsAny<CreateParentAnnouncementInput>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task CreateAnnouncement_WhenTeacherSendsScopedAnnouncement_Returns200Ok()
    {
        var targetStudentId = Guid.NewGuid();
        var createdId = Guid.NewGuid();
        var parentMock = new Mock<IParentPortalService>();
        parentMock
            .Setup(s => s.CreateAnnouncementAsync(
                It.Is<CreateParentAnnouncementInput>(x => x.StudentId == targetStudentId),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentAnnouncementDto
            {
                Id = createdId,
                Title = "Nhắc nhở lớp học",
                Sender = "GVCN",
                Summary = "Nội dung ngắn",
                Content = "Nội dung chi tiết cho phụ huynh học sinh."
            });

        using var client = CreateClient(parentMock: parentMock);
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent/announcements",
            userId: Guid.NewGuid(),
            role: "teacher",
            body: new CreateParentAnnouncementInput
            {
                Title = "Nhắc nhở lớp học",
                Content = "Nội dung chi tiết cho phụ huynh học sinh.",
                StudentId = targetStudentId
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var dto = await response.Content.ReadFromJsonAsync<ParentAnnouncementDto>();
        Assert.NotNull(dto);
        Assert.Equal(createdId, dto!.Id);
    }

    [Theory]
    [InlineData("school_management")]
    [InlineData("academic_affairs")]
    [InlineData("system_admin")]
    public async Task CreateAnnouncement_WhenAuthorizedRoleSendsSchoolWide_Returns200Ok(string role)
    {
        var createdId = Guid.NewGuid();
        var parentMock = new Mock<IParentPortalService>();
        parentMock
            .Setup(s => s.CreateAnnouncementAsync(
                It.Is<CreateParentAnnouncementInput>(x => x.StudentId == null),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentAnnouncementDto
            {
                Id = createdId,
                Title = "Thông báo toàn trường",
                Sender = "Ban Giám hiệu",
                Summary = "Kế hoạch học kỳ mới",
                Content = "Kế hoạch tổ chức khai giảng toàn trường."
            });

        using var client = CreateClient(parentMock: parentMock);
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent/announcements",
            userId: Guid.NewGuid(),
            role: role,
            body: new CreateParentAnnouncementInput
            {
                Title = "Thông báo toàn trường",
                Content = "Kế hoạch tổ chức khai giảng toàn trường.",
                StudentId = null
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var dto = await response.Content.ReadFromJsonAsync<ParentAnnouncementDto>();
        Assert.NotNull(dto);
        Assert.Equal(createdId, dto!.Id);
    }

    [Theory]
    [InlineData("", "Nội dung hợp lệ")]
    [InlineData("Tiêu đề hợp lệ", "   ")]
    public async Task CreateAnnouncement_WhenMissingTitleOrContent_Returns400BadRequest(string title, string content)
    {
        using var client = CreateClient(parentMock: new Mock<IParentPortalService>(MockBehavior.Strict));
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent/announcements",
            userId: Guid.NewGuid(),
            role: "school_management",
            body: new CreateParentAnnouncementInput
            {
                Title = title,
                Content = content
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task StudentMarkAnnouncementRead_PersistsPerAuthenticatedUser_Returns200Ok()
    {
        var studentUserId = Guid.NewGuid();
        var announcementId = Guid.NewGuid();
        var studentMock = new Mock<IStudentPortalService>();
        studentMock
            .Setup(s => s.MarkAnnouncementAsReadAsync(studentUserId, announcementId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        using var client = CreateClient(studentMock: studentMock);
        using var request = CreateRequest(
            HttpMethod.Post,
            $"/api/student/announcements/{announcementId}/read",
            userId: studentUserId,
            role: "student");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        studentMock.Verify(
            s => s.MarkAnnouncementAsReadAsync(studentUserId, announcementId, It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task ParentAcknowledgeAnnouncement_PersistsPerAuthenticatedUser_Returns200Ok()
    {
        var parentUserId = Guid.NewGuid();
        var announcementId = Guid.NewGuid();
        var parentMock = new Mock<IParentPortalService>();
        parentMock
            .Setup(s => s.AcknowledgeAnnouncementAsync(parentUserId, announcementId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentAnnouncementDto
            {
                Id = announcementId,
                Title = "Thông báo họp phụ huynh",
                IsRead = true,
                IsAcknowledged = true
            });

        using var client = CreateClient(parentMock: parentMock);
        using var request = CreateRequest(
            HttpMethod.Put,
            $"/api/parent/announcements/{announcementId}/acknowledge",
            userId: parentUserId,
            role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var dto = await response.Content.ReadFromJsonAsync<ParentAnnouncementDto>();
        Assert.NotNull(dto);
        Assert.True(dto!.IsAcknowledged);
        parentMock.Verify(
            s => s.AcknowledgeAnnouncementAsync(parentUserId, announcementId, It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task GetAnnouncementStats_WhenAuthorizedManagement_Returns200OkWithStats()
    {
        var annId = Guid.NewGuid();
        var parentMock = new Mock<IParentPortalService>();
        parentMock
            .Setup(s => s.GetAnnouncementStatsAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<AnnouncementReadStatsDto>
            {
                new()
                {
                    AnnouncementId = annId,
                    Title = "Thông báo lịch kiểm tra",
                    TotalTargets = 40,
                    ReadCount = 35
                }
            });

        using var client = CreateClient(parentMock: parentMock);
        using var request = CreateRequest(
            HttpMethod.Get,
            "/api/parent/announcements/stats",
            userId: Guid.NewGuid(),
            role: "school_management");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var stats = await response.Content.ReadFromJsonAsync<List<AnnouncementReadStatsDto>>();
        Assert.NotNull(stats);
        Assert.Single(stats!);
        Assert.Equal(35, stats![0].ReadCount);
    }

    [Fact]
    public async Task StudentCreateInquiry_WhenQuestionEmpty_Returns400BadRequest()
    {
        using var client = CreateClient(studentMock: new Mock<IStudentPortalService>(MockBehavior.Strict));
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/student/announcements/ann-01/questions",
            userId: Guid.NewGuid(),
            role: "student",
            body: new CreateAnnouncementInquiryInput { Question = "   " });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private sealed class AnnouncementsTestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "AnnouncementsTestScheme";
        public const string RoleHeader = "X-Test-Role";
        public const string UserIdHeader = "X-Test-UserId";

        public AnnouncementsTestAuthHandler(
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
