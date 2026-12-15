using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Common.Models;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Domain.Entities;

namespace SOMS.Infrastructure.Services;

public partial class StudentPortalService
{
    public async Task<bool> ProcessPaymentWebhookAsync(PaymentWebhookDto webhook, CancellationToken ct = default,
        string provider = "vietqr")
    {
        var reference = webhook.Reference?.Trim();
        if (webhook.OrderCode <= 0 || webhook.Amount <= 0 || webhook.Amount > 999999999999m ||
            webhook.Amount != decimal.Truncate(webhook.Amount) ||
            string.IsNullOrEmpty(reference) || reference.Length > 100) return false;

        return await PortalFeeLedger.Write(_dbContext, async () =>
        {
            var matches = await _dbContext.PaymentTransactions.FromSqlInterpolated($"""
                SELECT * FROM public.payment_transactions
                WHERE order_code={webhook.OrderCode} AND provider={provider} FOR UPDATE
                """).ToListAsync(ct);
            if (matches.Count != 1) return false;
            var txn = matches.Single();
            await _dbContext.Entry(txn).ReloadAsync(ct);
            if (txn.Status == "completed") return txn.Amount == webhook.Amount && txn.SettledReference == reference;

            var student = await PortalFeeLedger.FindStudent(_dbContext, txn.StudentId, ct);
            if (student is null || (txn.InitiatedBy ?? student.UserId) is not Guid actor) return false;
            var session = PortalFeeLedger.Session(_dbContext, actor, student.SchoolId, ct);
            await session.Execute("SELECT pg_advisory_xact_lock(hashtextextended(@key,0))", ("key", provider + ":" + reference));
            if (await _dbContext.PaymentTransactions.AnyAsync(t => t.Provider == provider && t.SettledReference == reference, ct))
                return false;
            if (await session.Exists("""
                SELECT 1 FROM tv4.bank_transactions WHERE school_id=@school AND source=@source AND transaction_id=@reference
                AND (amount<>@amount OR reference<>@order OR payment_id IS NOT NULL)
                """, ("source", provider.ToUpperInvariant()), ("reference", reference),
                ("amount", webhook.Amount), ("order", txn.TransferContent))) return false;

            var ids = PaymentFeeIds(txn);
            await PortalFeeLedger.LockCharges(session, ids);
            var legacy = await _dbContext.StudentFeeRecords.FromSqlInterpolated($"""
                SELECT * FROM public.student_fee_records WHERE id=ANY({ids}) ORDER BY id FOR UPDATE
                """).ToListAsync(ct);
            var keys = await PortalFeeLedger.StudentKeys(_dbContext, student.Id, ct);
            var charges = await PortalFeeLedger.Fees(_dbContext)
                .Where(f => ids.Contains(f.Id) && keys.Contains(f.StudentId) && f.RemainingAmount > 0)
                .ToListAsync(ct);

            // A signed late notification can still settle the original debt if its allocation is valid.
            if (webhook.Amount != txn.Amount || ids.Length == 0 || charges.Count != ids.Length ||
                charges.Sum(c => c.RemainingAmount) != txn.Amount || (legacy.Count > 0 && legacy.Count != ids.Length))
            {
                txn.Status = "needs_reconciliation";
                txn.FailureReason = $"Chờ đối soát {reference}: thực nhận {webhook.Amount:0}, dự kiến {txn.Amount:0}.";
                txn.UpdatedAt = DateTime.UtcNow;
                await RegisterBankReceipt(session, provider, reference, webhook.Amount, txn.TransferContent, null, txn.FailureReason);
                await _dbContext.SaveChangesAsync(ct);
                return false;
            }

            if (legacy.Count == 0)
            {
                await PortalFeeLedger.Settle(session, student.Id, txn.Id, provider == "payos" ? "gateway" : "bank_transfer",
                    txn.TransferContent, charges);
                await RegisterBankReceipt(session, provider, reference, webhook.Amount, txn.TransferContent, txn.Id, null);
            }
            else
            {
                var identity = await PortalFeeLedger.Student(session, student.Id);
                _dbContext.ElectronicReceipts.Add(PortalFeeLedger.CreateLegacyReceipt(identity, txn.Id, "Chuyển khoản", legacy));
            }

            txn.Status = "completed";
            txn.PaidAt = DateTime.UtcNow;
            txn.SettledReference = reference;
            txn.FailureReason = null;
            txn.UpdatedAt = DateTime.UtcNow;
            await _dbContext.SaveChangesAsync(ct);
            return true;
        }, ct);
    }

