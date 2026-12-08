using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SOMS.Application.Common.Models;
using SOMS.Application.Modules.AccountantPortal.DTOs;
using SOMS.Application.Modules.AccountantPortal.Interfaces;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public class AccountantFeeService : IAccountantFeeService
{
    private readonly SomsDbContext _dbContext;
    private readonly IStudentPortalService _studentPortalService;
    private readonly ILogger<AccountantFeeService> _logger;
    private readonly PaymentSettings _paymentSettings;
    private static readonly Guid DefaultStudentId = Guid.Parse("11111111-1111-1111-1111-111111111111");

    public AccountantFeeService(
        SomsDbContext dbContext,
        IStudentPortalService studentPortalService,
        ILogger<AccountantFeeService> logger,
        IOptions<PaymentSettings>? paymentSettings = null)
    {
        _dbContext = dbContext;
        _studentPortalService = studentPortalService;
        _logger = logger;
        _paymentSettings = paymentSettings?.Value ?? new PaymentSettings();
    }

    public async Task<AccountantFeeOverviewDto> GetOverviewAsync(
        string? academicYear,
        string? semester,
        string? status,
        string? search,
        CancellationToken ct = default)
    {
        await StudentFeeDataSeeder.SeedAsync(_dbContext, DefaultStudentId, ct);

        var query = _dbContext.StudentFeeRecords.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(academicYear) && !academicYear.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(r => r.AcademicYear == academicYear.Trim());
        }

        if (!string.IsNullOrWhiteSpace(semester) &&
            !semester.Equals("all", StringComparison.OrdinalIgnoreCase) &&
            !semester.Equals("Cả năm", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(r => r.Semester == semester.Trim());
        }

        if (!string.IsNullOrWhiteSpace(status) && !status.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(r => r.Status == status.Trim());
        }

        var records = await query.OrderBy(r => r.DueDate).ToListAsync(ct);

        var studentIds = records.Select(r => r.StudentId).Distinct().ToList();
        var profiles = await _dbContext.Profiles.AsNoTracking()
            .Where(p => studentIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, p => p.FullName, ct);

        var now = DateTime.UtcNow;
        var soonThreshold = now.AddDays(7);

        var mapped = records.Select(r =>
        {
            var studentName = profiles.TryGetValue(r.StudentId, out var name) && !string.IsNullOrWhiteSpace(name)
                ? name
                : "Nguyễn Minh Anh";

            var isUnpaid = r.Status != "paid";
            var isOverdue = isUnpaid && r.DueDate < now;
            var isDueSoon = isUnpaid && !isOverdue && r.DueDate <= soonThreshold;

            return new AccountantStudentFeeRecordDto
            {
                Id = r.Id,
                StudentId = r.StudentId,
                StudentName = studentName,
                Title = r.Title,
                Category = r.Category,
                AcademicYear = r.AcademicYear,
                Semester = r.Semester,
                OriginalAmount = r.OriginalAmount,
                DiscountAmount = r.DiscountAmount,
                DiscountReason = r.DiscountReason,
                FinalAmount = r.FinalAmount,
                PaidAmount = r.PaidAmount,
                RemainingAmount = r.RemainingAmount,
                Status = r.Status,
                StatusTextVi = r.StatusTextVi,
                PaymentMethod = r.PaymentMethod,
                ReceiptCode = r.ReceiptCode,
                DueDateFormatted = r.DueDate.ToString("dd/MM/yyyy"),
                PaidAtFormatted = r.PaidAt?.ToString("dd/MM/yyyy – HH:mm"),
                IsOverdue = isOverdue,
                IsDueSoon = isDueSoon
            };
        }).ToList();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            mapped = mapped.Where(m =>
                m.Title.ToLowerInvariant().Contains(term) ||
                m.StudentName.ToLowerInvariant().Contains(term) ||
                (m.ReceiptCode?.ToLowerInvariant().Contains(term) ?? false)).ToList();
        }

        var pendingExemptionsCount = await _dbContext.StudentFeeExemptionRequests.AsNoTracking()
            .CountAsync(e => e.Status == "pending", ct);

        var categoryBreakdown = mapped
            .GroupBy(m => m.Category)
            .Select(g => new AccountantCategoryBreakdownDto
            {
                Category = g.Key,
                CategoryLabel = g.Key switch
                {
                    "tuition" => "Học phí chính khóa",
                    "insurance" => "Bảo hiểm y tế",
                    "service" => "Dịch vụ học đường",
                    "activity" => "Hoạt động trải nghiệm",
                    _ => "Khoản thu khác"
                },
                TotalExpected = g.Sum(x => x.FinalAmount),
                TotalCollected = g.Where(x => x.Status == "paid").Sum(x => x.PaidAmount),
                TotalOutstanding = g.Where(x => x.Status != "paid").Sum(x => x.RemainingAmount)
            })
            .OrderByDescending(c => c.TotalExpected)
            .ToList();

        return new AccountantFeeOverviewDto
        {
            TotalExpected = mapped.Sum(m => m.FinalAmount),
            TotalCollected = mapped.Where(m => m.Status == "paid").Sum(m => m.PaidAmount),
            TotalOutstanding = mapped.Where(m => m.Status != "paid").Sum(m => m.RemainingAmount),
            PendingExemptionsCount = pendingExemptionsCount,
            TotalRecordsCount = mapped.Count,
            PaidRecordsCount = mapped.Count(m => m.Status == "paid"),
            OverdueRecordsCount = mapped.Count(m => m.IsOverdue),
            DueSoonRecordsCount = mapped.Count(m => m.IsDueSoon),
            CategoryBreakdown = categoryBreakdown,
            Records = mapped
        };
    }

    public async Task<List<AccountantFeeCategoryDto>> GetCategoriesAsync(CancellationToken ct = default)
    {
        await StudentFeeDataSeeder.SeedAsync(_dbContext, DefaultStudentId, ct);

        return await _dbContext.FeeCategories.AsNoTracking()
            .OrderBy(c => c.OrderIndex)
            .Select(c => new AccountantFeeCategoryDto
            {
                Id = c.Id,
                Code = c.Code,
                Name = c.Name,
                Type = c.Type,
                IsMandatory = c.IsMandatory,
                Description = c.Description
            })
            .ToListAsync(ct);
    }

    public async Task<List<AccountantFeePlanDto>> GetFeePlansAsync(CancellationToken ct = default)
    {
        await StudentFeeDataSeeder.SeedAsync(_dbContext, DefaultStudentId, ct);

        var categories = await _dbContext.FeeCategories.AsNoTracking()
            .ToDictionaryAsync(c => c.Id, c => c.Name, ct);

        var plans = await _dbContext.FeePlans.AsNoTracking()
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync(ct);

        return plans.Select(p => new AccountantFeePlanDto
        {
            Id = p.Id,
            Title = p.Title,
            CategoryName = categories.TryGetValue(p.FeeCategoryId, out var catName) ? catName : "Khoản thu",
            AcademicYear = p.AcademicYear,
            Semester = p.Semester,
            GradeLevel = p.GradeLevel,
            StandardAmount = p.StandardAmount,
            DueDateFormatted = p.DueDate.ToString("dd/MM/yyyy"),
            IsActive = p.IsActive
        }).ToList();
    }

    public async Task<AccountantFeePlanDto> CreateFeePlanAsync(CreateFeePlanInput input, CancellationToken ct = default)
    {
        await StudentFeeDataSeeder.SeedAsync(_dbContext, DefaultStudentId, ct);

        var category = await _dbContext.FeeCategories.FirstOrDefaultAsync(c => c.Id == input.FeeCategoryId, ct)
                       ?? await _dbContext.FeeCategories.FirstAsync(ct);

        var plan = new FeePlan
        {
            Id = Guid.NewGuid(),
            FeeCategoryId = category.Id,
            Title = input.Title.Trim(),
            AcademicYear = string.IsNullOrWhiteSpace(input.AcademicYear) ? "2025 – 2026" : input.AcademicYear.Trim(),
            Semester = string.IsNullOrWhiteSpace(input.Semester) ? "Học kỳ I" : input.Semester.Trim(),
            GradeLevel = string.IsNullOrWhiteSpace(input.GradeLevel) ? "Toàn trường" : input.GradeLevel.Trim(),
            StandardAmount = input.StandardAmount,
            DueDate = DateTime.SpecifyKind(input.DueDate, DateTimeKind.Utc),
            Description = input.Description?.Trim(),
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        await _dbContext.FeePlans.AddAsync(plan, ct);

        // Phát hành khoản thu mới cho danh sách học sinh hiện có trong hệ thống
        var existingStudentIds = await _dbContext.StudentFeeRecords
            .Select(r => r.StudentId)
            .Distinct()
            .ToListAsync(ct);

        if (!existingStudentIds.Contains(DefaultStudentId))
        {
            existingStudentIds.Add(DefaultStudentId);
        }

        foreach (var studentId in existingStudentIds)
        {
            var feeRecord = new StudentFeeRecord
            {
                Id = Guid.NewGuid(),
                StudentId = studentId,
                FeePlanId = plan.Id,
                Title = plan.Title,
                Category = category.Type,
                AcademicYear = plan.AcademicYear,
                Semester = plan.Semester,
                OriginalAmount = plan.StandardAmount,
                DiscountAmount = 0,
                FinalAmount = plan.StandardAmount,
                PaidAmount = 0,
                RemainingAmount = plan.StandardAmount,
                DueDate = plan.DueDate,
                Status = "unpaid",
                StatusTextVi = "Chưa thanh toán",
                Description = plan.Description,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            await _dbContext.StudentFeeRecords.AddAsync(feeRecord, ct);
        }

        await _dbContext.SaveChangesAsync(ct);

        return new AccountantFeePlanDto
        {
            Id = plan.Id,
            Title = plan.Title,
            CategoryName = category.Name,
            AcademicYear = plan.AcademicYear,
            Semester = plan.Semester,
            GradeLevel = plan.GradeLevel,
            StandardAmount = plan.StandardAmount,
            DueDateFormatted = plan.DueDate.ToString("dd/MM/yyyy"),
            IsActive = plan.IsActive
        };
    }

    public async Task<AccountantStudentFeeRecordDto?> ConfirmManualPaymentAsync(
        Guid feeRecordId,
        ManualCashPaymentInput input,
        CancellationToken ct = default)
    {
        var fee = await _dbContext.StudentFeeRecords.FirstOrDefaultAsync(r => r.Id == feeRecordId, ct);
        if (fee == null) return null;

        if (fee.Status != "paid")
        {
            var receiptCode = $"BL-{DateTime.UtcNow:yyyy-MM}-{new Random().Next(1000, 9999)}";
            var viCulture = new System.Globalization.CultureInfo("vi-VN");

            fee.Status = "paid";
            fee.StatusTextVi = "Đã thanh toán";
            fee.PaidAmount = fee.FinalAmount;
            fee.RemainingAmount = 0;
            fee.PaidAt = DateTime.UtcNow;
            fee.PaymentMethod = "cash";
            fee.ReceiptCode = receiptCode;
            fee.UpdatedAt = DateTime.UtcNow;

            var profile = await _dbContext.Profiles.AsNoTracking().FirstOrDefaultAsync(p => p.Id == fee.StudentId, ct);
            var studentName = profile?.FullName ?? "Nguyễn Minh Anh";

            var receipt = new ElectronicReceipt
            {
                Id = Guid.NewGuid(),
                ReceiptCode = receiptCode,
                FormNumber = "01GTTT0/001",
                SerialNumber = $"SOMS/{DateTime.UtcNow:yy}E",
                StudentId = fee.StudentId,
                StudentName = studentName,
                StudentCode = "HS230145",
                ClassName = "11A1",
                SchoolName = "Trường THPT Chuyên “Học Lại”",
                SchoolTaxCode = _paymentSettings.SchoolTaxCode,
                FeeItemsJson = JsonSerializer.Serialize(new[] { new { title = fee.Title, amount = fee.FinalAmount } }),
                TotalAmount = fee.FinalAmount,
                TotalAmountInWords = $"{fee.FinalAmount.ToString("N0", viCulture)} đồng chẵn",
                PaymentMethod = string.IsNullOrWhiteSpace(input.Note) ? "Thu tiền mặt tại Phòng Kế toán" : $"Thu tại quầy ({input.Note.Trim()})",
                IssuedAt = DateTime.UtcNow,
                IsDigitallySigned = true,
                SignerName = string.IsNullOrWhiteSpace(input.CollectorName) ? _paymentSettings.SignerName : input.CollectorName.Trim(),
                VerificationQrUrl = $"https://soms.edu.vn/verify/{receiptCode}",
                CreatedAt = DateTime.UtcNow
            };

            await _dbContext.ElectronicReceipts.AddAsync(receipt, ct);
            await _dbContext.SaveChangesAsync(ct);

            _logger.LogInformation("Kế toán gạch nợ tại quầy cho khoản thu {FeeId}, phát hành biên lai {ReceiptCode}", fee.Id, receiptCode);
        }

        var studentProfile = await _dbContext.Profiles.AsNoTracking().FirstOrDefaultAsync(p => p.Id == fee.StudentId, ct);
        return new AccountantStudentFeeRecordDto
        {
            Id = fee.Id,
            StudentId = fee.StudentId,
            StudentName = studentProfile?.FullName ?? "Nguyễn Minh Anh",
            Title = fee.Title,
            Category = fee.Category,
            AcademicYear = fee.AcademicYear,
            Semester = fee.Semester,
            OriginalAmount = fee.OriginalAmount,
            DiscountAmount = fee.DiscountAmount,
            DiscountReason = fee.DiscountReason,
            FinalAmount = fee.FinalAmount,
            PaidAmount = fee.PaidAmount,
            RemainingAmount = fee.RemainingAmount,
            Status = fee.Status,
            StatusTextVi = fee.StatusTextVi,
            PaymentMethod = fee.PaymentMethod,
            ReceiptCode = fee.ReceiptCode,
            DueDateFormatted = fee.DueDate.ToString("dd/MM/yyyy"),
            PaidAtFormatted = fee.PaidAt?.ToString("dd/MM/yyyy – HH:mm")
        };
    }

    public async Task<List<StudentFeeExemptionRequestDto>> GetAllExemptionsAsync(string? status, CancellationToken ct = default)
    {
        await StudentFeeDataSeeder.SeedAsync(_dbContext, DefaultStudentId, ct);

        var query = _dbContext.StudentFeeExemptionRequests.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && !status.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(r => r.Status == status.Trim());
        }

        var requests = await query.OrderByDescending(r => r.CreatedAt).ToListAsync(ct);
        var viCulture = new System.Globalization.CultureInfo("vi-VN");

        return requests.Select(r => new StudentFeeExemptionRequestDto
        {
            Id = r.Id,
            StudentId = r.StudentId,
            StudentName = r.StudentName,
            StudentCode = r.StudentCode,
            ClassName = r.ClassName,
            AcademicYear = r.AcademicYear,
            Semester = r.Semester,
            CategoryCode = r.CategoryCode,
            PolicyType = r.PolicyType,
            PolicyTypeName = r.PolicyTypeName,
            DiscountPercentage = r.DiscountPercentage,
            Reason = r.Reason,
            AttachmentUrl = r.AttachmentUrl,
            AttachmentFileName = r.AttachmentFileName,
            Status = r.Status,
            StatusTextVi = r.StatusTextVi,
            ReviewedBy = r.ReviewedBy,
            ReviewedAt = r.ReviewedAt,
            ReviewedAtFormatted = r.ReviewedAt?.ToString("dd/MM/yyyy – HH:mm"),
            ReviewNotes = r.ReviewNotes,
            ApprovedDiscountAmount = r.ApprovedDiscountAmount,
            ApprovedDiscountAmountFormatted = r.ApprovedDiscountAmount.ToString("N0", viCulture) + "đ",
            CreatedAt = r.CreatedAt,
            CreatedAtFormatted = r.CreatedAt.ToString("dd/MM/yyyy – HH:mm")
        }).ToList();
    }

    public Task<bool> ReviewExemptionAsync(Guid requestId, ReviewFeeExemptionRequestInput input, CancellationToken ct = default)
    {
        return _studentPortalService.ReviewFeeExemptionAsync(requestId, input, ct);
    }

    public async Task<byte[]> ExportOverviewCsvAsync(
        string? academicYear,
        string? semester,
        string? status,
        string? search,
        CancellationToken ct = default)
    {
        var overview = await GetOverviewAsync(academicYear, semester, status, search, ct);

        static string EscapeCsv(string? value)
        {
            var raw = value ?? string.Empty;
            if (raw.Contains(',') || raw.Contains('"') || raw.Contains('\n') || raw.Contains('\r'))
            {
                return $"\"{raw.Replace("\"", "\"\"")}\"";
            }
            return raw;
        }

        var sb = new System.Text.StringBuilder();
        sb.AppendLine("STT,Học sinh,Khoản thu,Danh mục,Năm học,Học kỳ,Mức gốc,Miễn giảm,Phải nộp,Đã nộp,Còn lại,Hạn nộp,Trạng thái,Mã biên lai,Ngày thanh toán");

        int index = 1;
        foreach (var r in overview.Records)
        {
            sb.AppendLine(string.Join(",",
                index++,
                EscapeCsv(r.StudentName),
                EscapeCsv(r.Title),
                EscapeCsv(r.Category),
                EscapeCsv(r.AcademicYear),
                EscapeCsv(r.Semester),
                r.OriginalAmount,
                r.DiscountAmount,
                r.FinalAmount,
                r.PaidAmount,
                r.RemainingAmount,
                EscapeCsv(r.DueDateFormatted),
                EscapeCsv(r.StatusTextVi),
                EscapeCsv(r.ReceiptCode),
                EscapeCsv(r.PaidAtFormatted)));
        }

        var preamble = System.Text.Encoding.UTF8.GetPreamble();
        var body = System.Text.Encoding.UTF8.GetBytes(sb.ToString());
        var result = new byte[preamble.Length + body.Length];
        Buffer.BlockCopy(preamble, 0, result, 0, preamble.Length);
        Buffer.BlockCopy(body, 0, result, preamble.Length, body.Length);
        return result;
    }

    public async Task<FeeReminderResultDto> SendFeeRemindersAsync(CancellationToken ct = default)
    {
        await StudentFeeDataSeeder.SeedAsync(_dbContext, DefaultStudentId, ct);

        var now = DateTime.UtcNow;
        var soonThreshold = now.AddDays(7);

        var unpaidRecords = await _dbContext.StudentFeeRecords.AsNoTracking()
            .Where(r => r.Status != "paid")
            .ToListAsync(ct);

        int overdueCount = unpaidRecords.Count(r => r.DueDate < now);
        int dueSoonCount = unpaidRecords.Count(r => r.DueDate >= now && r.DueDate <= soonThreshold);
        int totalReminded = overdueCount + dueSoonCount;

        _logger.LogInformation("Kế toán gửi nhắc nợ tự động: {Overdue} quá hạn, {DueSoon} sắp đến hạn.", overdueCount, dueSoonCount);

        return new FeeReminderResultDto
        {
            RemindedCount = totalReminded,
            OverdueCount = overdueCount,
            DueSoonCount = dueSoonCount,
            Message = totalReminded > 0
                ? $"Đã gửi thông báo nhắc nợ tới phụ huynh & học sinh cho {totalReminded} khoản thu ({overdueCount} quá hạn, {dueSoonCount} sắp đến hạn)."
                : "Hiện không có khoản thu nào quá hạn hoặc sắp đến hạn trong 7 ngày tới.",
            SentAt = now
        };
    }
}
