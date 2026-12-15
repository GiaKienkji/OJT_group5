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

public class FeesAndReceiptsPortalTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public FeesAndReceiptsPortalTests(WebApplicationFactory<Program> factory)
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
                    options.DefaultAuthenticateScheme = FeesTestAuthHandler.SchemeName;
                    options.DefaultChallengeScheme = FeesTestAuthHandler.SchemeName;
                    options.DefaultForbidScheme = FeesTestAuthHandler.SchemeName;
                }).AddScheme<AuthenticationSchemeOptions, FeesTestAuthHandler>(
                    FeesTestAuthHandler.SchemeName, _ => { });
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
        if (role != null) request.Headers.Add(FeesTestAuthHandler.RoleHeader, role);
        if (userId.HasValue) request.Headers.Add(FeesTestAuthHandler.UserIdHeader, userId.Value.ToString());
        if (body != null) request.Content = JsonContent.Create(body);
        return request;
    }

    [Theory]
    [InlineData("GET", "/api/student/fees")]
    [InlineData("GET", "/api/student/fees/receipts/BL-2026-001")]
    [InlineData("POST", "/api/student/fees/simulate-confirm/11111111-1111-1111-1111-111111111111")]
    [InlineData("GET", "/api/parent/fees/family-overview")]
    [InlineData("GET", "/api/parent/children/11111111-1111-1111-1111-111111111111/fees")]
    [InlineData("GET", "/api/parent/children/11111111-1111-1111-1111-111111111111/fees/transactions")]
    [InlineData("GET", "/api/parent/children/11111111-1111-1111-1111-111111111111/fees/notifications")]
    [InlineData("POST", "/api/parent/children/11111111-1111-1111-1111-111111111111/fees/simulate-confirm/22222222-2222-2222-2222-222222222222")]
    public async Task FeeEndpoints_WhenUnauthenticated_Return401Unauthorized(string method, string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));
        using var request = CreateRequest(new HttpMethod(method), url);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("parent", "GET", "/api/student/fees")]
    [InlineData("teacher", "GET", "/api/student/fees/receipts/BL-2026-001")]
    [InlineData("student", "GET", "/api/parent/fees/family-overview")]
    [InlineData("teacher", "GET", "/api/parent/children/11111111-1111-1111-1111-111111111111/fees/transactions")]
    // User portals MUST NOT be allowed to manually modify/confirm transactions
    [InlineData("student", "POST", "/api/student/fees/simulate-confirm/11111111-1111-1111-1111-111111111111")]
    [InlineData("parent", "POST", "/api/parent/children/11111111-1111-1111-1111-111111111111/fees/simulate-confirm/22222222-2222-2222-2222-222222222222")]
    public async Task FeeEndpoints_WhenWrongRoleOrPortalModifiesTransaction_Return403Forbidden(string role, string method, string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));
        using var request = CreateRequest(new HttpMethod(method), url, userId: Guid.NewGuid(), role: role);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("fees")]
    [InlineData("fees/transactions")]
    [InlineData("fees/notifications")]
    [InlineData("fees/export")]
    public async Task ParentFeeEndpoints_ForUnlinkedStudent_Return403Forbidden(string suffix)
    {
        var parentId = Guid.NewGuid();
        var linkedChildId = Guid.NewGuid();
        var unlinkedChildId = Guid.NewGuid();

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = linkedChildId, FullName = "Con Hợp Lệ" } });

        using var client = CreateClient(parentMock: parentMock);
        using var request = CreateRequest(
            HttpMethod.Get,
            $"/api/parent/children/{unlinkedChildId}/{suffix}",
            userId: parentId,
            role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task StudentGetFees_AndReceiptDetail_Return200OkAnd404WhenMissing()
    {
        var studentUserId = Guid.NewGuid();
        var studentMock = new Mock<IStudentPortalService>();
        studentMock.Setup(s => s.GetFeesAsync(studentUserId, null, null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new StudentFeeSummaryDto
            {
                TotalPayable = 3000000,
                TotalPaid = 2000000,
                RemainingBalance = 1000000
            });
        studentMock.Setup(s => s.GetReceiptDetailAsync(studentUserId, "BL-2026-001", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ElectronicReceiptDto
            {
                ReceiptCode = "BL-2026-001",
                StudentName = "Nguyễn Minh"
            });
        studentMock.Setup(s => s.GetReceiptDetailAsync(studentUserId, "BL-NOT-FOUND", It.IsAny<CancellationToken>()))
            .ReturnsAsync((ElectronicReceiptDto?)null);

        using var client = CreateClient(studentMock: studentMock);

        using var feeReq = CreateRequest(HttpMethod.Get, "/api/student/fees", userId: studentUserId, role: "student");
        var feeResp = await client.SendAsync(feeReq);
        Assert.Equal(HttpStatusCode.OK, feeResp.StatusCode);
        var feeSummary = await feeResp.Content.ReadFromJsonAsync<StudentFeeSummaryDto>();
        Assert.NotNull(feeSummary);
        Assert.Equal(1000000, feeSummary!.RemainingBalance);

        using var receiptOkReq = CreateRequest(HttpMethod.Get, "/api/student/fees/receipts/BL-2026-001", userId: studentUserId, role: "student");
        var receiptOkResp = await client.SendAsync(receiptOkReq);
        Assert.Equal(HttpStatusCode.OK, receiptOkResp.StatusCode);
        var receipt = await receiptOkResp.Content.ReadFromJsonAsync<ElectronicReceiptDto>();
        Assert.NotNull(receipt);
        Assert.Equal("BL-2026-001", receipt!.ReceiptCode);

        using var receiptMissingReq = CreateRequest(HttpMethod.Get, "/api/student/fees/receipts/BL-NOT-FOUND", userId: studentUserId, role: "student");
        var receiptMissingResp = await client.SendAsync(receiptMissingReq);
        Assert.Equal(HttpStatusCode.NotFound, receiptMissingResp.StatusCode);
    }

    [Fact]
    public async Task ParentGetFees_TransactionsAndNotifications_ForLinkedChild_Return200Ok()
    {
        var parentId = Guid.NewGuid();
        var childId = Guid.NewGuid();

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = childId, CanViewFinance = true, FullName = "Nguyễn Minh" } });
        parentMock.Setup(s => s.GetChildFeesAsync(parentId, childId, null, null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ChildFeeSummaryDto
            {
                TotalAssigned = 5000000,
                TotalPaid = 3500000,
                OutstandingBalance = 1500000
            });
        parentMock.Setup(s => s.GetChildPaymentTransactionsAsync(parentId, childId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<ParentPaymentTransactionDto>
            {
                new() { Id = Guid.NewGuid(), Amount = 3500000, Status = "Paid" }
            });
        parentMock.Setup(s => s.GetChildFeeNotificationsAsync(parentId, childId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<ParentFeeNotificationDto>
            {
                new() { Title = "Nhắc đóng học phí HK1", Type = "due_reminder" }
            });

        using var client = CreateClient(parentMock: parentMock);

        using var feesReq = CreateRequest(HttpMethod.Get, $"/api/parent/children/{childId}/fees", userId: parentId, role: "parent");
        var feesResp = await client.SendAsync(feesReq);
        Assert.Equal(HttpStatusCode.OK, feesResp.StatusCode);
        var fees = await feesResp.Content.ReadFromJsonAsync<ChildFeeSummaryDto>();
        Assert.Equal(1500000, fees!.OutstandingBalance);

        using var txReq = CreateRequest(HttpMethod.Get, $"/api/parent/children/{childId}/fees/transactions", userId: parentId, role: "parent");
        var txResp = await client.SendAsync(txReq);
        Assert.Equal(HttpStatusCode.OK, txResp.StatusCode);
        var txs = await txResp.Content.ReadFromJsonAsync<List<ParentPaymentTransactionDto>>();
        Assert.Single(txs!);

        using var notifReq = CreateRequest(HttpMethod.Get, $"/api/parent/children/{childId}/fees/notifications", userId: parentId, role: "parent");
        var notifResp = await client.SendAsync(notifReq);
        Assert.Equal(HttpStatusCode.OK, notifResp.StatusCode);
        var notifs = await notifResp.Content.ReadFromJsonAsync<List<ParentFeeNotificationDto>>();
        Assert.Single(notifs!);
    }

    private sealed class FeesTestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "FeesTestScheme";
        public const string RoleHeader = "X-Test-Role";
        public const string UserIdHeader = "X-Test-UserId";

        public FeesTestAuthHandler(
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