    private static Task<int> RegisterBankReceipt(Tv4Session session, string provider, string reference, decimal amount,
        string orderReference, Guid? paymentId, string? note) => session.Execute("""
        INSERT INTO tv4.bank_transactions(id,school_id,source,transaction_id,reference,amount,transaction_at,
            description,imported_by,payment_id,reconciled_at)
        VALUES(@id,@school,@source,@reference,@order,@amount,now(),@note,@actor,@payment,
            CASE WHEN @payment::uuid IS NOT NULL THEN now() END)
        ON CONFLICT(school_id,source,transaction_id) DO UPDATE SET payment_id=EXCLUDED.payment_id,
            reconciled_at=EXCLUDED.reconciled_at
        WHERE bank_transactions.payment_id IS NULL AND EXCLUDED.payment_id IS NOT NULL
          AND bank_transactions.amount=EXCLUDED.amount AND bank_transactions.reference=EXCLUDED.reference
        """, ("id", Guid.NewGuid()), ("source", provider.ToUpperInvariant()), ("reference", reference),
        ("order", orderReference), ("amount", amount), ("payment", paymentId), ("note", note));

    private static Guid[] PaymentFeeIds(PaymentTransaction txn)
    {
        if (string.IsNullOrWhiteSpace(txn.FeeRecordIdsJson))
            return txn.StudentFeeRecordId is Guid id ? [id] : [];
        try { return JsonSerializer.Deserialize<Guid[]>(txn.FeeRecordIdsJson)?.Distinct().ToArray() ?? []; }
        catch (JsonException) { return []; }
    }

    public Task<bool> ReviewFeeExemptionAsync(Guid requestId, ReviewFeeExemptionRequestInput input,
        Tv4Identity reviewer, CancellationToken ct = default) => PortalFeeLedger.Write(_dbContext, async () =>
    {
        var scope = PortalFeeLedger.SchoolKeys(_dbContext, reviewer.SchoolId);
        var request = await _dbContext.StudentFeeExemptionRequests.FromSqlInterpolated($"""
            SELECT * FROM public.student_fee_exemption_requests WHERE id={requestId} FOR UPDATE
            """).SingleOrDefaultAsync(r => scope.Contains(r.StudentId), ct);
        if (request is null) return false;
        var status = input.Approve ? "approved" : "rejected";
        if (request.Status == status) return true;
        if (request.Status != "pending") throw new InvalidOperationException("Hồ sơ miễn giảm đã có quyết định.");

        if (input.Approve)
            request.ApprovedDiscountAmount = await ApplyFeeExemption(request, input.CustomDiscountAmount, reviewer, ct);

        request.Status = status;
        request.StatusTextVi = !input.Approve ? "Hồ sơ bị từ chối" :
            request.PolicyType == "gia_han" ? "Đã gia hạn học phí 15 ngày" : "Đã phê duyệt miễn giảm";
        request.ReviewedAt = request.UpdatedAt = DateTime.UtcNow;
        request.ReviewedBy = await _dbContext.Profiles.Where(p => p.Id == reviewer.ActorId).Select(p => p.FullName).SingleAsync(ct);
        request.ReviewNotes = input.ReviewNotes?.Trim();
        await _dbContext.SaveChangesAsync(ct);
        return true;
    }, ct);

