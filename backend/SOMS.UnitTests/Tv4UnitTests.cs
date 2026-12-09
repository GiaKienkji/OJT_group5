using System.IO.Compression;
using System.Reflection;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using SOMS.Api.Authorization;
using SOMS.Api.Controllers;
using SOMS.Application.Common.Models;
using SOMS.Application.Common.Security;
using SOMS.Application.Modules.Finance.DTOs;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Authorization;
using SOMS.Infrastructure.Data;
using SOMS.Infrastructure.Services;
using SOMS.Infrastructure.Services.Finance;
using Xunit;

namespace SOMS.UnitTests;

public sealed class Tv4UnitTests
{
    [Fact]
    public void Tv4SessionHelpers_ValidateRequiredOptionalChoiceAndMoney()
    {
        Assert.Equal("Học phí", Tv4Session.Required("  Học phí  ", "Name"));
        Assert.Throws<ArgumentException>(() => Tv4Session.Required("   ", "Name"));
        Assert.Throws<ArgumentException>(() => Tv4Session.Required(new string('a', 4001), "Name"));

        Assert.Null(Tv4Session.Optional("   "));
        Assert.Equal("ghi chú", Tv4Session.Optional("  ghi chú  "));

        Assert.Equal("approved", Tv4Session.Choice("approved", "approved", "rejected"));
        Assert.Throws<ArgumentException>(() => Tv4Session.Choice("pending", "approved", "rejected"));

        Assert.Equal(150000.25m, Tv4Session.Money(150000.25m));
        Assert.Equal(0m, Tv4Session.Money(0m, zero: true));
        Assert.Throws<ArgumentException>(() => Tv4Session.Money(0m, zero: false));
        Assert.Throws<ArgumentException>(() => Tv4Session.Money(-1m, zero: true));
        Assert.Throws<ArgumentException>(() => Tv4Session.Money(10.123m));
    }

    [Fact]
    public void Tv4RowJsonConverter_ConvertsSnakeCaseKeysToCamelCase()
    {
        var row = new Tv4Row
        {
            ["student_code"] = "HS001",
            ["amount_due"] = 500000m,
            ["history"] = new List<Tv4Row>
            {
                new() { ["event_type"] = "decision", ["new_status"] = "approved" }
            }
        };

        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        options.Converters.Add(new Tv4RowJsonConverter());

        var json = JsonSerializer.SerializeToElement(row, options);
        Assert.Equal("HS001", json.GetProperty("studentCode").GetString());
        Assert.Equal(500000m, json.GetProperty("amountDue").GetDecimal());
        var firstEvent = Assert.Single(json.GetProperty("history").EnumerateArray());
        Assert.Equal("decision", firstEvent.GetProperty("eventType").GetString());
        Assert.Equal("approved", firstEvent.GetProperty("newStatus").GetString());

        Assert.Throws<JsonException>(() => JsonSerializer.Deserialize<Tv4Row>("{}", options));
    }

