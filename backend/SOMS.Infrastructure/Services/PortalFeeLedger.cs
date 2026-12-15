using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;
using SOMS.Application.Common.Models;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;
using SOMS.Infrastructure.Services.Finance;

namespace SOMS.Infrastructure.Services;

internal static class PortalFeeLedger
{
    // TV4 date-only deadlines are stored as Vietnam midnight. Older rows use UTC end-of-day.
    internal static DateTime DueDay(DateTime due) =>
        due.TimeOfDay == TimeSpan.FromHours(17) ? due.Date.AddDays(1) : due.Date;

    internal static string FormatDue(DateTime due) =>
        due == DateTime.MaxValue ? "Không có" : DueDay(due).ToString("dd/MM/yyyy");

    internal static string YearKey(string year) => new(year.Where(char.IsAsciiDigit).ToArray());

    internal static string SemesterLabel(string semester) => semester.Trim() switch
    {
        "Học kỳ 1" or "Học kỳ I" => "Học kỳ I",
        "Học kỳ 2" or "Học kỳ II" => "Học kỳ II",
        "Cả năm" => "Cả năm",
        _ => throw new ArgumentException("Học kỳ không hợp lệ.")
    };

    internal static IQueryable<StudentFeeRecord> Fees(SomsDbContext db, string? academicYear = null) =>
        (string.IsNullOrWhiteSpace(academicYear)
            ? db.StudentFeeRecords.FromSqlRaw("SELECT * FROM tv4.portal_fee_balances")
            : db.StudentFeeRecords.FromSqlInterpolated($"""
                SELECT * FROM tv4.portal_fee_balances WHERE regexp_replace(academic_year,'[^0-9]','','g')={YearKey(academicYear)}
                """)).AsNoTracking();

    internal static IQueryable<ElectronicReceipt> Receipts(SomsDbContext db) =>
        db.ElectronicReceipts.FromSqlRaw("SELECT * FROM tv4.portal_fee_receipts").AsNoTracking();

    internal static Task<List<Guid>> StudentKeys(SomsDbContext db, Guid id, CancellationToken ct) =>
        db.Database.SqlQuery<Guid>($"""
            SELECT k.value AS "Value" FROM public.students s
            CROSS JOIN LATERAL (VALUES (s.id),(s.user_id)) k(value)
            WHERE (s.id={id} OR s.user_id={id}) AND k.value IS NOT NULL
            UNION SELECT {id}
            """).ToListAsync(ct);

    internal static IQueryable<Guid> SchoolKeys(SomsDbContext db, Guid schoolId) => db.Database.SqlQuery<Guid>($"""
        SELECT id AS "Value" FROM public.students WHERE school_id={schoolId}
        UNION SELECT user_id FROM public.students WHERE school_id={schoolId} AND user_id IS NOT NULL
        """);

    internal static Task<PortalStudent?> FindStudent(SomsDbContext db, Guid key, CancellationToken ct) =>
        db.Database.SqlQuery<PortalStudent>($"""
            SELECT id AS "Id",school_id AS "SchoolId",user_id AS "UserId"
            FROM public.students WHERE id={key} OR user_id={key}
            """).SingleOrDefaultAsync(ct);

    internal sealed record PortalStudent(Guid Id, Guid SchoolId, Guid? UserId);

    internal static Task<ReceiptIdentity> StudentIdentity(SomsDbContext db, Guid id, CancellationToken ct) =>
        db.Database.SqlQuery<ReceiptIdentity>($"""
            SELECT st.full_name AS "Name",st.student_code AS "Code",COALESCE(cl.name,'') AS "ClassName"
            FROM public.students st LEFT JOIN LATERAL (
                SELECT c.name FROM public.class_enrollments e JOIN public.classes c ON c.id=e.class_id
                WHERE e.student_id=st.id AND c.school_id=st.school_id
                ORDER BY (e.status='active') DESC,e.enrolled_on DESC,c.id LIMIT 1
            ) cl ON true WHERE st.id={id}
            """).SingleAsync(ct);

    internal sealed record ReceiptIdentity(string Name, string Code, string ClassName);

