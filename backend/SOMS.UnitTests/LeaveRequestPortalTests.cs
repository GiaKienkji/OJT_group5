using System.Net;
using System.Net.Http.Headers;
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

public class LeaveRequestPortalTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public LeaveRequestPortalTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClient(Mock<IParentPortalService> parentMock)
    {
        return _factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IParentPortalService>();
                services.AddScoped(_ => parentMock.Object);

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
    [InlineData("GET", "/api/parent/leave-requests")]
    [InlineData("POST", "/api/parent/leave-requests")]
    [InlineData("POST", "/api/parent/leave-requests/11111111-1111-1111-1111-111111111111/cancel")]
    public async Task LeaveRequestEndpoints_WhenUnauthenticated_Return401Unauthorized(string method, string url)
    {
        using var client = CreateClient(new Mock<IParentPortalService>(MockBehavior.Strict));
        var body = method == "POST" && url.EndsWith("leave-requests")
            ? new CreateParentLeaveRequestDto { StudentId = Guid.NewGuid(), StartDate = "2026-12-10", EndDate = "2026-12-10", Reason = "Ốm" }
            : null;
        using var request = CreateRequest(new HttpMethod(method), url, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("student", "GET", "/api/parent/leave-requests")]
    [InlineData("teacher", "POST", "/api/parent/leave-requests")]
    [InlineData("accountant", "POST", "/api/parent/leave-requests/11111111-1111-1111-1111-111111111111/cancel")]
    public async Task LeaveRequestEndpoints_WhenWrongRole_Return403Forbidden(string role, string method, string url)
    {
        using var client = CreateClient(new Mock<IParentPortalService>(MockBehavior.Strict));
        var body = method == "POST" && url.EndsWith("leave-requests")
            ? new CreateParentLeaveRequestDto { StudentId = Guid.NewGuid(), StartDate = "2026-12-10", EndDate = "2026-12-10", Reason = "Ốm" }
            : null;
        using var request = CreateRequest(new HttpMethod(method), url, userId: Guid.NewGuid(), role: role, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task CreateLeaveRequest_WhenChildNotLinked_Returns403Forbidden()
    {
        var parentUserId = Guid.NewGuid();
        var linkedChildId = Guid.NewGuid();
        var unlinkedChildId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = linkedChildId, FullName = "Con Hợp Lệ" } });

        using var client = CreateClient(mock);
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent/leave-requests",
            userId: parentUserId,
            role: "parent",
            body: new CreateParentLeaveRequestDto
            {
                StudentId = unlinkedChildId,
                StartDate = "2026-12-11",
                EndDate = "2026-12-12",
                Reason = "Bị sốt"
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        mock.Verify(s => s.CreateLeaveRequestAsync(It.IsAny<Guid>(), It.IsAny<CreateParentLeaveRequestDto>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData("2026-12-15", "2026-12-10", "Nghỉ ốm")] // endDate < startDate
    [InlineData("2026-12-01", "2027-01-15", "Nghỉ dài")] // > 30 days
    [InlineData("invalid", "2026-12-10", "Nghỉ ốm")] // invalid date
    [InlineData("2026-12-10", "2026-12-10", "   ")] // empty reason
    public async Task CreateLeaveRequest_WithInvalidTimeOrReason_Returns400BadRequest(string startDate, string endDate, string reason)
    {
        var mock = new Mock<IParentPortalService>(MockBehavior.Strict);
        using var client = CreateClient(mock);
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent/leave-requests",
            userId: Guid.NewGuid(),
            role: "parent",
            body: new CreateParentLeaveRequestDto
            {
                StudentId = Guid.NewGuid(),
                StartDate = startDate,
                EndDate = endDate,
                Reason = reason
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UploadLeaveAttachment_WithDisallowedExtension_Returns400BadRequest()
    {
        using var client = CreateClient(new Mock<IParentPortalService>(MockBehavior.Strict));
        using var form = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(new byte[] { 1, 2, 3, 4 });
        fileContent.Headers.ContentType = MediaTypeHeaderValue.Parse("application/octet-stream");
        form.Add(fileContent, "file", "malware.exe");

        using var request = CreateRequest(HttpMethod.Post, "/api/parent/leave-requests/upload", userId: Guid.NewGuid(), role: "parent");
        request.Content = form;

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateLeaveRequest_WhenValidAndLinked_Returns201Created()
    {
        var parentUserId = Guid.NewGuid();
        var childId = Guid.NewGuid();
        var createdId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.GetLinkedChildrenAsync(parentUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = childId, FullName = "Trần Minh Quân", ClassName = "10A1" } });
        mock.Setup(s => s.CreateLeaveRequestAsync(parentUserId, It.IsAny<CreateParentLeaveRequestDto>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentLeaveRequestDto
            {
                Id = createdId,
                StudentId = childId,
                StudentName = "Trần Minh Quân",
                ClassName = "10A1",
                StartDate = "11/12/2026",
                EndDate = "12/12/2026",
                TotalDays = 2,
                Reason = "Khám bệnh",
                Status = "pending",
                StatusTextVi = "Chờ duyệt"
            });

        using var client = CreateClient(mock);
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent/leave-requests",
            userId: parentUserId,
            role: "parent",
            body: new CreateParentLeaveRequestDto
            {
                StudentId = childId,
                StartDate = "11/12/2026",
                EndDate = "12/12/2026",
                Reason = "Khám bệnh"
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<ParentLeaveRequestDto>();
        Assert.NotNull(created);
        Assert.Equal(createdId, created.Id);
        Assert.Equal("pending", created.Status);
    }

    [Fact]
    public async Task CancelLeaveRequest_WhenPending_Returns200Cancelled()
    {
        var parentUserId = Guid.NewGuid();
        var reqId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.CancelLeaveRequestAsync(parentUserId, reqId.ToString(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((true, null, new ParentLeaveRequestDto { Id = reqId, Status = "cancelled", StatusTextVi = "Đã hủy" }));

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Post, $"/api/parent/leave-requests/{reqId}/cancel", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var cancelled = await response.Content.ReadFromJsonAsync<ParentLeaveRequestDto>();
        Assert.NotNull(cancelled);
        Assert.Equal("cancelled", cancelled.Status);
    }

    [Fact]
    public async Task CancelLeaveRequest_WhenAlreadyApproved_Returns409Conflict()
    {
        var parentUserId = Guid.NewGuid();
        var reqId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.CancelLeaveRequestAsync(parentUserId, reqId.ToString(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((false, "INVALID_STATUS", new ParentLeaveRequestDto { Id = reqId, Status = "approved" }));

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Post, $"/api/parent/leave-requests/{reqId}/cancel", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task CancelLeaveRequest_WhenNotOwnedByParent_Returns403Forbidden()
    {
        var parentUserId = Guid.NewGuid();
        var reqId = Guid.NewGuid();

        var mock = new Mock<IParentPortalService>();
        mock.Setup(s => s.CancelLeaveRequestAsync(parentUserId, reqId.ToString(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((false, "FORBIDDEN", null));

        using var client = CreateClient(mock);
        using var request = CreateRequest(HttpMethod.Post, $"/api/parent/leave-requests/{reqId}/cancel", userId: parentUserId, role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    private sealed class TestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "LeaveRequestTestScheme";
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