    [Fact]
    public void Tv4Export_GeneratesValidXlsxAndPdfWithVietnameseContent()
    {
        var headers = new[] { "Mã HS", "Họ tên", "Số tiền" };
        var rows = new[]
        {
            new object?[] { "HS01", "Nguyễn Văn Ánh", 1250000m },
            new object?[] { "HS02", "Trần Thị Bình", 750000m }
        };

        var xlsx = Tv4Export.Create("Báo cáo học phí", headers, rows, "xlsx", "finance-test");
        Assert.Equal("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx.ContentType);
        Assert.Equal("finance-test.xlsx", xlsx.FileName);

        using (var zip = new ZipArchive(new MemoryStream(xlsx.Content)))
        {
            using var reader = new StreamReader(zip.GetEntry("xl/worksheets/sheet1.xml")!.Open(), Encoding.UTF8);
            var xml = reader.ReadToEnd();
            Assert.Contains("Báo cáo học phí", xml);
            Assert.Contains("Nguyễn Văn Ánh", xml);
            Assert.Contains("1250000", xml);
        }

        var pdf = Tv4Export.Create("Báo cáo học phí", headers, rows, "pdf", "finance-test");
        Assert.Equal("application/pdf", pdf.ContentType);
        Assert.Equal("finance-test.pdf", pdf.FileName);
        Assert.Equal("%PDF", Encoding.ASCII.GetString(pdf.Content, 0, 4));
        Assert.True(pdf.Content.Length > 1000);

        var emptyPdf = Tv4Export.Create("Báo cáo trống", headers, Array.Empty<object?[]>(), "pdf", "empty-test");
        Assert.Equal("%PDF", Encoding.ASCII.GetString(emptyPdf.Content, 0, 4));

        Assert.Throws<ArgumentException>(() => Tv4Export.Create("Invalid", headers, rows, "csv", "bad"));
    }

    [Fact]
    public async Task RequirePermission_SupportsSingleAndMultiPermissionOrMatching()
    {
        var provider = new PermissionPolicyProvider(Options.Create(new AuthorizationOptions()));
        var attr = new RequirePermissionAttribute(PermissionCodes.FinanceManage, PermissionCodes.WorkflowApprove);
        var policy = await provider.GetPolicyAsync(attr.Policy!);

        Assert.NotNull(policy);
        var requirement = Assert.Single(policy!.Requirements.OfType<PermissionRequirement>());
        Assert.Equal(new[] { PermissionCodes.FinanceManage, PermissionCodes.WorkflowApprove }, requirement.Permissions);

        var services = new ServiceCollection();
        services.AddDbContext<SomsDbContext>(o => o.UseInMemoryDatabase("tv4-perm-test-" + Guid.NewGuid()));
        using var sp = services.BuildServiceProvider();
        var handler = new PermissionAuthorizationHandler(sp.GetRequiredService<IServiceScopeFactory>());

        var approver = new ClaimsPrincipal(new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()),
            new Claim("permissions", PermissionCodes.WorkflowApprove)
        }, "Bearer"));
        var approveCtx = new AuthorizationHandlerContext(new[] { requirement }, approver, null);
        await handler.HandleAsync(approveCtx);
        Assert.True(approveCtx.HasSucceeded);

        var unauthorized = new ClaimsPrincipal(new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()),
            new Claim("permissions", PermissionCodes.RepairsManage)
        }, "Bearer"));
        var denyCtx = new AuthorizationHandlerContext(new[] { requirement }, unauthorized, null);
        await handler.HandleAsync(denyCtx);
        Assert.False(denyCtx.HasSucceeded);
    }

    [Fact]
    public async Task FinanceService_Rules_RejectsNullRuleItemWithArgumentException()
    {
        var options = new DbContextOptionsBuilder<SomsDbContext>()
            .UseNpgsql("Host=localhost;Database=postgres;Username=postgres;Password=test;")
            .Options;
        await using var db = new SomsDbContext(options);
        var store = new Tv4Store(db, new StubTv4Identity());
        var service = new FinanceService(store);

        var ex = await Assert.ThrowsAsync<ArgumentException>(() =>
            service.Rules(Guid.NewGuid(), new List<FeeRuleInput> { null! }, CancellationToken.None));
        Assert.Equal("Rule item is required.", ex.Message);
    }

    [Theory]
    [InlineData(nameof(FacilityController.Rooms), PermissionCodes.RoomsManage, true)]
    [InlineData(nameof(FacilityController.Rooms), PermissionCodes.ClassesManage, true)]
    [InlineData(nameof(FacilityController.Rooms), PermissionCodes.TimetablesDraft, true)]
    [InlineData(nameof(FacilityController.Rooms), PermissionCodes.ExamsManage, true)]
    [InlineData(nameof(FacilityController.Rooms), PermissionCodes.AcademicManage, true)]
    [InlineData(nameof(FacilityController.Rooms), PermissionCodes.SchedulingManage, true)]
    [InlineData(nameof(FacilityController.Rooms), PermissionCodes.OperationsView, true)]
    [InlineData(nameof(FacilityController.Rooms), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FacilityController.CreateRoom), PermissionCodes.RoomsManage, true)]
    [InlineData(nameof(FacilityController.CreateRoom), PermissionCodes.ClassesManage, false)]
    [InlineData(nameof(FacilityController.CreateRoom), PermissionCodes.AcademicManage, false)]
    [InlineData(nameof(FacilityController.UpdateRoom), PermissionCodes.RoomsManage, true)]
    [InlineData(nameof(FacilityController.UpdateRoom), PermissionCodes.OperationsView, false)]
    [InlineData(nameof(FacilityController.Dashboard), PermissionCodes.RoomsManage, true)]
    [InlineData(nameof(FacilityController.Dashboard), PermissionCodes.OperationsView, true)]
    [InlineData(nameof(FacilityController.Dashboard), PermissionCodes.AnalyticsView, true)]
    [InlineData(nameof(FacilityController.Dashboard), PermissionCodes.FacilitiesApprovePurchase, true)]
    [InlineData(nameof(FacilityController.Dashboard), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FacilityController.Stats), PermissionCodes.RoomsManage, true)]
    [InlineData(nameof(FacilityController.Stats), PermissionCodes.OperationsView, true)]
    [InlineData(nameof(FacilityController.Stats), PermissionCodes.AnalyticsView, true)]
    [InlineData(nameof(FacilityController.Stats), PermissionCodes.FacilitiesApprovePurchase, true)]
    [InlineData(nameof(FacilityController.Stats), PermissionCodes.ParentChildrenView, false)]
    [InlineData(nameof(FacilityController.Loans), PermissionCodes.AssetsManage, true)]
    [InlineData(nameof(FacilityController.Loans), PermissionCodes.WorkflowSubmit, true)]
    [InlineData(nameof(FacilityController.Loans), PermissionCodes.StudentProfileView, false)]
    [InlineData(nameof(FacilityController.RequestLoan), PermissionCodes.WorkflowSubmit, true)]
    [InlineData(nameof(FacilityController.RequestLoan), PermissionCodes.ParentChildrenView, false)]
    [InlineData(nameof(FacilityController.Handover), PermissionCodes.AssetsManage, true)]
    [InlineData(nameof(FacilityController.Handover), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FacilityController.Return), PermissionCodes.AssetsManage, true)]
    [InlineData(nameof(FacilityController.Return), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FacilityController.Incidents), PermissionCodes.RepairsManage, true)]
    [InlineData(nameof(FacilityController.Incidents), PermissionCodes.WorkflowSubmit, true)]
    [InlineData(nameof(FacilityController.Incidents), PermissionCodes.ParentChildrenView, false)]
    [InlineData(nameof(FacilityController.ReportIncident), PermissionCodes.WorkflowSubmit, true)]
    [InlineData(nameof(FacilityController.Severity), PermissionCodes.RepairsManage, true)]
    [InlineData(nameof(FacilityController.Severity), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FacilityController.CreateRepair), PermissionCodes.RepairsManage, true)]
    [InlineData(nameof(FacilityController.CreateRepair), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FacilityController.Handler), PermissionCodes.RepairsManage, true)]
    [InlineData(nameof(FacilityController.Handler), PermissionCodes.OperationsView, false)]
    [InlineData(nameof(FacilityController.Progress), PermissionCodes.RepairsManage, true)]
    [InlineData(nameof(FacilityController.Progress), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FacilityController.Result), PermissionCodes.RepairsManage, true)]
    [InlineData(nameof(FacilityController.Result), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FacilityController.Complete), PermissionCodes.RepairsManage, true)]
    [InlineData(nameof(FacilityController.Complete), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FacilityController.Export), PermissionCodes.AssetsManage, true)]
    [InlineData(nameof(FacilityController.Export), PermissionCodes.OperationsView, false)]
    public async Task FacilityController_PermissionMatrix_MatchesCrossModulePolicy(string actionName, string permission, bool expectedAllowed)
    {
        await AssertControllerPermission(typeof(FacilityController), actionName, permission, expectedAllowed);
    }

    [Theory]
    [InlineData(nameof(FinanceController.Dashboard), PermissionCodes.FinanceManage, true)]
    [InlineData(nameof(FinanceController.Dashboard), PermissionCodes.FinanceSummaryView, true)]
    [InlineData(nameof(FinanceController.Dashboard), PermissionCodes.OperationsView, true)]
    [InlineData(nameof(FinanceController.Dashboard), PermissionCodes.AnalyticsView, true)]
    [InlineData(nameof(FinanceController.Dashboard), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FinanceController.Dashboard), PermissionCodes.ParentChildrenView, false)]
    [InlineData(nameof(FinanceController.Dashboard), PermissionCodes.StudentProfileView, false)]
    [InlineData(nameof(FinanceController.Reports), PermissionCodes.FinanceManage, true)]
    [InlineData(nameof(FinanceController.Reports), PermissionCodes.FinanceSummaryView, true)]
    [InlineData(nameof(FinanceController.Reports), PermissionCodes.OperationsView, true)]
    [InlineData(nameof(FinanceController.Reports), PermissionCodes.AnalyticsView, true)]
    [InlineData(nameof(FinanceController.Reports), PermissionCodes.ParentChildrenView, false)]
    [InlineData(nameof(FinanceController.Export), PermissionCodes.FinanceManage, true)]
    [InlineData(nameof(FinanceController.Export), PermissionCodes.FinanceSummaryView, true)]
    [InlineData(nameof(FinanceController.Export), PermissionCodes.OperationsView, false)]
    [InlineData(nameof(FinanceController.Export), PermissionCodes.AnalyticsView, false)]
    [InlineData(nameof(FinanceController.Export), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FinanceController.Export), PermissionCodes.ParentChildrenView, false)]
    [InlineData(nameof(FinanceController.Export), PermissionCodes.StudentProfileView, false)]
    [InlineData(nameof(FinanceController.Export), PermissionCodes.RoomsManage, false)]
    [InlineData(nameof(FinanceController.Charges), PermissionCodes.ParentChildrenView, true)]
    [InlineData(nameof(FinanceController.Charges), PermissionCodes.StudentProfileView, true)]
    [InlineData(nameof(FinanceController.Charges), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FinanceController.Debts), PermissionCodes.DebtsTrack, true)]
    [InlineData(nameof(FinanceController.Debts), PermissionCodes.ParentChildrenView, true)]
    [InlineData(nameof(FinanceController.Debts), PermissionCodes.StudentProfileView, true)]
    [InlineData(nameof(FinanceController.Debts), PermissionCodes.WorkflowSubmit, false)]
    [InlineData(nameof(FinanceController.Payments), PermissionCodes.PaymentsRecord, true)]
    [InlineData(nameof(FinanceController.Payments), PermissionCodes.ParentChildrenView, true)]
    [InlineData(nameof(FinanceController.Payments), PermissionCodes.StudentProfileView, true)]
    [InlineData(nameof(FinanceController.Payments), PermissionCodes.RoomsManage, false)]
    [InlineData(nameof(FinanceController.History), PermissionCodes.PaymentsRecord, true)]
    [InlineData(nameof(FinanceController.History), PermissionCodes.ParentChildrenView, true)]
    [InlineData(nameof(FinanceController.History), PermissionCodes.StudentProfileView, true)]
    [InlineData(nameof(FinanceController.Receipt), PermissionCodes.PaymentsRecord, true)]
    [InlineData(nameof(FinanceController.Receipt), PermissionCodes.ParentChildrenView, true)]
    [InlineData(nameof(FinanceController.Receipt), PermissionCodes.StudentProfileView, true)]
    [InlineData(nameof(FinanceController.ReceiptFile), PermissionCodes.PaymentsRecord, true)]
    [InlineData(nameof(FinanceController.ReceiptFile), PermissionCodes.ParentChildrenView, true)]
    [InlineData(nameof(FinanceController.ReceiptFile), PermissionCodes.StudentProfileView, true)]
    [InlineData(nameof(FinanceController.RecordPayment), PermissionCodes.ParentChildrenView, false)]
    [InlineData(nameof(FinanceController.RecordPayment), PermissionCodes.StudentProfileView, false)]
    [InlineData(nameof(FinanceController.CreateReceipt), PermissionCodes.ParentChildrenView, false)]
    [InlineData(nameof(FinanceController.CreateReceipt), PermissionCodes.StudentProfileView, false)]
    [InlineData(nameof(FinanceController.Verify), PermissionCodes.ParentChildrenView, false)]
    [InlineData(nameof(FinanceController.Apply), PermissionCodes.ParentChildrenView, false)]
    [InlineData(nameof(FinanceController.Reminder), PermissionCodes.StudentProfileView, false)]
    [InlineData(nameof(FinanceController.SendNotice), PermissionCodes.ParentChildrenView, false)]
    [InlineData(nameof(FinanceController.CreateCategory), PermissionCodes.OperationsView, false)]
    public async Task FinanceController_PermissionMatrix_MatchesCrossModulePolicy(string actionName, string permission, bool expectedAllowed)
    {
        await AssertControllerPermission(typeof(FinanceController), actionName, permission, expectedAllowed);
    }

    [Fact]
    public void FinanceController_ChargesAction_ExposesBothFeeAssignmentsAndChargesRoutes()
    {
        var method = typeof(FinanceController).GetMethod(nameof(FinanceController.Charges))!;
        var templates = method.GetCustomAttributes<HttpGetAttribute>().Select(a => a.Template).ToArray();
        Assert.Contains("fee-assignments", templates);
        Assert.Contains("charges", templates);
    }

    [Fact]
    public async Task PermissionAuthorizationHandler_FallsBackToDatabaseMembershipsWhenClaimsAbsent()
    {
        var dbName = "tv4-db-perm-" + Guid.NewGuid();
        var services = new ServiceCollection();
        services.AddDbContext<SomsDbContext>(o => o.UseInMemoryDatabase(dbName));
        using var sp = services.BuildServiceProvider();

        var activeUser = Guid.NewGuid();
        var inactiveUser = Guid.NewGuid();
        using (var scope = sp.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<SomsDbContext>();
            db.RolePermissions.Add(new RolePermission { RoleCode = "academic_affairs", PermissionCode = PermissionCodes.ClassesManage });
            db.SchoolMemberships.Add(new SchoolMembership { Id = Guid.NewGuid(), SchoolId = Guid.NewGuid(), UserId = activeUser, RoleCode = "academic_affairs", Status = "active" });
            db.SchoolMemberships.Add(new SchoolMembership { Id = Guid.NewGuid(), SchoolId = Guid.NewGuid(), UserId = inactiveUser, RoleCode = "academic_affairs", Status = "inactive" });
            await db.SaveChangesAsync();
        }

        var handler = new PermissionAuthorizationHandler(sp.GetRequiredService<IServiceScopeFactory>());
        var req = new PermissionRequirement(PermissionCodes.RoomsManage, PermissionCodes.ClassesManage);

        var activeCtx = new AuthorizationHandlerContext(new[] { req }, new ClaimsPrincipal(new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, activeUser.ToString()) }, "Bearer")), null);
        await handler.HandleAsync(activeCtx);
        Assert.True(activeCtx.HasSucceeded);

        var inactiveCtx = new AuthorizationHandlerContext(new[] { req }, new ClaimsPrincipal(new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, inactiveUser.ToString()) }, "Bearer")), null);
        await handler.HandleAsync(inactiveCtx);
        Assert.False(inactiveCtx.HasSucceeded);
    }

    [Fact]
    public async Task Tv4Controller_MapsDomainExceptionsToExpectedHttpStatuses()
    {
        var controller = new StubTv4Controller();
        Assert.Equal(201, Assert.IsType<ObjectResult>(await controller.Run(() => Task.FromResult<object>(new { ok = true }), created: true)).StatusCode);
        Assert.Equal(403, Assert.IsType<ObjectResult>(await controller.Run(() => Task.FromException<object>(new Tv4ForbiddenException("denied")))).StatusCode);
        Assert.Equal(400, Assert.IsType<BadRequestObjectResult>(await controller.Run(() => Task.FromException<object>(new ArgumentException("bad")))).StatusCode);
        Assert.Equal(404, Assert.IsType<NotFoundObjectResult>(await controller.Run(() => Task.FromException<object>(new KeyNotFoundException("missing")))).StatusCode);
        Assert.Equal(409, Assert.IsType<ConflictObjectResult>(await controller.Run(() => Task.FromException<object>(new InvalidOperationException("conflict")))).StatusCode);

        var file = Assert.IsType<FileContentResult>(await controller.RunDownload(() => Task.FromResult(new Tv4File(new byte[] { 1, 2 }, "application/pdf", "r.pdf"))));
        Assert.Equal("r.pdf", file.FileDownloadName);
        Assert.Equal(403, Assert.IsType<ObjectResult>(await controller.RunDownload(() => Task.FromException<Tv4File>(new Tv4ForbiddenException("denied")))).StatusCode);
    }

    [Fact]
    public void HttpTv4Identity_RejectsUnauthenticatedOrMissingClaims()
    {
        var accessor = new HttpContextAccessor();
        var identity = new HttpTv4Identity(accessor);
        Assert.Throws<Tv4ForbiddenException>(() => _ = identity.Current);

        accessor.HttpContext = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()) }, "Bearer"))
        };
        Assert.Throws<Tv4ForbiddenException>(() => _ = identity.Current);

        var actor = Guid.NewGuid();
        var school = Guid.NewGuid();
        accessor.HttpContext.User = new ClaimsPrincipal(new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.NameIdentifier, actor.ToString()),
            new Claim("school_id", school.ToString())
        }, "Bearer"));
        Assert.Equal(new Tv4Identity(actor, school), identity.Current);
    }

    [Fact]
    public void Tv4SessionHelpers_ValidateBoundaryValues()
    {
        Assert.Equal(9999999999999999m, Tv4Session.Money(9999999999999999m));
        Assert.Throws<ArgumentException>(() => Tv4Session.Money(10000000000000000m));
        Assert.Throws<ArgumentException>(() => new RequirePermissionAttribute(" , "));

        var attr = new RequirePermissionAttribute($"{PermissionCodes.RoomsManage}, {PermissionCodes.ClassesManage}", PermissionCodes.RoomsManage);
        Assert.Equal(new[] { PermissionCodes.RoomsManage, PermissionCodes.ClassesManage }, attr.Permissions);
    }

    private static async Task AssertControllerPermission(Type controllerType, string actionName, string permission, bool expectedAllowed)
    {
        var method = controllerType.GetMethod(actionName);
        Assert.NotNull(method);
        var attr = Assert.Single(method!.GetCustomAttributes<RequirePermissionAttribute>());
        var provider = new PermissionPolicyProvider(Options.Create(new AuthorizationOptions()));
        var policy = await provider.GetPolicyAsync(attr.Policy!);
        Assert.NotNull(policy);

        var requirement = Assert.Single(policy!.Requirements.OfType<PermissionRequirement>());

        var services = new ServiceCollection();
        services.AddDbContext<SomsDbContext>(o => o.UseInMemoryDatabase("tv4-matrix-" + Guid.NewGuid()));
        using var sp = services.BuildServiceProvider();
        var handler = new PermissionAuthorizationHandler(sp.GetRequiredService<IServiceScopeFactory>());

        var principal = new ClaimsPrincipal(new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()),
            new Claim("permissions", permission)
        }, "Bearer"));
        var ctx = new AuthorizationHandlerContext(new[] { requirement }, principal, null);
        await handler.HandleAsync(ctx);
        Assert.Equal(expectedAllowed, ctx.HasSucceeded);
    }

    private sealed class StubTv4Controller : Tv4Controller
    {
        public Task<IActionResult> Run(Func<Task<object>> action, bool created = false) => Execute(action, created);
        public Task<IActionResult> RunDownload(Func<Task<Tv4File>> action) => Download(action);
    }

    private sealed class StubTv4Identity : ITv4Identity
    {
        public Tv4Identity Current => new(Guid.NewGuid(), Guid.NewGuid());
    }
}
