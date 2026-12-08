using System.IO.Compression;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using SOMS.Api.Authorization;
using SOMS.Api.Controllers;
using SOMS.Application.Common.Models;
using SOMS.Application.Common.Security;
using SOMS.Application.Modules.Finance.DTOs;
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

    private sealed class StubTv4Identity : ITv4Identity
    {
        public Tv4Identity Current => new(Guid.NewGuid(), Guid.NewGuid());
    }
}
