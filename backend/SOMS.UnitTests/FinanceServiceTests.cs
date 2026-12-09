using System.IO.Compression;
using System.Text.Json;
using SOMS.Api.Controllers;
using SOMS.Application.Common.Models;
using SOMS.Application.Common.Security;
using SOMS.Application.Modules.Finance.DTOs;
using SOMS.Infrastructure.Services;
using Xunit;

namespace SOMS.UnitTests;

[CollectionDefinition("TV4 PostgreSQL", DisableParallelization = true)]
public sealed class Tv4PostgresCollection : ICollectionFixture<Tv4PostgresFixture> { }

[Collection("TV4 PostgreSQL")]
public sealed class FinanceServiceTests
{
    private readonly Tv4PostgresFixture _db;
    private static readonly CancellationToken Ct = CancellationToken.None;
    public FinanceServiceTests(Tv4PostgresFixture db) => _db = db;
    internal static Tv4Row Row(object value) => Assert.IsType<Tv4Row>(value);
    internal static List<Tv4Row> Rows(object value) => Assert.IsType<List<Tv4Row>>(value);
    internal static JsonElement Json(object value)
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        options.Converters.Add(new Tv4RowJsonConverter());
        return JsonSerializer.SerializeToElement(value, options);
    }
    internal static async Task<(Guid Campaign, Guid Charge)> SetupCharge(Tv4PostgresFixture db, decimal amount = 100)
    {
        var service = db.Finance();
        var category = Row(await service.Categories(null, new("F" + Guid.NewGuid().ToString("N"), "Học phí", true), Ct));
        var campaign = Row(await service.Campaigns(null, new("Học kỳ thử nghiệm", db.Year, db.Semester, DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)), "draft"), Ct));
        await service.Rules(campaign.Get<Guid>("id"), new() { new(category.Get<Guid>("id"), db.Grade, null, amount, null) }, Ct);
        await service.Apply(campaign.Get<Guid>("id"), new(new()), Ct);
        var charge = Assert.Single(Rows(await service.Charges(new(CampaignId: campaign.Get<Guid>("id")), false, Ct)));
        return (campaign.Get<Guid>("id"), charge.Get<Guid>("id"));
    }
    [PostgresFact]
    public async Task Rules_ClassOverridesGrade_AndRepeatedAssignmentDoesNotDuplicate()
    {
        var service = _db.Finance();
        var category = Row(await service.Categories(null, new("F" + Guid.NewGuid().ToString("N"), "Bảo hiểm", true), Ct));
        var campaign = Row(await service.Campaigns(null, new("Ưu tiên lớp", _db.Year, _db.Semester, null, "draft"), Ct));
        var id = campaign.Get<Guid>("id");
        await service.Rules(id, new() { new(category.Get<Guid>("id"), _db.Grade, null, 100, null), new(category.Get<Guid>("id"), null, _db.Class, 80, null) }, Ct);
        await service.Apply(id, new(new()), Ct);
        await service.Apply(id, new(new()), Ct);
        var charge = Assert.Single(Rows(await service.Charges(new(CampaignId: id), false, Ct)));
        Assert.Equal(80m, charge.Get<decimal>("amount_due"));
        Assert.Equal("Nguyễn Ánh", charge.Text("student_name"));
        Assert.Equal("Lớp 10A1", charge.Text("class_name"));
        Assert.Equal(_db.Class, Assert.Single(await _db.Rows("SELECT class_id FROM tv4.charge_details WHERE charge_id=@id", ("id", charge.Get<Guid>("id")))).Get<Guid>("class_id"));
        Assert.Empty(Rows(await _db.Finance(_db.OtherActor, _db.OtherSchool).Charges(new(CampaignId: id), false, Ct)));
    }
    [PostgresFact]
    public async Task PendingPayment_OnlyVerificationAllocates_ReceiptRetryReturnsSameReceipt()
    {
        var (_, charge) = await SetupCharge(_db);
        var service = _db.Finance();
        var payment = Row(await service.RecordPayment(new(_db.Student, 40, "cash", null, new() { new(charge, 40) }), Ct));
        Assert.Equal("pending", payment.Text("status"));
        var before = Rows(await service.Charges(new(StudentId: _db.Student), false, Ct)).Single(r => r.Get<Guid>("id") == charge);
        Assert.Equal(100m, before.Get<decimal>("balance"));
        await Assert.ThrowsAsync<InvalidOperationException>(() => service.Receipt(payment.Get<Guid>("id"), true, Ct));
        await service.Verify(payment.Get<Guid>("id"), new("verified", null), Ct);
        await service.Verify(payment.Get<Guid>("id"), new("verified", null), Ct);
        var after = Rows(await service.Charges(new(StudentId: _db.Student), false, Ct)).Single(r => r.Get<Guid>("id") == charge);
        Assert.Equal(40m, after.Get<decimal>("amount_paid"));
        Assert.Equal(60m, after.Get<decimal>("balance"));
        var receipt = Row(await service.Receipt(payment.Get<Guid>("id"), true, Ct));
        var retry = Row(await service.Receipt(payment.Get<Guid>("id"), true, Ct));
        Assert.Equal(receipt.Get<Guid>("id"), retry.Get<Guid>("id"));
        var pdf = await service.ReceiptFile(receipt.Get<Guid>("id"), Ct);
        Assert.Equal("application/pdf", pdf.ContentType);
        Assert.Equal("%PDF", System.Text.Encoding.ASCII.GetString(pdf.Content, 0, 4));
        var history = Json(await service.Payments(_db.Student, null, Ct));
        Assert.Equal(JsonValueKind.Array, history.EnumerateArray().Single(r => r.GetProperty("id").GetGuid() == payment.Get<Guid>("id")).GetProperty("allocations").ValueKind);
    }
    [PostgresFact]
    public async Task OverpaymentAndCrossSchoolAllocation_AreRejectedWithoutPartialWrites()
    {
        var (_, charge) = await SetupCharge(_db);
        var service = _db.Finance();
        await Assert.ThrowsAsync<InvalidOperationException>(() => service.RecordPayment(new(_db.Student, 101, "cash", null, new() { new(charge, 101) }), Ct));
        await Assert.ThrowsAsync<KeyNotFoundException>(() => service.RecordPayment(new(_db.OtherStudent, 10, "cash", null, new() { new(charge, 10) }), Ct));
        await Assert.ThrowsAsync<KeyNotFoundException>(() => _db.Finance(_db.OtherActor, _db.OtherSchool).RecordPayment(new(_db.OtherStudent, 10, "cash", null, new() { new(charge, 10) }), Ct));
        Assert.Empty(await _db.Rows("SELECT * FROM tv4.payment_intents WHERE charge_id=@charge", ("charge", charge)));
    }
    [PostgresFact]
    public async Task Refund_RequiresIndependentApproval_ExecutesOnce_ChangesDebtAndNetCollection()
    {
        var (_, charge) = await SetupCharge(_db);
        var service = _db.Finance();
        var payment = Row(await service.RecordPayment(new(_db.Student, 100, "cash", null, new() { new(charge, 100) }), Ct));
        await service.Verify(payment.Get<Guid>("id"), new("verified", null), Ct);
        var adjustments = Rows(await service.Adjustments(new(payment.Get<Guid>("id"), "refund", 30, "Hoàn thu theo phê duyệt"), Ct));
        var adjustment = adjustments.Single(r => r.Get<Guid>("payment_id") == payment.Get<Guid>("id"));
        await Assert.ThrowsAsync<Tv4ForbiddenException>(() => service.DecideAdjustment(adjustment.Get<Guid>("id"), new("approved", null), Ct));
        await Assert.ThrowsAsync<InvalidOperationException>(() => service.ExecuteAdjustment(adjustment.Get<Guid>("id"), Ct));
        await _db.Finance(_db.Approver).DecideAdjustment(adjustment.Get<Guid>("id"), new("approved", "Đồng ý"), Ct);
        var beforeRefund = Row(await service.Dashboard(Ct));
        await service.ExecuteAdjustment(adjustment.Get<Guid>("id"), Ct);
        await service.ExecuteAdjustment(adjustment.Get<Guid>("id"), Ct);
        var row = Rows(await service.Charges(new(StudentId: _db.Student), false, Ct)).Single(r => r.Get<Guid>("id") == charge);
        Assert.Equal(70m, row.Get<decimal>("amount_paid"));
        Assert.Equal(30m, row.Get<decimal>("balance"));
        var dashboard = Row(await service.Dashboard(Ct));
        Assert.Equal(30m, dashboard.Get<decimal>("outstanding_debt") - beforeRefund.Get<decimal>("outstanding_debt"));
        Assert.Equal(30m, beforeRefund.Get<decimal>("total_collected") - dashboard.Get<decimal>("total_collected"));
        Assert.Single(await _db.Rows("SELECT id FROM public.payment_adjustments WHERE payment_id=@id", ("id", payment.Get<Guid>("id"))));
        await Assert.ThrowsAsync<InvalidOperationException>(() => service.Adjustments(new(payment.Get<Guid>("id"), "refund", 71, "Too much"), Ct));
    }
    [PostgresFact]
    public async Task FullyRefundedPayment_CannotIssueFirstReceipt_ButKeepsPreviousSnapshot()
    {
        var (_, charge) = await SetupCharge(_db);
        var service = _db.Finance();
        var payment = Row(await service.RecordPayment(new(_db.Student, 100, "cash", null, new() { new(charge, 100) }), Ct));
        var paymentId = payment.Get<Guid>("id");
        await service.Verify(paymentId, new("verified", null), Ct);
        var receipt = Row(await service.Receipt(paymentId, true, Ct));
        var request = Rows(await service.Adjustments(new(paymentId, "refund", 100, "Đã hoàn toàn bộ"), Ct))
            .Single(r => r.Get<Guid>("payment_id") == paymentId);
        await _db.Finance(_db.Approver).DecideAdjustment(request.Get<Guid>("id"), new("approved", null), Ct);
        await service.ExecuteAdjustment(request.Get<Guid>("id"), Ct);
        Assert.Equal("refunded", Assert.Single(await _db.Rows("SELECT status FROM public.payments WHERE id=@id", ("id", paymentId))).Text("status"));
        Assert.Equal(receipt.Get<Guid>("id"), Row(await service.Receipt(paymentId, true, Ct)).Get<Guid>("id"));
        var other = Row(await service.RecordPayment(new(_db.Student, 5, "cash", null, new() { new(charge, 5) }), Ct));
        await service.Verify(other.Get<Guid>("id"), new("verified", null), Ct);
        var noReceipt = Rows(await service.Adjustments(new(other.Get<Guid>("id"), "refund", 5, "Trả ngay"), Ct))
            .Single(r => r.Get<Guid>("payment_id") == other.Get<Guid>("id"));
        await _db.Finance(_db.Approver).DecideAdjustment(noReceipt.Get<Guid>("id"), new("approved", null), Ct);
        await service.ExecuteAdjustment(noReceipt.Get<Guid>("id"), Ct);
        await Assert.ThrowsAsync<InvalidOperationException>(() => service.Receipt(other.Get<Guid>("id"), true, Ct));
    }

    [PostgresFact]
    public async Task ApprovedExemption_WithinUnpaidBounds_AndReplayCannotDiscountTwice()
    {
        var (_, charge) = await SetupCharge(_db);
        var service = _db.Finance();
        var exemption = Assert.Single(Rows(await service.Exemptions(charge, new(25, "Chính sách miễn giảm"), Ct)));
        await Assert.ThrowsAsync<Tv4ForbiddenException>(() => service.DecideExemption(exemption.Get<Guid>("id"), new("approved", null), Ct));
        await _db.Finance(_db.Approver).DecideExemption(exemption.Get<Guid>("id"), new("approved", null), Ct);
        await Assert.ThrowsAsync<InvalidOperationException>(() => _db.Finance(_db.Approver).DecideExemption(exemption.Get<Guid>("id"), new("approved", null), Ct));
        var row = Rows(await service.Charges(new(StudentId: _db.Student), false, Ct)).Single(r => r.Get<Guid>("id") == charge);
        Assert.Equal(75m, row.Get<decimal>("balance"));
        await Assert.ThrowsAsync<InvalidOperationException>(() => service.Exemptions(charge, new(76, "Too much"), Ct));
    }
    [PostgresFact]
    public async Task NoticesAndReminders_PersistOnlyVerifiedGuardians_AndRetryDeduplicates()
    {
        var (campaign, charge) = await SetupCharge(_db);
        var service = _db.Finance();
        var notice = Assert.Single(Rows(await service.Notices(campaign, new("Thông báo thu", "Nội dung thật"), Ct)));
        var first = Json(await service.SendNotice(notice.Get<Guid>("id"), Ct));
        var retry = Json(await service.SendNotice(notice.Get<Guid>("id"), Ct));
        Assert.Equal(1, first.GetProperty("recipientCount").GetInt32());
        Assert.Equal(first.GetProperty("notificationIds").ToString(), retry.GetProperty("notificationIds").ToString());
        var key = Guid.NewGuid();
        await service.Reminder(charge, new("in_app", null, key), Ct);
        await service.Reminder(charge, new("in_app", null, key), Ct);
        Assert.Single(await _db.Rows("SELECT id FROM tv4.deliveries WHERE request_key=@key", ("key", key)));
        await _db.Sql("UPDATE public.student_guardians SET can_view_finance=false WHERE student_id=@id", ("id", _db.Student));
        try
        {
            var emptyKey = Guid.NewGuid();
            var empty = Json(await service.Reminder(charge, new("in_app", null, emptyKey), Ct));
            Assert.Equal(0, empty.GetProperty("recipientCount").GetInt32());
            await _db.Sql("UPDATE public.student_guardians SET can_view_finance=true WHERE student_id=@id", ("id", _db.Student));
            var replay = Json(await service.Reminder(charge, new("in_app", null, emptyKey), Ct));
            Assert.Equal(0, replay.GetProperty("recipientCount").GetInt32());
        }
        finally { await _db.Sql("UPDATE public.student_guardians SET can_view_finance=true WHERE student_id=@id", ("id", _db.Student)); }
    }
    [PostgresFact]
    public async Task BankImport_IsSourceScoped_AndReconciliationAllocatesOnce()
    {
        var (_, charge) = await SetupCharge(_db);
        var service = _db.Finance();
        var payment = Row(await service.RecordPayment(new(_db.Student, 20, "bank_transfer", null, new() { new(charge, 20) }), Ct));
        var source = Guid.NewGuid().ToString("N");
        var item = new BankTransactionInput("same-id", payment.Get<string>("external_reference"), 20, DateTimeOffset.UtcNow, null);
        await service.Import(new(source, new() { item }), Ct);
        Assert.Equal(1, Json(await service.Import(new(source, new() { item }), Ct)).GetProperty("duplicateCount").GetInt32());
        await service.Import(new(source + "B", new() { item }), Ct);
        var bank = Rows(await service.BankTransactions("unmatched", Ct)).Single(r => r.Text("source") == source.ToUpperInvariant());
        await service.Reconcile(new(new() { new(bank.Get<Guid>("id"), payment.Get<Guid>("id")) }), Ct);
        await service.Reconcile(new(new() { new(bank.Get<Guid>("id"), payment.Get<Guid>("id")) }), Ct);
        Assert.Equal(20m, Assert.Single(await _db.Rows("SELECT amount FROM public.payment_allocations WHERE payment_id=@id", ("id", payment.Get<Guid>("id")))).Get<decimal>("amount"));
    }
    [PostgresFact]
    public async Task CollectionPeriod_ApiAndExportsShareRowsAndTotals_DebtRejectsHistoricalFilters()
    {
        var (campaign, charge) = await SetupCharge(_db);
        var service = _db.Finance();
        foreach (var pair in new[] { (Amount: 30m, Date: new DateTimeOffset(2026, 1, 10, 12, 0, 0, TimeSpan.Zero)), (Amount: 20m, Date: new DateTimeOffset(2026, 2, 10, 12, 0, 0, TimeSpan.Zero)) })
        {
            var payment = Row(await service.RecordPayment(new(_db.Student, pair.Amount, "cash", pair.Date, new() { new(charge, pair.Amount) }), Ct));
            await service.Verify(payment.Get<Guid>("id"), new("verified", null), Ct);
        }
        var query = new ChargeQuery(CampaignId: campaign, FromDate: new(2026, 2, 1), ToDate: new(2026, 2, 28));
        var report = Json(await service.Reports(query, Ct));
        Assert.Equal(20m, report.GetProperty("totalPaid").GetDecimal());
        var xlsx = await service.Export(new("collection", "xlsx", query), Ct);
        using var zip = new ZipArchive(new MemoryStream(xlsx.Content));
        using var reader = new StreamReader(zip.GetEntry("xl/worksheets/sheet1.xml")!.Open());
        var xml = await reader.ReadToEndAsync();
        Assert.Contains("Nguyễn Ánh", xml);
        var sheet = System.Xml.Linq.XDocument.Parse(xml);
        var values = sheet.Descendants(System.Xml.Linq.XName.Get("v", "http://schemas.openxmlformats.org/spreadsheetml/2006/main")).Select(v => decimal.Parse(v.Value, System.Globalization.CultureInfo.InvariantCulture));
        Assert.Contains(20m, values);
        var pdf = await service.Export(new("collection", "pdf", query), Ct);
        using var parsedPdf = PdfSharp.Pdf.IO.PdfReader.Open(new MemoryStream(pdf.Content), PdfSharp.Pdf.IO.PdfDocumentOpenMode.Import);
        Assert.Equal("Báo cáo khoản thu", parsedPdf.Info.Title);
        Assert.NotEmpty(parsedPdf.Pages);
        var artifacts = Environment.GetEnvironmentVariable("SOMS_TV4_ARTIFACT_DIR");
        if (!string.IsNullOrWhiteSpace(artifacts))
        {
            Directory.CreateDirectory(artifacts);
            await File.WriteAllBytesAsync(Path.Combine(artifacts, "finance-period.xlsx"), xlsx.Content);
            await File.WriteAllBytesAsync(Path.Combine(artifacts, "finance-period.pdf"), pdf.Content);
        }
        await Assert.ThrowsAsync<ArgumentException>(() => service.Reports(query with { ReportType = "debt" }, Ct));
    }

    private async Task<Guid> CreateMember(string role, string fullName, params string[] permissions)
    {
        var userId = Guid.NewGuid();
        await _db.Sql(
            "INSERT INTO auth.users(id,email,encrypted_password) VALUES(@id,@email,@hash); INSERT INTO public.profiles(id,full_name) VALUES(@id,@name); INSERT INTO public.roles(code,name_vi) VALUES(@role,@role) ON CONFLICT DO NOTHING; INSERT INTO public.school_memberships(school_id,user_id,role_code) VALUES(@school,@id,@role)",
            ("id", userId),
            ("email", Tv4PostgresFixture.Email(userId)),
            ("hash", BCrypt.Net.BCrypt.HashPassword(_db.TestPassword, 4)),
            ("name", fullName),
            ("role", role),
            ("school", _db.School));
        foreach (var permission in permissions)
        {
            await _db.Sql(
                "INSERT INTO public.permissions(code,description) VALUES(@code,@code) ON CONFLICT DO NOTHING; INSERT INTO public.role_permissions(role_code,permission_code) VALUES(@role,@code) ON CONFLICT DO NOTHING",
                ("code", permission),
                ("role", role));
        }
        return userId;
    }

    private async Task<(Guid YearId, Guid ClassId)> CreateIsolatedYearAndClass()
    {
        var yearId = Guid.NewGuid();
        var classId = Guid.NewGuid();
        var suffix = yearId.ToString("N")[..8];
        await _db.Sql(
            "INSERT INTO public.academic_years(id,school_id,name,start_date,end_date) VALUES(@y,@school,@yname,'2027-09-01','2028-06-01'); INSERT INTO public.classes(id,school_id,academic_year_id,grade_level_id,code,name) VALUES(@c,@school,@y,@grade,@code,@cname)",
            ("y", yearId),
            ("school", _db.School),
            ("yname", "Y-" + suffix),
            ("c", classId),
            ("grade", _db.Grade),
            ("code", "C-" + suffix),
            ("cname", "Lớp cô lập " + suffix));
        return (yearId, classId);
    }

    [PostgresFact]
    public async Task ParentAndStudent_ScopeChargesDebtsPaymentsAndReceipts_AndDenyUnownedOrUnverified()
    {
        var (testYear, testClass) = await CreateIsolatedYearAndClass();
        var student1User = await CreateMember("student", "Học sinh 1", PermissionCodes.StudentProfileView);
        var student2User = await CreateMember("student", "Học sinh 2", PermissionCodes.StudentProfileView);
        var verifiedParent = await CreateMember("parent", "Phụ huynh 1", PermissionCodes.ParentChildrenView);
        var unverifiedParent = await CreateMember("parent", "Phụ huynh chưa xác minh", PermissionCodes.ParentChildrenView);
        var financeDisabledParent = await CreateMember("parent", "Phụ huynh tắt tài chính", PermissionCodes.ParentChildrenView);
        var otherParent = await CreateMember("parent", "Phụ huynh khác", PermissionCodes.ParentChildrenView);

        var student1 = Guid.NewGuid();
        var student2 = Guid.NewGuid();
        await _db.Sql(
            "INSERT INTO public.students(id,school_id,user_id,student_code,full_name) VALUES(@s1,@school,@u1,@c1,'HS Một'),(@s2,@school,@u2,@c2,'HS Hai'); INSERT INTO public.class_enrollments(class_id,student_id) VALUES(@cls,@s1),(@cls,@s2)",
            ("s1", student1), ("u1", student1User), ("c1", "S1-" + student1.ToString("N")[..6]),
            ("s2", student2), ("u2", student2User), ("c2", "S2-" + student2.ToString("N")[..6]),
            ("school", _db.School), ("cls", testClass));

        foreach (var link in new[]
        {
            (student1, verifiedParent, true, (DateTimeOffset?)DateTimeOffset.UtcNow),
            (student1, unverifiedParent, true, (DateTimeOffset?)null),
            (student1, financeDisabledParent, false, (DateTimeOffset?)DateTimeOffset.UtcNow),
            (student2, otherParent, true, (DateTimeOffset?)DateTimeOffset.UtcNow)
        })
        {
            var gId = Guid.NewGuid();
            await _db.Sql(
                "INSERT INTO public.guardians(id,school_id,user_id,full_name) VALUES(@g,@school,@u,'PH'); INSERT INTO public.student_guardians(student_id,guardian_id,relationship,can_view_finance,verified_at) VALUES(@st,@g,'guardian',@fin,@ver)",
                ("g", gId), ("school", _db.School), ("u", link.Item2), ("st", link.Item1), ("fin", link.Item3), ("ver", link.Item4));
        }

        var finance = _db.Finance();
        var category = Row(await finance.Categories(null, new("F" + Guid.NewGuid().ToString("N"), "Phí phân quyền", true), Ct));
        var campaign = Row(await finance.Campaigns(null, new("Chiến dịch phân quyền", testYear, null, null, "draft"), Ct));
        var campaignId = campaign.Get<Guid>("id");
        await finance.Rules(campaignId, new() { new(category.Get<Guid>("id"), _db.Grade, null, 200, null) }, Ct);
        await finance.Apply(campaignId, new(new() { student1, student2 }), Ct);

        var charges = Rows(await finance.Charges(new(CampaignId: campaignId), false, Ct));
        var c1 = charges.Single(r => r.Get<Guid>("student_id") == student1).Get<Guid>("id");
        var c2 = charges.Single(r => r.Get<Guid>("student_id") == student2).Get<Guid>("id");

        var p1 = Row(await finance.RecordPayment(new(student1, 50, "cash", null, new() { new(c1, 50) }), Ct));
        var p2 = Row(await finance.RecordPayment(new(student2, 75, "cash", null, new() { new(c2, 75) }), Ct));
        await finance.Verify(p1.Get<Guid>("id"), new("verified", null), Ct);
        await finance.Verify(p2.Get<Guid>("id"), new("verified", null), Ct);
        var r1 = Row(await finance.Receipt(p1.Get<Guid>("id"), true, Ct)).Get<Guid>("id");
        var r2 = Row(await finance.Receipt(p2.Get<Guid>("id"), true, Ct)).Get<Guid>("id");

        foreach (var viewer in new[] { student1User, verifiedParent })
        {
            var scoped = _db.Finance(viewer);
            var ownCharges = Rows(await scoped.Charges(new(CampaignId: campaignId), false, Ct));
            Assert.All(ownCharges, row => Assert.Equal(student1, row.Get<Guid>("student_id")));
            Assert.Single(ownCharges);

            var ownDebts = Rows(await scoped.Charges(new(CampaignId: campaignId), true, Ct));
            Assert.Single(ownDebts);
            Assert.Equal(150m, ownDebts[0].Get<decimal>("balance"));

            Assert.Empty(Rows(await scoped.Charges(new(CampaignId: campaignId, StudentId: student2), false, Ct)));
            var ownPayments = Rows(await scoped.Payments(null, null, Ct));
            Assert.Single(ownPayments);
            Assert.Equal(p1.Get<Guid>("id"), ownPayments[0].Get<Guid>("id"));
            Assert.Empty(Rows(await scoped.Payments(student2, null, Ct)));

            Assert.Equal(r1, Row(await scoped.Receipt(r1, false, Ct)).Get<Guid>("id"));
            Assert.Equal("application/pdf", (await scoped.ReceiptFile(r1, Ct)).ContentType);
            await Assert.ThrowsAsync<Tv4ForbiddenException>(() => scoped.Receipt(r2, false, Ct));
            await Assert.ThrowsAsync<Tv4ForbiddenException>(() => scoped.ReceiptFile(r2, Ct));
        }

        foreach (var blocked in new[] { unverifiedParent, financeDisabledParent })
        {
            var scoped = _db.Finance(blocked);
            Assert.Empty(Rows(await scoped.Charges(new(CampaignId: campaignId), false, Ct)));
            Assert.Empty(Rows(await scoped.Payments(null, null, Ct)));
            await Assert.ThrowsAsync<Tv4ForbiddenException>(() => scoped.Receipt(r1, false, Ct));
            await Assert.ThrowsAsync<Tv4ForbiddenException>(() => scoped.ReceiptFile(r1, Ct));
        }
    }

    [PostgresFact]
    public async Task Notifications_EmittedOnPaymentVerifyExemptionAndAdjustment_AndSessionGuardsRespectStatusAndDates()
    {
        var (testYear, testClass) = await CreateIsolatedYearAndClass();
        var unverifiedParent = await CreateMember("parent", "PH chưa xác minh", PermissionCodes.ParentChildrenView);
        var verifiedParent = await CreateMember("parent", "PH đã xác minh", PermissionCodes.ParentChildrenView);
        var inactiveUser = await CreateMember("parent", "PH bị khóa", PermissionCodes.ParentChildrenView);
        await _db.Sql("UPDATE public.profiles SET status='suspended' WHERE id=@id", ("id", inactiveUser));

        var student = Guid.NewGuid();
        await _db.Sql(
            "INSERT INTO public.students(id,school_id,student_code,full_name) VALUES(@st,@school,@code,'HS Thông báo'); INSERT INTO public.class_enrollments(class_id,student_id) VALUES(@cls,@st)",
            ("st", student), ("school", _db.School), ("code", "N-" + student.ToString("N")[..6]), ("cls", testClass));

        foreach (var link in new[] { (verifiedParent, true, (DateTimeOffset?)DateTimeOffset.UtcNow), (unverifiedParent, true, (DateTimeOffset?)null) })
        {
            var gId = Guid.NewGuid();
            await _db.Sql(
                "INSERT INTO public.guardians(id,school_id,user_id,full_name) VALUES(@g,@school,@u,'PH'); INSERT INTO public.student_guardians(student_id,guardian_id,relationship,can_view_finance,verified_at) VALUES(@st,@g,'guardian',@fin,@ver)",
                ("g", gId), ("school", _db.School), ("u", link.Item1), ("st", student), ("fin", link.Item2), ("ver", link.Item3));
        }

        var finance = _db.Finance();
        var category = Row(await finance.Categories(null, new("F" + Guid.NewGuid().ToString("N"), "Phí thông báo", true), Ct));
        var campaign = Row(await finance.Campaigns(null, new("Đợt thông báo", testYear, null, null, "draft"), Ct));
        await finance.Rules(campaign.Get<Guid>("id"), new() { new(category.Get<Guid>("id"), _db.Grade, null, 300, null) }, Ct);
        await finance.Apply(campaign.Get<Guid>("id"), new(new() { student }), Ct);
        var chargeId = Rows(await finance.Charges(new(CampaignId: campaign.Get<Guid>("id"), StudentId: student), false, Ct)).Single().Get<Guid>("id");

        var payment1 = Row(await finance.RecordPayment(new(student, 100, "cash", null, new() { new(chargeId, 100) }), Ct));
        await finance.Verify(payment1.Get<Guid>("id"), new("verified", null), Ct);
        await finance.Verify(payment1.Get<Guid>("id"), new("verified", null), Ct);
        var payment2 = Row(await finance.RecordPayment(new(student, 50, "cash", null, new() { new(chargeId, 50) }), Ct));
        await finance.Verify(payment2.Get<Guid>("id"), new("rejected", "Sai biên lai"), Ct);

        var verifiedGuardianNotes = await _db.Rows("SELECT kind,payload FROM public.notifications WHERE user_id=@u AND kind='finance' ORDER BY created_at", ("u", verifiedParent));
        Assert.Equal(2, verifiedGuardianNotes.Count);
        Assert.Empty(await _db.Rows("SELECT id FROM public.notifications WHERE user_id=@u", ("u", unverifiedParent)));

        var beforeActorNotes = (await _db.Rows("SELECT id FROM public.notifications WHERE user_id=@u AND kind='finance'", ("u", _db.Actor))).Count;
        var exemption = Assert.Single(Rows(await finance.Exemptions(chargeId, new(25, "Hỗ trợ"), Ct)));
        await _db.Finance(_db.Approver).DecideExemption(exemption.Get<Guid>("id"), new("approved", "Duyệt"), Ct);

        var adjustment = Rows(await finance.Adjustments(new(payment1.Get<Guid>("id"), "refund", 20, "Hoàn một phần"), Ct))
            .Single(r => r.Get<Guid>("payment_id") == payment1.Get<Guid>("id"));
        await _db.Finance(_db.Approver).DecideAdjustment(adjustment.Get<Guid>("id"), new("approved", "Duyệt"), Ct);
        await finance.ExecuteAdjustment(adjustment.Get<Guid>("id"), Ct);
        await finance.ExecuteAdjustment(adjustment.Get<Guid>("id"), Ct);

        var afterActorNotes = (await _db.Rows("SELECT id FROM public.notifications WHERE user_id=@u AND kind='finance'", ("u", _db.Actor))).Count;
        Assert.Equal(3, afterActorNotes - beforeActorNotes);

        await _db.Store().Run(true, async s =>
        {
            await s.NotifyUser(Guid.Empty, "T", "M", "finance", new { });
            await s.NotifyUser(inactiveUser, "T", "M", "finance", new { });
            Assert.True(await s.HasAnyPermission(PermissionCodes.FinanceManage));
            Assert.False(await s.HasAnyPermission(PermissionCodes.RoomsManage));
            return true;
        }, Ct);
        Assert.Empty(await _db.Rows("SELECT id FROM public.notifications WHERE user_id=@u", ("u", inactiveUser)));
    }
}
