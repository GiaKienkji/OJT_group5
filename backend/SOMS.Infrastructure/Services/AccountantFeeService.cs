using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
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
    private readonly ITv4Identity _identity;
    private IQueryable<Guid> SchoolStudents => PortalFeeLedger.SchoolKeys(_dbContext, _identity.Current.SchoolId);

    public AccountantFeeService(
        SomsDbContext dbContext, IStudentPortalService studentPortalService,
        ILogger<AccountantFeeService> logger, ITv4Identity identity)
    {
        _dbContext = dbContext;
        _studentPortalService = studentPortalService;
        _logger = logger;
        _identity = identity;
    }

    public async Task<AccountantFeeOverviewDto> GetOverviewAsync(
        string? academicYear,
        string? semester,
        string? status,
        string? search,
        CancellationToken ct = default)
    {
        var year = string.Equals(academicYear, "all", StringComparison.OrdinalIgnoreCase) ? null : academicYear;
        var query = PortalFeeLedger.Fees(_dbContext, year).Where(r => SchoolStudents.Contains(r.StudentId));

        if (!string.IsNullOrWhiteSpace(semester) &&
            !semester.Equals("all", StringComparison.OrdinalIgnoreCase) &&
            !semester.Equals("Cả năm", StringComparison.OrdinalIgnoreCase))
        {
            var period = PortalFeeLedger.SemesterLabel(semester);
            query = query.Where(r => r.Semester == period || r.Semester == "Cả năm");
        }

        if (!string.IsNullOrWhiteSpace(status) && !status.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(r => r.Status == status.Trim());
        }

        var records = await query.OrderBy(r => r.DueDate).ToListAsync(ct);

        
        var schoolId = _identity.Current.SchoolId;
        var profiles = await _dbContext.Database.SqlQuery<StudentName>($"""
            SELECT id AS "Id",full_name AS "Name",student_code AS "Code" FROM public.students WHERE school_id={schoolId}
            UNION SELECT user_id,full_name,student_code FROM public.students WHERE school_id={schoolId} AND user_id IS NOT NULL
            """).ToDictionaryAsync(p => p.Id, ct);

        var now = DateTime.UtcNow.AddHours(7).Date;
        var soonThreshold = now.AddDays(7);

        var mapped = records.Select(r =>
        {
            profiles.TryGetValue(r.StudentId, out var profile);

            var isUnpaid = r.Status != "paid";
            var isOverdue = isUnpaid && PortalFeeLedger.DueDay(r.DueDate) < now;
            var isDueSoon = isUnpaid && !isOverdue && PortalFeeLedger.DueDay(r.DueDate) <= soonThreshold;

            return new AccountantStudentFeeRecordDto
            {
                Id = r.Id,
                StudentId = r.StudentId,
                StudentName = profile?.Name ?? "Chưa xác định",
                StudentCode = profile?.Code ?? "",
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
                DueDateFormatted = PortalFeeLedger.FormatDue(r.DueDate),
                PaidAtFormatted = r.PaidAt?.AddHours(7).ToString("dd/MM/yyyy – HH:mm"),
                IsOverdue = isOverdue,
                IsDueSoon = isDueSoon
            };
        }).ToList();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            mapped = mapped.Where(m =>
                m.Title.ToLowerInvariant().Contains(term) ||
                m.StudentCode.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                m.StudentName.ToLowerInvariant().Contains(term) ||
                (m.ReceiptCode?.ToLowerInvariant().Contains(term) ?? false)).ToList();
        }

        var pendingExemptionsCount = await _dbContext.StudentFeeExemptionRequests.AsNoTracking()
            .CountAsync(e => e.Status == "pending" && SchoolStudents.Contains(e.StudentId), ct);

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
                TotalCollected = g.Sum(x => x.PaidAmount),
                TotalOutstanding = g.Where(x => x.Status != "paid").Sum(x => x.RemainingAmount)
            })
            .OrderByDescending(c => c.TotalExpected)
            .ToList();

        return new AccountantFeeOverviewDto
        {
            TotalExpected = mapped.Sum(m => m.FinalAmount),
            TotalCollected = mapped.Sum(m => m.PaidAmount),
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

    private sealed record StudentName(Guid Id, string Name, string Code);

    public async Task<List<AccountantFeeCategoryDto>> GetCategoriesAsync(CancellationToken ct = default)
    {
        return await _dbContext.FeeCategories.AsNoTracking()
            .Where(c => c.SchoolId == null || c.SchoolId == _identity.Current.SchoolId)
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
        var categories = await _dbContext.FeeCategories.AsNoTracking()
            .ToDictionaryAsync(c => c.Id, c => c.Name, ct);

        var plans = await _dbContext.FeePlans.AsNoTracking().Where(p => p.SchoolId == _identity.Current.SchoolId)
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

    public Task<AccountantFeePlanDto> CreateFeePlanAsync(CreateFeePlanInput input, CancellationToken ct = default)
    {
        if (input.StandardAmount <= 0 || decimal.Truncate(input.StandardAmount) != input.StandardAmount ||
            input.StandardAmount > 999999999999m || input.Title.Trim().Length > 200)
            throw new ArgumentException("Tên khoản thu hoặc số tiền VND không hợp lệ.");

        return PortalFeeLedger.Write(_dbContext, async () =>
        {
            var (actor, school) = _identity.Current;
            var session = PortalFeeLedger.Session(_dbContext, actor, school, ct);
            var category = await _dbContext.FeeCategories.AsNoTracking()
                .SingleOrDefaultAsync(c => c.Id == input.FeeCategoryId && (c.SchoolId == null || c.SchoolId == school), ct)
                ?? throw new KeyNotFoundException("Không tìm thấy danh mục khoản thu.");
            var year = await session.One("""
                SELECT id,name FROM public.academic_years
                WHERE school_id=@school AND regexp_replace(name,'[^0-9]','','g')=@year
                """, ("year", PortalFeeLedger.YearKey(input.AcademicYear)));
            var semesterLabel = PortalFeeLedger.SemesterLabel(input.Semester);
            var yearId = year.Get<Guid>("id");
            Guid? semester = semesterLabel == "Cả năm" ? null : (await session.One(
                "SELECT id FROM public.semesters WHERE academic_year_id=@year AND ordinal=@ordinal",
                ("year", yearId), ("ordinal", semesterLabel == "Học kỳ I" ? 1 : 2))).Get<Guid>("id");
            var gradeLabel = string.IsNullOrWhiteSpace(input.GradeLevel) ? "Toàn trường" : input.GradeLevel.Trim();
            int? grade = null;
            if (gradeLabel != "Toàn trường")
            {
                if (!int.TryParse(gradeLabel.Replace("Khối ", ""), out var number) || number is < 1 or > 12)
                    throw new ArgumentException("Khối lớp không hợp lệ.");
                grade = number;
            }
            var students = await session.Query("""
                SELECT DISTINCT ON (st.id) st.id,cl.id AS class_id FROM public.students st
                JOIN public.class_enrollments e ON e.student_id=st.id AND e.status='active'
                JOIN public.classes cl ON cl.id=e.class_id AND cl.school_id=@school AND cl.academic_year_id=@year
                JOIN public.grade_levels g ON g.id=cl.grade_level_id AND g.school_id=@school
                WHERE st.school_id=@school AND st.status='enrolled' AND (@grade::integer IS NULL OR g.grade_number=@grade)
                ORDER BY st.id,e.enrolled_on DESC,cl.id
                """, ("year", yearId), ("grade", grade));
            if (students.Count == 0) throw new InvalidOperationException("Không có học sinh thuộc phạm vi khoản thu.");

            await session.Execute("""
                INSERT INTO public.fee_types(id,school_id,code,name) VALUES(@id,@school,@code,@name)
                ON CONFLICT(school_id,code) DO NOTHING
                """, ("id", Guid.NewGuid()), ("code", category.Code), ("name", category.Name));
            var feeType = (await session.One("SELECT id FROM public.fee_types WHERE school_id=@school AND code=@code AND is_active",
                ("code", category.Code))).Get<Guid>("id");
            var plan = new FeePlan
            {
                Id = Guid.NewGuid(), SchoolId = school, FeeCategoryId = category.Id, Title = input.Title.Trim(),
                AcademicYear = year.Text("name")!, Semester = semesterLabel, GradeLevel = gradeLabel,
                StandardAmount = input.StandardAmount, DueDate = DateTime.SpecifyKind(input.DueDate, DateTimeKind.Utc),
                Description = input.Description?.Trim()
            };
            var due = DateOnly.FromDateTime(plan.DueDate);
            await session.Execute("""
                INSERT INTO public.fee_campaigns(id,school_id,academic_year_id,name,due_on,status)
                VALUES(@id,@school,@year,@name,@due,'issued');
                INSERT INTO tv4.campaign_details(campaign_id,school_id,semester_id) VALUES(@id,@school,@semester);
                """, ("id", plan.Id), ("year", yearId), ("name", plan.Title), ("due", due), ("semester", semester));
            foreach (var student in students)
            {
                var id = Guid.NewGuid();
                await session.Execute("""
                    INSERT INTO public.student_charges(id,campaign_id,student_id,fee_type_id,amount,discount,due_on,note)
                    VALUES(@id,@campaign,@student,@type,@amount,0,@due,@note);
                    INSERT INTO tv4.charge_details(charge_id,school_id,class_id) VALUES(@id,@school,@class);
                    """, ("id", id), ("campaign", plan.Id), ("student", student.Get<Guid>("id")), ("type", feeType),
                    ("amount", plan.StandardAmount), ("due", due), ("note", plan.Description), ("class", student.Get<Guid>("class_id")));
            }
            await session.Audit("fee_campaigns", plan.Id, "assigned", null, new { StudentCount = students.Count });
            _dbContext.FeePlans.Add(plan);
            await _dbContext.SaveChangesAsync(ct);
            return new AccountantFeePlanDto
            {
                Id = plan.Id, Title = plan.Title, CategoryName = category.Name, AcademicYear = plan.AcademicYear,
                Semester = plan.Semester, GradeLevel = plan.GradeLevel, StandardAmount = plan.StandardAmount,
                DueDateFormatted = plan.DueDate.ToString("dd/MM/yyyy"), IsActive = true
            };
        }, ct);
    }

    public Task<AccountantStudentFeeRecordDto?> ConfirmManualPaymentAsync(Guid feeRecordId, ManualCashPaymentInput input,
        CancellationToken ct = default) => PortalFeeLedger.Write<AccountantStudentFeeRecordDto?>(_dbContext, async () =>
    {
        var (actor, school) = _identity.Current;
        var session = PortalFeeLedger.Session(_dbContext, actor, school, ct);
        await PortalFeeLedger.LockCharges(session, [feeRecordId]);
        var fee = await PortalFeeLedger.Fees(_dbContext)
            .SingleOrDefaultAsync(r => r.Id == feeRecordId && SchoolStudents.Contains(r.StudentId), ct);
        if (fee is null) return null;
        var student = await PortalFeeLedger.Student(session, fee.StudentId);
        if (fee.RemainingAmount > 0)
        {
            if (await session.Exists("""
                SELECT 1 FROM public.student_charges ch JOIN public.fee_campaigns f ON f.id=ch.campaign_id
                WHERE ch.id=@id AND f.school_id=@school
                """, ("id", fee.Id)))
            {
                await PortalFeeLedger.Settle(session, student.Get<Guid>("id"), Guid.NewGuid(), "cash",
                    "CASH-" + Guid.NewGuid().ToString("N"), [fee]);
            }
            else
            {
                var legacy = await _dbContext.StudentFeeRecords.FromSqlInterpolated(
                    $"SELECT * FROM public.student_fee_records WHERE id={fee.Id} FOR UPDATE").SingleAsync(ct);
                if (legacy.RemainingAmount > 0)
                {
                    _dbContext.ElectronicReceipts.Add(PortalFeeLedger.CreateLegacyReceipt(student, null, "Tiền mặt", [legacy]));
                    await _dbContext.SaveChangesAsync(ct);
                }
            }
            fee = await PortalFeeLedger.Fees(_dbContext).SingleAsync(r => r.Id == feeRecordId, ct);
        }
        return new AccountantStudentFeeRecordDto
        {
            Id = fee.Id, StudentId = fee.StudentId, StudentName = student.Text("full_name")!,
            Title = fee.Title, Category = fee.Category, AcademicYear = fee.AcademicYear, Semester = fee.Semester,
            OriginalAmount = fee.OriginalAmount, DiscountAmount = fee.DiscountAmount, DiscountReason = fee.DiscountReason,
            FinalAmount = fee.FinalAmount, PaidAmount = fee.PaidAmount, RemainingAmount = fee.RemainingAmount,
            Status = fee.Status, StatusTextVi = fee.StatusTextVi, PaymentMethod = fee.PaymentMethod, ReceiptCode = fee.ReceiptCode,
            DueDateFormatted = PortalFeeLedger.FormatDue(fee.DueDate), PaidAtFormatted = fee.PaidAt?.AddHours(7).ToString("dd/MM/yyyy – HH:mm")
        };
    }, ct);

    public async Task<List<StudentFeeExemptionRequestDto>> GetAllExemptionsAsync(string? status, CancellationToken ct = default)
    {
        var query = _dbContext.StudentFeeExemptionRequests.AsNoTracking().Where(r => SchoolStudents.Contains(r.StudentId));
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
        return _studentPortalService.ReviewFeeExemptionAsync(requestId, input, _identity.Current, ct);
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
        var now = DateTime.UtcNow.AddHours(7).Date;
        var soonThreshold = now.AddDays(7);

        var unpaidRecords = await PortalFeeLedger.Fees(_dbContext)
            .Where(r => r.RemainingAmount > 0 && SchoolStudents.Contains(r.StudentId))
            .ToListAsync(ct);

        int overdueCount = unpaidRecords.Count(r => PortalFeeLedger.DueDay(r.DueDate) < now);
        int dueSoonCount = unpaidRecords.Count(r => PortalFeeLedger.DueDay(r.DueDate) >= now && PortalFeeLedger.DueDay(r.DueDate) <= soonThreshold);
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
