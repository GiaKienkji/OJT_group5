using System.Diagnostics;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using SOMS.Application.Common.Security;
using Xunit;
using static SOMS.UnitTests.FacilityServiceTests;
using static SOMS.UnitTests.FinanceServiceTests;

namespace SOMS.UnitTests;

[Collection("TV4 PostgreSQL")]
public sealed partial class Tv4HttpTests
{
    private readonly Tv4PostgresFixture _db;
    public Tv4HttpTests(Tv4PostgresFixture db) => _db = db;
    private async Task Login(HttpClient client, Guid actor)
    {
        var response = await client.PostAsJsonAsync("/api/auth/login", new { emailOrCode = Tv4PostgresFixture.Email(actor), password = _db.TestPassword });
        Assert.True(response.StatusCode == HttpStatusCode.OK, $"Test-only login failed: {(int)response.StatusCode} {await response.Content.ReadAsStringAsync()}");
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", json.GetProperty("accessToken").GetString());
    }
    [PostgresFact]
    public async Task RealJwt_UsesCurrentMembershipAndPermissions_AndReturnsTypedJson()
    {
        using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = _db.ConnectionString
            }));
        });
        using var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/finance/dashboard")).StatusCode);
        await Login(client, _db.Actor);
        var dashboard = await client.GetAsync("/api/finance/dashboard");
        Assert.True(dashboard.StatusCode == HttpStatusCode.OK, $"Dashboard rejected token: {(int)dashboard.StatusCode} {dashboard.Headers.WwwAuthenticate}");
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/finance/lookups")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/facility/rooms")).StatusCode);
        var me = await client.PutAsJsonAsync("/api/finance/me", new { fullName = "Kế toán đã cập nhật", phone = "0000000000", role = "school_management", schoolId = _db.OtherSchool });
        Assert.Equal(HttpStatusCode.OK, me.StatusCode);
        Assert.Equal("Kế toán đã cập nhật", (await me.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("fullName").GetString());
        var (campaign, charge) = await SetupCharge(_db);
        var paymentResponse = await client.PostAsJsonAsync("/api/finance/payments", new { studentId = _db.Student, amount = 10m, paymentMethod = "cash", allocations = new[] { new { chargeId = charge, amount = 10m } } });
        Assert.Equal(HttpStatusCode.Created, paymentResponse.StatusCode);
        var paymentId = (await paymentResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync($"/api/finance/payments/{paymentId}/verify", new { decision = "verified" })).StatusCode);
        var payment = Assert.Single(await _db.Rows("SELECT * FROM public.payments WHERE id=@id", ("id", paymentId)));
        var history = await client.GetFromJsonAsync<JsonElement>("/api/finance/payment-history?studentId=" + _db.Student);
        var paidEntry = history.EnumerateArray().Single(r => r.GetProperty("id").GetGuid() == payment.Get<Guid>("id"));
        Assert.Equal(JsonValueKind.Array, paidEntry.GetProperty("allocations").ValueKind);
        Assert.Equal("Nguyễn Ánh", paidEntry.GetProperty("studentName").GetString());
        Assert.Equal("Lớp 10A1", paidEntry.GetProperty("className").GetString());
        Assert.Equal(_db.Actor, paidEntry.GetProperty("recordedBy").GetGuid());
        Assert.Equal(JsonValueKind.Array, paidEntry.GetProperty("history").ValueKind);
        foreach (var route in new[] { "/api/finance/exemptions/", "/api/finance/adjustments/", "/api/facility/proposals/" })
        {
            Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync(route + Guid.NewGuid() + "/decision", new { decision = "approved" })).StatusCode);
        }
        await Login(client, _db.SecondAccountant);
        foreach (var route in new[] { "/api/finance/exemptions/", "/api/finance/adjustments/", "/api/facility/proposals/" })
            Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync(route + Guid.NewGuid() + "/decision", new { decision = "approved" })).StatusCode);
        await Login(client, _db.OtherActor);
        var otherSchoolReminder = await client.PostAsJsonAsync("/api/finance/debts/" + charge + "/reminder", new { channel = "in_app", requestKey = Guid.NewGuid() });
        Assert.Equal(HttpStatusCode.NotFound, otherSchoolReminder.StatusCode);
        await Login(client, _db.Actor);
        await _db.Sql("UPDATE public.school_memberships SET valid_to=CURRENT_DATE-1 WHERE user_id=@id", ("id", _db.Actor));
        try { Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/finance/dashboard")).StatusCode); }
        finally { await _db.Sql("UPDATE public.school_memberships SET valid_to=NULL WHERE user_id=@id", ("id", _db.Actor)); }
        await _db.Sql("UPDATE public.profiles SET status='suspended' WHERE id=@id", ("id", _db.Actor));
        try { Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/finance/dashboard")).StatusCode); }
        finally { await _db.Sql("UPDATE public.profiles SET status='active' WHERE id=@id", ("id", _db.Actor)); }
        var nullBank = await client.PostAsJsonAsync("/api/finance/bank-transactions/import", new { source = "TEST", transactions = new object?[] { null } });
        Assert.Equal(HttpStatusCode.BadRequest, nullBank.StatusCode);
        var nullFilter = await client.PostAsJsonAsync("/api/finance/reports/export", new { reportType = "collection", format = "pdf", filters = (object?)null });
        Assert.Equal(HttpStatusCode.BadRequest, nullFilter.StatusCode);
        await Login(client, _db.FacilityActor);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/facility/dashboard")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/facility/handlers")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/finance/dashboard")).StatusCode);
        var export = await client.PostAsJsonAsync("/api/facility/reports/export", new { reportType = "inventory", format = "pdf" });
        Assert.Equal(HttpStatusCode.OK, export.StatusCode);
        Assert.Equal("application/pdf", export.Content.Headers.ContentType?.MediaType);
        Assert.Equal("attachment", export.Content.Headers.ContentDisposition?.DispositionType);
        await Login(client, _db.Approver);
        var proposal = Assert.Single(Rows(await _db.Facility(_db.Approver).Proposals(new("purchase", "Tự duyệt bị cấm", "Kiểm tra", 1, null, null), CancellationToken.None)).Where(r => r.Text("title") == "Tự duyệt bị cấm"));
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync("/api/facility/proposals/" + proposal.Get<Guid>("id") + "/decision", new { decision = "approved" })).StatusCode);
    }
    [PostgresFact]
    public async Task ProgramKestrel_NormalLoginAndAuthorizedMutation_OnLoopbackDisposableDatabase()
    {
        var api = typeof(Program).Assembly.Location;
        var host = Environment.GetEnvironmentVariable("SOMS_DOTNET") ?? @"C:\Users\yvii\.dotnet\dotnet.exe";
        var start = new ProcessStartInfo(host) { UseShellExecute = false, RedirectStandardOutput = true, RedirectStandardError = true, WorkingDirectory = AppContext.BaseDirectory };
        start.ArgumentList.Add(api);
        start.ArgumentList.Add("--urls=http://127.0.0.1:5188");
        start.Environment["ASPNETCORE_ENVIRONMENT"] = "Testing";
        start.Environment["DOTNET_ENVIRONMENT"] = "Testing";
        start.Environment["ConnectionStrings__DefaultConnection"] = _db.ConnectionString;
        start.Environment["Jwt__Secret"] = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(48));
        start.Environment["Logging__LogLevel__Default"] = "Warning";
        using var process = Process.Start(start) ?? throw new InvalidOperationException("Could not start isolated Kestrel.");
        var stdout = process.StandardOutput.ReadToEndAsync();
        var stderr = process.StandardError.ReadToEndAsync();
        try
        {
            using var client = new HttpClient { BaseAddress = new Uri("http://127.0.0.1:5188"), Timeout = TimeSpan.FromSeconds(10) };
            var ready = false;
            for (var i = 0; i < 80; i++)
            {
                if (process.HasExited) throw new InvalidOperationException("Isolated API exited before readiness.");
                try { ready = (await client.GetAsync("/api/finance/dashboard")).StatusCode == HttpStatusCode.Unauthorized; }
                catch (HttpRequestException) { }
                if (ready) break;
                await Task.Delay(100);
            }
            Assert.True(ready);
            await Login(client, _db.FacilityActor);
            var created = await client.PostAsJsonAsync("/api/facility/rooms", new { code = "HTTP-" + Guid.NewGuid().ToString("N"), name = "Phòng HTTP tiếng Việt", roomType = "classroom", capacity = 25, status = "available" });
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
            var room = await created.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal("Phòng HTTP tiếng Việt", room.GetProperty("name").GetString());
            Assert.Equal(_db.School, room.GetProperty("schoolId").GetGuid());
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/facility/stats")).StatusCode);
        }
        finally
        {
            if (!process.HasExited) process.Kill(entireProcessTree: true);
            await process.WaitForExitAsync();
            await stdout;
            await stderr;
        }
    }

    private async Task<Guid> SeedHttpMember(string role, string fullName, params string[] permissions)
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

    [PostgresFact]
    public async Task TeacherPortal_ReflectsFacilityHandoverReturnAndRepair()
    {
        using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            builder.UseEnvironment("Testing"));
        using var client = factory.CreateClient();
        var teacher = await SeedHttpMember(RoleCodes.Teacher, "Giáo viên TV3", PermissionCodes.WorkflowSubmit);
        await _db.Sql("""
            INSERT INTO public.staff(id,school_id,user_id,employee_code,full_name,kind)
            VALUES(@staff,@school,@teacher,'TV3LOAN','Giáo viên TV3','teacher')
            """, ("staff", Guid.NewGuid()), ("school", _db.School), ("teacher", teacher));
        await Login(client, teacher);
        var asset = await SetupAsset(_db);
        var school = $"/api/teacher/schools/{_db.School}";
        var path = $"{school}/assets/{asset}";
        var facility = _db.Facility();
        var ct = CancellationToken.None;

        async Task<string?> Status(string resource, Guid id)
        {
            var rows = await client.GetFromJsonAsync<JsonElement>($"{school}/{resource}");
            return Assert.Single(rows.EnumerateArray(), r => r.GetProperty("id").GetGuid() == id)
                .GetProperty("status").GetString();
        }

        var loan = await client.PostAsJsonAsync(path + "/loans", new { dueAt = DateTimeOffset.UtcNow.AddDays(1), notes = "Dạy học" });
        Assert.Equal(HttpStatusCode.Created, loan.StatusCode);
        var loanId = (await loan.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        Assert.Equal("requested", await Status("asset-loans", loanId));
        await facility.Handover(loanId, new("Bàn giao"), ct);
        Assert.Equal("checked_out", await Status("asset-loans", loanId));
        await facility.Return(loanId, new("Tốt", "working", null), ct);
        Assert.Equal("returned", await Status("asset-loans", loanId));

        var incident = await client.PostAsJsonAsync(path + "/incidents", new { priority = "medium", description = "Mất hình" });
        Assert.Equal(HttpStatusCode.Created, incident.StatusCode);
        var incidentId = (await incident.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        Assert.Equal("open", await Status("asset-incidents", incidentId));
        await facility.Severity(incidentId, new("high"), ct);
        var job = Rows(await facility.Repairs(new(incidentId, "Sửa máy chiếu", null), null, ct))
            .Single(r => r.Get<Guid>("incident_id") == incidentId).Get<Guid>("id");
        await facility.Handler(job, new(_db.Staff, "Phân công"), ct);
        await facility.Progress(job, new("Đang sửa"), ct);
        await facility.Result(job, new("Thay cáp", 100000, "Tốt", "working"), ct);
        await facility.Complete(job, ct);
        Assert.Equal("closed", await Status("asset-incidents", incidentId));
    }

    [PostgresFact]
    public async Task CrossModuleRoles_AcademicBghTeacherParentStudent_EnforcePermissionsAndOwnership()
    {
        using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = _db.ConnectionString
            }));
        });
        using var client = factory.CreateClient();

        var academic = await SeedHttpMember("academic_affairs", "Giáo vụ", PermissionCodes.ClassesManage, PermissionCodes.TimetablesDraft, PermissionCodes.ExamsManage);
        var bghExec = await SeedHttpMember("bgh_exec", "Hiệu trưởng", PermissionCodes.FinanceSummaryView, PermissionCodes.OperationsView, PermissionCodes.AnalyticsView, PermissionCodes.FacilitiesApprovePurchase);
        var bghOpsOnly = await SeedHttpMember("bgh_ops", "Quản trị vận hành", PermissionCodes.OperationsView, PermissionCodes.AnalyticsView);
        var teacher = await SeedHttpMember("teacher_http", "Giáo viên HTTP", PermissionCodes.WorkflowSubmit);
        var studentUser = await SeedHttpMember("student_http", "Học sinh HTTP", PermissionCodes.StudentProfileView);
        var parentUser = await SeedHttpMember("parent_http", "Phụ huynh HTTP", PermissionCodes.ParentChildrenView);

        var testYear = Guid.NewGuid();
        var testClass = Guid.NewGuid();
        var suffix = testYear.ToString("N")[..8];
        await _db.Sql(
            "INSERT INTO public.academic_years(id,school_id,name,start_date,end_date) VALUES(@y,@school,@yname,'2027-09-01','2028-06-01'); INSERT INTO public.classes(id,school_id,academic_year_id,grade_level_id,code,name) VALUES(@c,@school,@y,@grade,@code,@cname)",
            ("y", testYear), ("school", _db.School), ("yname", "YH-" + suffix),
            ("c", testClass), ("grade", _db.Grade), ("code", "CH-" + suffix), ("cname", "Lớp HTTP " + suffix));

        var ownedStudent = Guid.NewGuid();
        var otherStudent = Guid.NewGuid();
        await _db.Sql(
            "INSERT INTO public.students(id,school_id,user_id,student_code,full_name) VALUES(@s1,@school,@u1,@c1,'HS HTTP 1'),(@s2,@school,NULL,@c2,'HS HTTP 2'); INSERT INTO public.class_enrollments(class_id,student_id) VALUES(@cls,@s1),(@cls,@s2)",
            ("s1", ownedStudent), ("u1", studentUser), ("c1", "H1-" + ownedStudent.ToString("N")[..6]),
            ("s2", otherStudent), ("c2", "H2-" + otherStudent.ToString("N")[..6]),
            ("school", _db.School), ("cls", testClass));
        var gId = Guid.NewGuid();
        await _db.Sql(
            "INSERT INTO public.guardians(id,school_id,user_id,full_name) VALUES(@g,@school,@u,'PH HTTP'); INSERT INTO public.student_guardians(student_id,guardian_id,relationship,can_view_finance,verified_at) VALUES(@st,@g,'guardian',true,now())",
            ("g", gId), ("school", _db.School), ("u", parentUser), ("st", ownedStudent));

        var finance = _db.Finance();
        var cat = Row(await finance.Categories(null, new("HTTP-" + Guid.NewGuid().ToString("N"), "Học phí HTTP", true), CancellationToken.None));
        var camp = Row(await finance.Campaigns(null, new("Đợt HTTP", testYear, null, null, "draft"), CancellationToken.None));
        var campId = camp.Get<Guid>("id");
        await finance.Rules(campId, new() { new(cat.Get<Guid>("id"), _db.Grade, null, 120, null) }, CancellationToken.None);
        await finance.Apply(campId, new(new() { ownedStudent, otherStudent }), CancellationToken.None);
        var charges = Rows(await finance.Charges(new(CampaignId: campId), false, CancellationToken.None));
        var ownCharge = charges.Single(r => r.Get<Guid>("student_id") == ownedStudent).Get<Guid>("id");
        var otherCharge = charges.Single(r => r.Get<Guid>("student_id") == otherStudent).Get<Guid>("id");
        var ownPay = Row(await finance.RecordPayment(new(ownedStudent, 120, "cash", null, new() { new(ownCharge, 120) }), CancellationToken.None));
        var otherPay = Row(await finance.RecordPayment(new(otherStudent, 120, "cash", null, new() { new(otherCharge, 120) }), CancellationToken.None));
        await finance.Verify(ownPay.Get<Guid>("id"), new("verified", null), CancellationToken.None);
        await finance.Verify(otherPay.Get<Guid>("id"), new("verified", null), CancellationToken.None);
        var ownReceipt = Row(await finance.Receipt(ownPay.Get<Guid>("id"), true, CancellationToken.None)).Get<Guid>("id");
        var otherReceipt = Row(await finance.Receipt(otherPay.Get<Guid>("id"), true, CancellationToken.None)).Get<Guid>("id");

        var asset = await SetupAsset(_db);
        var otherLoan = Rows(await _db.Facility().Loans(new(await SetupAsset(_db), "Khoa mượn", DateTimeOffset.UtcNow.AddDays(1)), CancellationToken.None)).First().Get<Guid>("id");

        await Login(client, academic);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/facility/rooms")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync("/api/facility/rooms", new { code = "NO", name = "No", roomType = "classroom", capacity = 10, status = "available" })).StatusCode);

        await Login(client, bghExec);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/finance/dashboard")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/finance/reports?reportType=collection")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/finance/reports/export", new { reportType = "collection", format = "pdf", filters = new { reportType = "collection" } })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/facility/dashboard")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/facility/stats")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/facility/rooms")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync("/api/finance/fee-categories", new { code = "X", name = "X", isActive = true })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync("/api/facility/rooms", new { code = "X", name = "X", roomType = "classroom", capacity = 10, status = "available" })).StatusCode);

        await Login(client, bghOpsOnly);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/finance/dashboard")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/finance/reports?reportType=collection")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync("/api/finance/reports/export", new { reportType = "collection", format = "pdf", filters = new { reportType = "collection" } })).StatusCode);

        await Login(client, teacher);
        var borrowRes = await client.PostAsJsonAsync("/api/facility/borrow-requests", new { assetId = asset, purpose = "Dạy thực hành", dueAt = DateTimeOffset.UtcNow.AddDays(1) });
        Assert.Equal(HttpStatusCode.Created, borrowRes.StatusCode);
        var loansJson = await client.GetFromJsonAsync<JsonElement>("/api/facility/borrow-requests");
        Assert.All(loansJson.EnumerateArray(), item => Assert.Equal(teacher, item.GetProperty("borrowerUserId").GetGuid()));
        Assert.DoesNotContain(loansJson.EnumerateArray(), item => item.GetProperty("id").GetGuid() == otherLoan);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync($"/api/facility/borrow-requests/{otherLoan}/handover", new { note = "no" })).StatusCode);

        var incRes = await client.PostAsJsonAsync("/api/facility/incidents", new { assetId = asset, description = "Hỏng dây nguồn", severity = "medium" });
        Assert.Equal(HttpStatusCode.Created, incRes.StatusCode);
        var incJson = await client.GetFromJsonAsync<JsonElement>("/api/facility/incidents");
        var firstInc = Assert.Single(incJson.EnumerateArray());
        Assert.Equal(teacher, firstInc.GetProperty("reportedBy").GetGuid());
        Assert.True(firstInc.TryGetProperty("repairStatus", out _));
        Assert.True(firstInc.TryGetProperty("handlerName", out _));
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync($"/api/facility/incidents/{firstInc.GetProperty("id").GetGuid()}/severity", new { severity = "high" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/finance/dashboard")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync("/api/finance/reports/export", new { reportType = "collection", format = "pdf", filters = new { reportType = "collection" } })).StatusCode);

        foreach (var viewer in new[] { parentUser, studentUser })
        {
            await Login(client, viewer);
            foreach (var route in new[] { "/api/finance/fee-assignments", "/api/finance/charges", "/api/finance/debts", "/api/finance/payments", "/api/finance/payment-history" })
            {
                var res = await client.GetAsync(route);
                Assert.Equal(HttpStatusCode.OK, res.StatusCode);
                var arr = await res.Content.ReadFromJsonAsync<JsonElement>();
                Assert.All(arr.EnumerateArray(), row => Assert.Equal(ownedStudent, row.GetProperty("studentId").GetGuid()));
            }
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync($"/api/finance/receipts/{ownReceipt}")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync($"/api/finance/receipts/{ownReceipt}/download")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync($"/api/finance/receipts/{otherReceipt}")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync($"/api/finance/receipts/{otherReceipt}/download")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/finance/dashboard")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync("/api/finance/reports/export", new { reportType = "collection", format = "pdf", filters = new { reportType = "collection" } })).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync("/api/finance/payments", new { studentId = ownedStudent, amount = 10, paymentMethod = "cash", allocations = new[] { new { chargeId = ownCharge, amount = 10 } } })).StatusCode);
        }
    }
}