    internal static Task<Tv4Row> Student(Tv4Session s, Guid id) => s.One("""
        SELECT st.id,st.school_id,st.user_id,st.full_name,st.student_code,school.name AS school_name,
               COALESCE(cl.name,'') AS class_name
        FROM public.students st JOIN public.schools school ON school.id=st.school_id
        LEFT JOIN LATERAL (
            SELECT c.name FROM public.class_enrollments e JOIN public.classes c ON c.id=e.class_id
            WHERE e.student_id=st.id AND c.school_id=st.school_id
            ORDER BY (e.status='active') DESC,e.enrolled_on DESC,c.id LIMIT 1
        ) cl ON true
        WHERE st.school_id=@school AND (st.id=@student OR st.user_id=@student)
        """, ("student", id));

    internal static async Task<T> Write<T>(SomsDbContext db, Func<Task<T>> action, CancellationToken ct)
    {
        var retry = false;
        return await db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            if (retry) db.ChangeTracker.Clear();
            retry = true;
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            var result = await action();
            await transaction.CommitAsync(ct);
            return result;
        });
    }

    internal static Tv4Session Session(SomsDbContext db, Guid actor, Guid school, CancellationToken ct) => new(
        (NpgsqlConnection)db.Database.GetDbConnection(),
        (NpgsqlTransaction)db.Database.CurrentTransaction!.GetDbTransaction(), new(actor, school), ct);

    internal static Task<int> LockCharges(Tv4Session s, Guid[] ids) => s.Execute("""
        SELECT ch.id FROM public.student_charges ch JOIN public.fee_campaigns f ON f.id=ch.campaign_id
        WHERE f.school_id=@school AND ch.id=ANY(@ids) ORDER BY ch.id FOR UPDATE OF ch
        """, ("ids", ids));

    internal static async Task<Tv4Row> Settle(Tv4Session s, Guid studentId, Guid paymentId, string method,
        string reference, IReadOnlyList<StudentFeeRecord> charges)
    {
        var amount = charges.Sum(c => c.RemainingAmount);
        await s.Execute("""
            INSERT INTO public.payments(id,school_id,student_id,amount,method,external_reference,status,recorded_by,verified_by,verified_at)
            VALUES(@id,@school,@student,@amount,@method,@reference,'verified',@actor,
                   CASE WHEN @method='cash' THEN @actor ELSE NULL END,now())
            """, ("id", paymentId), ("student", studentId), ("amount", amount), ("method", method), ("reference", reference));
        foreach (var charge in charges)
        {
            await s.Execute("INSERT INTO public.payment_allocations(payment_id,charge_id,amount) VALUES(@id,@charge,@amount)",
                ("id", paymentId), ("charge", charge.Id), ("amount", charge.RemainingAmount));
        }
        await s.Audit("payments", paymentId, "verified", null, new { method, reference, amount });
        return await FinanceService.IssueReceipt(s, paymentId);
    }

    internal static ElectronicReceipt CreateLegacyReceipt(Tv4Row student, Guid? transactionId, string method,
        IReadOnlyList<StudentFeeRecord> items)
    {
        var receipt = new ElectronicReceipt
        {
            ReceiptCode = "BL-" + Guid.NewGuid().ToString("N").ToUpperInvariant(),
            StudentId = student.Get<Guid>("id"), StudentName = student.Text("full_name")!,
            StudentCode = student.Text("student_code")!, ClassName = student.Text("class_name")!,
            SchoolId = student.Get<Guid>("school_id"), SchoolName = student.Text("school_name")!,
            SchoolTaxCode = "", SignerName = null, IsDigitallySigned = false,
            PaymentMethod = method, PaymentTransactionId = transactionId,
            TotalAmount = items.Sum(i => i.RemainingAmount),
            FeeItemsJson = JsonSerializer.Serialize(items.Select(i => new { title = i.Title, amount = i.RemainingAmount }))
        };
        foreach (var item in items)
        {
            item.PaidAmount += item.RemainingAmount;
            item.RemainingAmount = 0;
            item.Status = "paid";
            item.StatusTextVi = "Đã thanh toán";
            item.PaidAt = receipt.IssuedAt;
            item.PaymentMethod = method;
            item.ReceiptCode = receipt.ReceiptCode;
            item.UpdatedAt = receipt.IssuedAt;
        }
        return receipt;
    }
}