    private async Task<decimal> ApplyFeeExemption(StudentFeeExemptionRequest request, decimal? customAmount,
        Tv4Identity reviewer, CancellationToken ct)
    {
        var category = request.CategoryCode switch
        {
            "HOC_PHI" => "tuition", "DICH_VU" => "service", "ALL" => null,
            _ => throw new ArgumentException("Loại khoản thu trong hồ sơ không hợp lệ.")
        };
        var extension = request.PolicyType == "gia_han";
        if (extension && (category != "tuition" || request.DiscountPercentage != 0 || customAmount.HasValue))
            throw new ArgumentException("Hồ sơ gia hạn không được cấn trừ học phí.");
        if (!extension && (request.DiscountPercentage is <= 0 or > 100 || customAmount is <= 0 ||
            (customAmount.HasValue && decimal.Truncate(customAmount.Value) != customAmount.Value)))
            throw new ArgumentException("Mức miễn giảm không hợp lệ.");

        var semester = PortalFeeLedger.SemesterLabel(request.Semester);
        var keys = await PortalFeeLedger.StudentKeys(_dbContext, request.StudentId, ct);
        var query = PortalFeeLedger.Fees(_dbContext, request.AcademicYear).Where(f => keys.Contains(f.StudentId) && f.RemainingAmount > 0 &&
            (semester == "Cả năm" || f.Semester == semester) && (category == null || f.Category == category));
        var ids = await query.Select(f => f.Id).ToArrayAsync(ct);
        var session = PortalFeeLedger.Session(_dbContext, reviewer.ActorId, reviewer.SchoolId, ct);
        await PortalFeeLedger.LockCharges(session, ids);
        var legacy = await _dbContext.StudentFeeRecords.FromSqlInterpolated($"""
            SELECT * FROM public.student_fee_records WHERE id=ANY({ids}) ORDER BY id FOR UPDATE
            """).ToDictionaryAsync(f => f.Id, ct);
        var charges = await query.Where(f => ids.Contains(f.Id)).OrderBy(f => f.DueDate).ThenBy(f => f.Id).ToListAsync(ct);
        if (extension)
        {
            if (charges.Count == 0 || charges.Any(f => f.DueDate == DateTime.MaxValue))
                throw new InvalidOperationException("Không có học phí còn nợ với hạn nộp hợp lệ trong kỳ này.");
            foreach (var charge in charges)
            {
                var due = PortalFeeLedger.DueDay(charge.DueDate).AddDays(15);
                if (legacy.TryGetValue(charge.Id, out var record))
                {
                    record.DueDate = record.DueDate.AddDays(15);
                    record.UpdatedAt = DateTime.UtcNow;
                    if (record.Status == "overdue" && due >= DateTime.UtcNow.AddHours(7).Date)
                    {
                        record.Status = record.PaidAmount > 0 ? "partially_paid" : "unpaid";
                        record.StatusTextVi = record.PaidAmount > 0 ? "Đã nộp một phần" : "Chưa thanh toán";
                    }
                }
                else
                {
                    await session.Execute("""
                        UPDATE public.student_charges ch SET due_on=@due FROM public.fee_campaigns f
                        WHERE ch.id=@id AND ch.campaign_id=f.id AND f.school_id=@school
                        """, ("id", charge.Id), ("due", DateOnly.FromDateTime(due)));
                    await session.Audit("student_charges", charge.Id, "portal_extension_approved",
                        new { charge.DueDate }, new { request.Id, due });
                }
            }
            return 0;
        }

        var eligible = charges.Select(f => (Fee: f, Limit: Math.Min(f.RemainingAmount,
            Math.Max(0, decimal.Round(f.OriginalAmount * request.DiscountPercentage / 100m) - f.DiscountAmount))))
            .Where(x => x.Limit > 0).ToList();
        var maximum = eligible.Sum(x => x.Limit);
        if (maximum == 0 || customAmount > maximum)
            throw new InvalidOperationException("Mức miễn giảm vượt phần công nợ đủ điều kiện trong học kỳ và loại phí đã chọn.");

        var approved = customAmount ?? maximum;
        var remaining = approved;
        foreach (var item in eligible)
        {
            var deduction = Math.Min(remaining, item.Limit);
            if (deduction == 0) break;
            if (legacy.TryGetValue(item.Fee.Id, out var fee))
            {
                fee.DiscountAmount += deduction;
                fee.DiscountReason = "Miễn giảm theo hồ sơ đã duyệt";
                fee.FinalAmount -= deduction;
                fee.RemainingAmount -= deduction;
                if (fee.RemainingAmount == 0)
                {
                    fee.Status = "paid";
                    fee.StatusTextVi = "Đã tất toán sau miễn giảm";
                }
                fee.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                await session.Execute("""
                    UPDATE public.student_charges ch SET discount=ch.discount+@amount FROM public.fee_campaigns f
                    WHERE ch.id=@id AND ch.campaign_id=f.id AND f.school_id=@school
                    """, ("id", item.Fee.Id), ("amount", deduction));
                await session.Audit("student_charges", item.Fee.Id, "portal_exemption_approved", null, new { request.Id, deduction });
            }
            remaining -= deduction;
        }
        return approved;
    }
}
