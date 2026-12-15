using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using SOMS.Application.Common.Security;

namespace SOMS.UnitTests;

public sealed partial class Tv4HttpTests
{
    [PostgresFact]
    public async Task PortalFees_AssignPayAndExempt_IssueReceiptAndReconcileAcrossRoles()
    {
        var secret = Guid.NewGuid().ToString("N");
        using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = _db.ConnectionString,
                ["PaymentSettings:WebhookSecret"] = secret,
                ["PaymentSettings:BankName"] = "Ngân hàng kiểm thử",
                ["PaymentSettings:BankBin"] = "970436",
                ["PaymentSettings:BankAccount"] = "0000000000",
                ["PaymentSettings:AccountName"] = "SOMS FIXTURE",
                ["PaymentSettings:PayOsClientId"] = "", ["PaymentSettings:PayOsApiKey"] = "", ["PaymentSettings:PayOsChecksumKey"] = ""
            }));
        });

        var user = await SeedHttpMember("student", "Học sinh kiểm thử", PermissionCodes.StudentProfileView);
        var semesterTwo = Guid.NewGuid();
        await _db.Sql("""
            UPDATE public.students SET user_id=@user WHERE id=@student;
            INSERT INTO public.semesters(id,academic_year_id,name,ordinal,start_date,end_date)
            VALUES(@semester,@year,'Học kỳ 2',2,'2027-02-01','2027-06-01') ON CONFLICT (academic_year_id,ordinal) DO NOTHING;
            """, ("user", user), ("student", _db.Student), ("semester", semesterTwo), ("year", _db.Year));

        using var accountant = factory.CreateClient();
        using var student = factory.CreateClient();
        using var parent = factory.CreateClient();
        using var anonymous = factory.CreateClient();
        using var otherSchool = factory.CreateClient();
        await Login(accountant, _db.Actor);
        await Login(student, user);
        await Login(parent, _db.GuardianUser);
        await Login(otherSchool, _db.OtherActor);

        const string prefix = "/api/accountant/fees";
        const string studentFees = "/api/student/fees";
        var childFees = $"/api/parent/children/{_db.Student}/fees";
        const string filter = "?academicYear=2026-2027&semester=";
        var termOne = filter + Uri.EscapeDataString("Học kỳ I");
        var termTwo = filter + Uri.EscapeDataString("Học kỳ II");
        var suffix = Guid.NewGuid().ToString("N")[..8];

        var categories = await ReadOk(await accountant.GetAsync(prefix + "/categories"));
        Guid Category(string code) => categories.EnumerateArray().Single(c => c.GetProperty("code").GetString() == code).GetProperty("id").GetGuid();

        object Plan(string title, string category, string term, int amount) => new
        {
            Title = title + " " + suffix, FeeCategoryId = Category(category), AcademicYear = "2026 – 2027",
            Semester = term, GradeLevel = "Khối 10", StandardAmount = amount, DueDate = "2027-01-30"
        };

        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync(prefix + "/overview")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.PostAsJsonAsync(prefix + "/plans", Plan("QR", "DICH_VU", "Học kỳ I", 15000))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await student.PostAsJsonAsync(prefix + "/plans", Plan("QR", "DICH_VU", "Học kỳ I", 15000))).StatusCode);

        var qr = await CreateCharge(Plan("QR", "DICH_VU", "Học kỳ I", 15000));
        var tuition = await CreateCharge(Plan("Học phí", "HOC_PHI", "Học kỳ I", 20000));
        var otherTerm = await CreateCharge(Plan("Học phí HKII", "HOC_PHI", "Học kỳ II", 22000));
        var cash = await CreateCharge(Plan("Tiền mặt", "BHYT", "Học kỳ I", 11000));
        Assert.Equal(15000m, Fee(await ReadOk(await student.GetAsync(studentFees + termOne)), qr).GetProperty("remainingAmount").GetDecimal());
        Assert.Equal(15000m, Fee(await ReadOk(await parent.GetAsync(childFees + termOne)), qr).GetProperty("remainingAmount").GetDecimal());
        Assert.Equal(HttpStatusCode.NotFound, (await otherSchool.PostAsJsonAsync($"{prefix}/records/{cash}/manual-pay", new { })).StatusCode);

        var exemption = await ReadOk(await parent.PostAsJsonAsync(childFees + "/exemptions", new
        {
            academicYear = "2026 – 2027", semester = "Học kỳ I", categoryCode = "HOC_PHI", policyType = "giam_50",
            policyTypeName = "Giảm 50%", discountPercentage = 50, reason = "Kiểm thử phạm vi miễn giảm"
        }));
        var exemptionId = exemption.GetProperty("id").GetGuid();
        var reviewPath = $"{prefix}/exemptions/{exemptionId}/review";
        Assert.Equal(HttpStatusCode.Forbidden, (await parent.PostAsJsonAsync(reviewPath, new { approve = true })).StatusCode);
        await ReadOk(await accountant.PostAsJsonAsync(reviewPath, new { approve = true, customDiscountAmount = 8000 }));
        await ReadOk(await accountant.PostAsJsonAsync(reviewPath, new { approve = true, customDiscountAmount = 8000 }));
        var discounted = Fee(await ReadOk(await student.GetAsync(studentFees + termOne)), tuition);
        Assert.Equal(8000m, discounted.GetProperty("discount").GetDecimal());
        Assert.Equal(12000m, discounted.GetProperty("remainingAmount").GetDecimal());
        Assert.Equal(22000m, Fee(await ReadOk(await parent.GetAsync(childFees + termTwo)), otherTerm).GetProperty("remainingAmount").GetDecimal());

        var cashResponse = await ReadOk(await accountant.PostAsJsonAsync($"{prefix}/records/{cash}/manual-pay", new { collectorName = "Tên mẫu không hợp lệ" }));
        var cashReceipt = cashResponse.GetProperty("receiptCode").GetString()!;

        var session = await ReadOk(await parent.PostAsJsonAsync(childFees + "/create-payment", new { feeIds = new[] { qr } }));
        var transactionId = session.GetProperty("transactionId").GetGuid();
        var orderCode = session.GetProperty("orderCode").GetInt64();
        Assert.Equal(15000m, session.GetProperty("amount").GetDecimal());
        await _db.Sql("UPDATE public.payment_transactions SET created_at=now()-interval '1 day',status='expired' WHERE id=@id", ("id", transactionId));
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.PostAsJsonAsync(studentFees + "/webhook",
            new { orderCode, amount = 15000, reference = "missing-signature" })).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await BankNotice(0, "zero-" + suffix)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await BankNotice(14900, "mismatch-" + suffix)).StatusCode);
        Assert.Equal(15000m, Fee(await ReadOk(await student.GetAsync(studentFees + termOne)), qr).GetProperty("remainingAmount").GetDecimal());
        var confirmation = await Task.WhenAll(BankNotice(15000, "bank-" + suffix), BankNotice(15000, "bank-" + suffix));
        Assert.All(confirmation, result => Assert.Equal(HttpStatusCode.OK, result.StatusCode));
        var status = await ReadOk(await student.GetAsync($"{studentFees}/payment-status/{transactionId}"));
        Assert.Equal("completed", status.GetProperty("status").GetString());
        var qrReceipt = status.GetProperty("receiptCode").GetString()!;
        Assert.NotEqual(cashReceipt, qrReceipt);
        Assert.Equal(qrReceipt, (await ReadOk(await parent.GetAsync($"{childFees}/payment-status/{transactionId}"))).GetProperty("receiptCode").GetString());
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync($"{studentFees}/receipts/{qrReceipt}/print")).StatusCode);
        var print = await student.GetStringAsync($"{studentFees}/receipts/{cashReceipt}/print");
        Assert.Contains("TEST001", print);
        Assert.DoesNotContain("HS230145", print);
        Assert.Contains(qrReceipt, await parent.GetStringAsync($"{childFees}/receipts/{qrReceipt}/print"));

        var financeReceipt = await ReadOk(await accountant.PostAsJsonAsync($"/api/finance/receipts/{transactionId}", new { }));
        Assert.Equal(qrReceipt, financeReceipt.GetProperty("receiptCode").GetString());
        var pdf = await accountant.GetAsync($"/api/finance/receipts/{financeReceipt.GetProperty("id").GetGuid()}/download");
        Assert.Equal(HttpStatusCode.OK, pdf.StatusCode);
        Assert.Equal("application/pdf", pdf.Content.Headers.ContentType?.MediaType);
        var history = await ReadOk(await accountant.GetAsync($"/api/finance/payments?studentId={_db.Student}"));
        Assert.Single(history.EnumerateArray().Where(p => p.GetProperty("id").GetGuid() == transactionId));
        var reconciled = await ReadOk(await accountant.GetAsync("/api/finance/bank-transactions?status=reconciled"));
        Assert.Contains(reconciled.EnumerateArray(), r => r.TryGetProperty("paymentId", out var id) &&
            id.ValueKind == JsonValueKind.String && id.GetGuid() == transactionId);
        var report = await ReadOk(await accountant.GetAsync($"/api/finance/debts?studentId={_db.Student}"));
        Assert.Equal(12000m, report.EnumerateArray().Single(r => r.GetProperty("id").GetGuid() == tuition).GetProperty("balance").GetDecimal());
        Assert.DoesNotContain(report.EnumerateArray(), r => r.GetProperty("id").GetGuid() == qr || r.GetProperty("id").GetGuid() == cash);
        Assert.Equal(0m, Fee(await ReadOk(await parent.GetAsync(childFees + termOne)), qr).GetProperty("remainingAmount").GetDecimal());

        async Task<Guid> CreateCharge(object input)
        {
            var result = await ReadOk(await accountant.PostAsJsonAsync(prefix + "/plans", input));
            var campaign = result.GetProperty("id").GetGuid();
            var charges = await ReadOk(await accountant.GetAsync($"/api/finance/charges?campaignId={campaign}"));
            return Assert.Single(charges.EnumerateArray()).GetProperty("id").GetGuid();
        }

        async Task<HttpResponseMessage> BankNotice(int amount, string reference)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, studentFees + "/webhook")
            {
                Content = JsonContent.Create(new { orderCode, amount, reference })
            };
            var signed = string.Create(CultureInfo.InvariantCulture, $"{orderCode}|{amount}|{reference}");
            request.Headers.Add("X-Webhook-Signature", Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(signed))));
            return await anonymous.SendAsync(request);
        }
    }

    private static JsonElement Fee(JsonElement summary, Guid id) =>
        summary.GetProperty("feeItems").EnumerateArray().Single(f => f.GetProperty("id").GetGuid() == id);

    [PostgresFact]
    public async Task PortalFees_PayOsVerifiesSignedDataAndSettlesLateTransfer()
    {
        var secret = Guid.NewGuid().ToString("N");
        using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = _db.ConnectionString,
                ["PaymentSettings:PayOsClientId"] = "fixture-client",
                ["PaymentSettings:PayOsApiKey"] = "fixture-api-key",
                ["PaymentSettings:PayOsChecksumKey"] = secret
            }));
        });
        using var client = factory.CreateClient();
        var (_, charge) = await FinanceServiceTests.SetupCharge(_db, 13000);
        var id = Guid.NewGuid();
        var suffix = id.ToString("N");
        var orderCode = 1000000000L + RandomNumberGenerator.GetInt32(1000000);
        await _db.Sql("""
            INSERT INTO public.payment_transactions(id,transaction_code,order_code,student_id,initiated_by,
                student_fee_record_id,amount,provider,status,transfer_content,created_at)
            VALUES(@id,@code,@order,@student,@actor,@charge,13000,'payos','expired',@transfer,now()-interval '1 day')
            """, ("id", id), ("code", "PAYOS-" + suffix), ("order", orderCode), ("student", _db.Student),
            ("actor", _db.Actor), ("charge", charge), ("transfer", $"SOMS{orderCode}"));
        var reference = "PAYOS-" + suffix;
        const string path = "/api/payments/payos-webhook";
        var data = new { amount = 13000, code = "00", orderCode, reference };
        var canonical = string.Create(CultureInfo.InvariantCulture, $"amount=13000&code=00&orderCode={orderCode}&reference={reference}");
        var signature = Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(canonical)));
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync(path, new { data, signature = "invalid" })).StatusCode);
        var response = await ReadOk(await client.PostAsJsonAsync(path, new { data, signature }));
        Assert.True(response.GetProperty("success").GetBoolean());
        var receipt = Assert.Single(await _db.Rows("SELECT amount FROM tv4.receipts WHERE payment_id=@id", ("id", id)));
        Assert.Equal(13000m, receipt.Get<decimal>("amount"));
        Assert.Single(await _db.Rows("SELECT * FROM tv4.bank_transactions WHERE payment_id=@id AND source='PAYOS'", ("id", id)));
    }

    private static async Task<JsonElement> ReadOk(HttpResponseMessage response, HttpStatusCode expected = HttpStatusCode.OK)
    {
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == expected, $"{response.RequestMessage?.RequestUri} returned {(int)response.StatusCode}: {body}");
        return JsonSerializer.Deserialize<JsonElement>(body);
    }
}
