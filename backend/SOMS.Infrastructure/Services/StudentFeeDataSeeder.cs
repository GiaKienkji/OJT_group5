using System.Data;
using Microsoft.EntityFrameworkCore;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public static class StudentFeeDataSeeder
{
    private static bool _tablesEnsured = false;
    private static readonly object _syncLock = new();

    public static async Task SeedAsync(SomsDbContext db, Guid studentId, CancellationToken ct = default)
    {
        // 0. Tạo bảng trong Supabase PostgreSQL nếu chưa có
        await EnsureTablesExistAsync(db, ct);

        // 1. Seed Fee Categories nếu chưa có
        if (!await db.FeeCategories.AnyAsync(ct))
        {
            var categories = new List<FeeCategory>
            {
                new()
                {
                    Id = Guid.Parse("10000000-0000-0000-0000-000000000001"),
                    Code = "BHYT",
                    Name = "Bảo hiểm y tế",
                    Type = "insurance",
                    IsMandatory = true,
                    Description = "Bảo hiểm y tế học sinh bắt buộc theo quy định Luật BHYT và BHXH Việt Nam.",
                    OrderIndex = 1
                },
                new()
                {
                    Id = Guid.Parse("10000000-0000-0000-0000-000000000002"),
                    Code = "DICH_VU",
                    Name = "Khoản dịch vụ theo quy định",
                    Type = "service",
                    IsMandatory = true,
                    Description = "Học phẩm kiểm tra định kỳ, ứng dụng sổ liên lạc điện tử SOMS và vệ sinh môi trường học đường.",
                    OrderIndex = 2
                },
                new()
                {
                    Id = Guid.Parse("10000000-0000-0000-0000-000000000003"),
                    Code = "TRAI_NGHIEM",
                    Name = "Hoạt động trải nghiệm, hướng nghiệp",
                    Type = "activity",
                    IsMandatory = false,
                    Description = "Kinh phí chương trình trải nghiệm thực tế và tư vấn hướng nghiệp tại các trường đại học, doanh nghiệp.",
                    OrderIndex = 3
                },
                new()
                {
                    Id = Guid.Parse("10000000-0000-0000-0000-000000000004"),
                    Code = "HOC_PHI",
                    Name = "Học phí chính khóa",
                    Type = "tuition",
                    IsMandatory = true,
                    Description = "Học phí chính khóa THPT công lập theo Nghị quyết Hội đồng nhân dân TP. Hà Nội.",
                    OrderIndex = 4
                }
            };

            await db.FeeCategories.AddRangeAsync(categories, ct);
            await db.SaveChangesAsync(ct);
        }

        // 2. Seed Fee Plans nếu chưa có
        if (!await db.FeePlans.AnyAsync(ct))
        {
            var catBhyt = await db.FeeCategories.FirstAsync(c => c.Code == "BHYT", ct);
            var catDichVu = await db.FeeCategories.FirstAsync(c => c.Code == "DICH_VU", ct);
            var catTraiNghiem = await db.FeeCategories.FirstAsync(c => c.Code == "TRAI_NGHIEM", ct);
            var catHocPhi = await db.FeeCategories.FirstAsync(c => c.Code == "HOC_PHI", ct);

            var plans = new List<FeePlan>
            {
                // 2025 – 2026 HKI (Khối 11)
                new()
                {
                    Id = Guid.Parse("20000000-0000-0000-0000-000000000001"),
                    FeeCategoryId = catBhyt.Id,
                    Title = "Bảo hiểm y tế",
                    AcademicYear = "2025 – 2026",
                    Semester = "Học kỳ I",
                    GradeLevel = "Khối 11",
                    StandardAmount = 850000,
                    DueDate = new DateTime(2025, 10, 15, 23, 59, 59, DateTimeKind.Utc),
                    Description = "Bảo hiểm y tế học sinh bắt buộc 12 tháng năm học 2025 – 2026 theo quy định của BHXH Việt Nam."
                },
                new()
                {
                    Id = Guid.Parse("20000000-0000-0000-0000-000000000002"),
                    FeeCategoryId = catDichVu.Id,
                    Title = "Khoản dịch vụ theo quy định",
                    AcademicYear = "2025 – 2026",
                    Semester = "Học kỳ I",
                    GradeLevel = "Khối 11",
                    StandardAmount = 10000,
                    DueDate = new DateTime(2025, 11, 20, 23, 59, 59, DateTimeKind.Utc),
                    Description = "Học phẩm kiểm tra định kỳ, ứng dụng sổ liên lạc điện tử SOMS và vệ sinh môi trường học đường HKI."
                },
                new()
                {
                    Id = Guid.Parse("20000000-0000-0000-0000-000000000003"),
                    FeeCategoryId = catTraiNghiem.Id,
                    Title = "Hoạt động trải nghiệm, hướng nghiệp",
                    AcademicYear = "2025 – 2026",
                    Semester = "Học kỳ I",
                    GradeLevel = "Khối 11",
                    StandardAmount = 200000,
                    DueDate = new DateTime(2025, 11, 30, 23, 59, 59, DateTimeKind.Utc),
                    Description = "Kinh phí tổ chức chương trình trải nghiệm thực tế và tư vấn hướng nghiệp Khối 11 tại Trung tâm Khởi nghiệp."
                },

                // 2025 – 2026 HKII
                new()
                {
                    Id = Guid.Parse("20000000-0000-0000-0000-000000000004"),
                    FeeCategoryId = catHocPhi.Id,
                    Title = "Học phí chính khóa HKII",
                    AcademicYear = "2025 – 2026",
                    Semester = "Học kỳ II",
                    GradeLevel = "Khối 11",
                    StandardAmount = 1800000,
                    DueDate = new DateTime(2026, 2, 15, 23, 59, 59, DateTimeKind.Utc),
                    Description = "Học phí chính khóa học kỳ II năm học 2025 – 2026 khối THPT công lập."
                },
                new()
                {
                    Id = Guid.Parse("20000000-0000-0000-0000-000000000005"),
                    FeeCategoryId = catDichVu.Id,
                    Title = "Học phẩm chuyên đề HKII",
                    AcademicYear = "2025 – 2026",
                    Semester = "Học kỳ II",
                    GradeLevel = "Khối 11",
                    StandardAmount = 250000,
                    DueDate = new DateTime(2026, 2, 25, 23, 59, 59, DateTimeKind.Utc),
                    Description = "Tài liệu học tập và học cụ chuyên đề nâng cao học kỳ II."
                },

                // 2024 – 2025 Cả năm (Khối 10)
                new()
                {
                    Id = Guid.Parse("20000000-0000-0000-0000-000000000006"),
                    FeeCategoryId = catHocPhi.Id,
                    Title = "Học phí toàn phần năm học 2024 – 2025",
                    AcademicYear = "2024 – 2025",
                    Semester = "Cả năm",
                    GradeLevel = "Khối 10",
                    StandardAmount = 2450000,
                    DueDate = new DateTime(2024, 10, 15, 23, 59, 59, DateTimeKind.Utc),
                    Description = "Toàn bộ các khoản học phí và dịch vụ lớp 10 năm học 2024 – 2025."
                }
            };

            await db.FeePlans.AddRangeAsync(plans, ct);
            await db.SaveChangesAsync(ct);
        }

        var isDefaultStudent = studentId == Guid.Parse("11111111-1111-1111-1111-111111111111");
        var studentSuffix = studentId.ToString("N")[..4].ToUpperInvariant();
        var receiptCode1 = isDefaultStudent ? "BL-2025-10-8542" : $"BL-2025-10-{studentSuffix}1";
        var receiptCode2 = isDefaultStudent ? "BL-2024-09-1123" : $"BL-2024-09-{studentSuffix}2";
        var studentProfile = await db.Profiles.AsNoTracking().FirstOrDefaultAsync(p => p.Id == studentId, ct);
        var resolvedStudentName = !string.IsNullOrWhiteSpace(studentProfile?.FullName)
            ? studentProfile.FullName
            : "Nguyễn Minh Anh";
        var resolvedStudentCode = isDefaultStudent ? "HS230145" : $"HS{studentSuffix}";

        // 3. Seed StudentFeeRecord cho học sinh
        bool hasRecords = await db.StudentFeeRecords.AnyAsync(r => r.StudentId == studentId, ct);
        if (!hasRecords)
        {
            var plan1 = await db.FeePlans.FirstOrDefaultAsync(p => p.Id == Guid.Parse("20000000-0000-0000-0000-000000000001"), ct);
            var plan2 = await db.FeePlans.FirstOrDefaultAsync(p => p.Id == Guid.Parse("20000000-0000-0000-0000-000000000002"), ct);
            var plan3 = await db.FeePlans.FirstOrDefaultAsync(p => p.Id == Guid.Parse("20000000-0000-0000-0000-000000000003"), ct);
            var plan4 = await db.FeePlans.FirstOrDefaultAsync(p => p.Id == Guid.Parse("20000000-0000-0000-0000-000000000004"), ct);
            var plan5 = await db.FeePlans.FirstOrDefaultAsync(p => p.Id == Guid.Parse("20000000-0000-0000-0000-000000000005"), ct);
            var plan6 = await db.FeePlans.FirstOrDefaultAsync(p => p.Id == Guid.Parse("20000000-0000-0000-0000-000000000006"), ct);

            if (plan1 != null && plan2 != null && plan3 != null && plan4 != null && plan5 != null && plan6 != null)
            {
                var studentRecords = new List<StudentFeeRecord>
                {
                    // 2025 – 2026 HKI: BHYT đã nộp
                    new()
                    {
                        Id = isDefaultStudent ? Guid.Parse("fee00001-0000-0000-0000-000000000001") : Guid.NewGuid(),
                        StudentId = studentId,
                        FeePlanId = plan1.Id,
                        Title = plan1.Title,
                        Category = "insurance",
                        AcademicYear = "2025 – 2026",
                        Semester = "Học kỳ I",
                        OriginalAmount = 850000,
                        DiscountAmount = 0,
                        FinalAmount = 850000,
                        PaidAmount = 850000,
                        RemainingAmount = 0,
                        DueDate = plan1.DueDate,
                        Status = "paid",
                        StatusTextVi = "Đã thanh toán",
                        ReceiptCode = receiptCode1,
                        PaidAt = new DateTime(2025, 10, 14, 9, 30, 0, DateTimeKind.Utc),
                        PaymentMethod = "vietqr",
                        Description = plan1.Description
                    },

                    // 2025 – 2026 HKI: Dịch vụ chưa nộp (10.000đ phục vụ test thanh toán thật)
                    new()
                    {
                        Id = isDefaultStudent ? Guid.Parse("fee00002-0000-0000-0000-000000000002") : Guid.NewGuid(),
                        StudentId = studentId,
                        FeePlanId = plan2.Id,
                        Title = plan2.Title,
                        Category = "service",
                        AcademicYear = "2025 – 2026",
                        Semester = "Học kỳ I",
                        OriginalAmount = 10000,
                        DiscountAmount = 0,
                        FinalAmount = 10000,
                        PaidAmount = 0,
                        RemainingAmount = 10000,
                        DueDate = plan2.DueDate,
                        Status = "unpaid",
                        StatusTextVi = "Chưa thanh toán",
                        Description = plan2.Description
                    },

                    // 2025 – 2026 HKI: Hoạt động trải nghiệm chưa đến hạn
                    new()
                    {
                        Id = isDefaultStudent ? Guid.Parse("fee00003-0000-0000-0000-000000000003") : Guid.NewGuid(),
                        StudentId = studentId,
                        FeePlanId = plan3.Id,
                        Title = plan3.Title,
                        Category = "activity",
                        AcademicYear = "2025 – 2026",
                        Semester = "Học kỳ I",
                        OriginalAmount = 200000,
                        DiscountAmount = 0,
                        FinalAmount = 200000,
                        PaidAmount = 0,
                        RemainingAmount = 200000,
                        DueDate = plan3.DueDate,
                        Status = "pending",
                        StatusTextVi = "Chưa đến hạn",
                        Description = plan3.Description
                    },

                    // 2025 – 2026 HKII: Học phí chính khóa
                    new()
                    {
                        Id = isDefaultStudent ? Guid.Parse("fee00004-0000-0000-0000-000000000004") : Guid.NewGuid(),
                        StudentId = studentId,
                        FeePlanId = plan4.Id,
                        Title = plan4.Title,
                        Category = "tuition",
                        AcademicYear = "2025 – 2026",
                        Semester = "Học kỳ II",
                        OriginalAmount = 1800000,
                        DiscountAmount = 0,
                        FinalAmount = 1800000,
                        PaidAmount = 0,
                        RemainingAmount = 1800000,
                        DueDate = plan4.DueDate,
                        Status = "unpaid",
                        StatusTextVi = "Chưa thanh toán",
                        Description = plan4.Description
                    },

                    // 2025 – 2026 HKII: Học phẩm chuyên đề
                    new()
                    {
                        Id = isDefaultStudent ? Guid.Parse("fee00005-0000-0000-0000-000000000005") : Guid.NewGuid(),
                        StudentId = studentId,
                        FeePlanId = plan5.Id,
                        Title = plan5.Title,
                        Category = "service",
                        AcademicYear = "2025 – 2026",
                        Semester = "Học kỳ II",
                        OriginalAmount = 250000,
                        DiscountAmount = 0,
                        FinalAmount = 250000,
                        PaidAmount = 0,
                        RemainingAmount = 250000,
                        DueDate = plan5.DueDate,
                        Status = "pending",
                        StatusTextVi = "Chưa đến hạn",
                        Description = plan5.Description
                    },

                    // 2024 – 2025: Học phí toàn phần đã thanh toán
                    new()
                    {
                        Id = isDefaultStudent ? Guid.Parse("fee00010-0000-0000-0000-000000000010") : Guid.NewGuid(),
                        StudentId = studentId,
                        FeePlanId = plan6.Id,
                        Title = plan6.Title,
                        Category = "tuition",
                        AcademicYear = "2024 – 2025",
                        Semester = "Cả năm",
                        OriginalAmount = 2450000,
                        DiscountAmount = 0,
                        FinalAmount = 2450000,
                        PaidAmount = 2450000,
                        RemainingAmount = 0,
                        DueDate = plan6.DueDate,
                        Status = "paid",
                        StatusTextVi = "Đã thanh toán",
                        ReceiptCode = receiptCode2,
                        PaidAt = new DateTime(2024, 10, 12, 14, 15, 0, DateTimeKind.Utc),
                        PaymentMethod = "vietqr",
                        Description = plan6.Description
                    }
                };

                await db.StudentFeeRecords.AddRangeAsync(studentRecords, ct);
                await db.SaveChangesAsync(ct);
            }
        }
        else
        {
            // Cập nhật khoản "Khoản dịch vụ theo quy định" chưa thanh toán từ 350.000đ xuống 10.000đ để test PayOS
            var testFeePlanId = Guid.Parse("20000000-0000-0000-0000-000000000002");
            var existingTestFee = await db.StudentFeeRecords.FirstOrDefaultAsync(
                r => r.StudentId == studentId &&
                     r.FeePlanId == testFeePlanId &&
                     r.Status != "paid" &&
                     r.FinalAmount == 350000,
                ct);
            if (existingTestFee != null)
            {
                existingTestFee.OriginalAmount = 10000;
                existingTestFee.FinalAmount = 10000;
                existingTestFee.RemainingAmount = 10000;
                existingTestFee.UpdatedAt = DateTime.UtcNow;
                await db.SaveChangesAsync(ct);
            }
        }

        // 4. Seed ElectronicReceipt nếu chưa có
        if (!await db.ElectronicReceipts.AnyAsync(r => r.StudentId == studentId, ct))
        {
            var receipts = new List<ElectronicReceipt>
            {
                new()
                {
                    Id = isDefaultStudent ? Guid.Parse("30000000-0000-0000-0000-000000000001") : Guid.NewGuid(),
                    ReceiptCode = receiptCode1,
                    FormNumber = "01GTTT0/001",
                    SerialNumber = "SOMS/25E",
                    StudentId = studentId,
                    StudentName = resolvedStudentName,
                    StudentCode = resolvedStudentCode,
                    ClassName = "11A1",
                    SchoolName = "Trường THPT Chuyên “Học Lại”",
                    SchoolTaxCode = "010048293",
                    FeeItemsJson = "[{\"title\":\"Bảo hiểm y tế\",\"amount\":850000}]",
                    TotalAmount = 850000,
                    TotalAmountInWords = "Tám trăm năm mươi nghìn đồng chẵn",
                    PaymentMethod = "Chuyển khoản QR Napas 24/7 (Vietcombank)",
                    IssuedAt = new DateTime(2025, 10, 14, 9, 30, 0, DateTimeKind.Utc),
                    IsDigitallySigned = true,
                    SignerName = "Phòng Kế toán – Trường THPT Chuyên “Học Lại”",
                    VerificationQrUrl = $"https://soms.edu.vn/verify/{receiptCode1}"
                },
                new()
                {
                    Id = isDefaultStudent ? Guid.Parse("30000000-0000-0000-0000-000000000002") : Guid.NewGuid(),
                    ReceiptCode = receiptCode2,
                    FormNumber = "01GTTT0/001",
                    SerialNumber = "SOMS/24E",
                    StudentId = studentId,
                    StudentName = resolvedStudentName,
                    StudentCode = resolvedStudentCode,
                    ClassName = "10A1",
                    SchoolName = "Trường THPT Chuyên “Học Lại”",
                    SchoolTaxCode = "010048293",
                    FeeItemsJson = "[{\"title\":\"Học phí toàn phần năm học 2024 – 2025\",\"amount\":2450000}]",
                    TotalAmount = 2450000,
                    TotalAmountInWords = "Hai triệu bốn trăm năm mươi nghìn đồng chẵn",
                    PaymentMethod = "Chuyển khoản QR Napas 24/7 (Vietcombank)",
                    IssuedAt = new DateTime(2024, 10, 12, 14, 15, 0, DateTimeKind.Utc),
                    IsDigitallySigned = true,
                    SignerName = "Phòng Kế toán – Trường THPT Chuyên “Học Lại”",
                    VerificationQrUrl = $"https://soms.edu.vn/verify/{receiptCode2}"
                }
            };

            await db.ElectronicReceipts.AddRangeAsync(receipts, ct);
            await db.SaveChangesAsync(ct);
        }

        // 5. Seed hồ sơ miễn giảm mẫu nếu chưa có
        if (!await db.StudentFeeExemptionRequests.AnyAsync(r => r.StudentId == studentId, ct))
        {
            var exemption = new StudentFeeExemptionRequest
            {
                Id = isDefaultStudent ? Guid.Parse("40000000-0000-0000-0000-000000000001") : Guid.NewGuid(),
                StudentId = studentId,
                StudentName = resolvedStudentName,
                StudentCode = resolvedStudentCode,
                ClassName = "11A1",
                AcademicYear = "2025 – 2026",
                Semester = "Học kỳ I",
                CategoryCode = "HOC_PHI",
                PolicyType = "mien_100",
                PolicyTypeName = "Miễn 100% học phí (Con liệt sĩ, con thương binh nặng, khuyết tật)",
                DiscountPercentage = 100,
                Reason = "Đối tượng gia đình người có công với cách mạng - Con thương binh 1/4 theo Khoản 1 Điều 15 Nghị định 81/2021/NĐ-CP.",
                AttachmentFileName = "Giay_xac_nhan_con_thuong_binh_2025.pdf",
                AttachmentUrl = "https://soms.edu.vn/storage/exemptions/HS230145_minh_chung.pdf",
                Status = "approved",
                StatusTextVi = "Đã phê duyệt miễn giảm 100%",
                ReviewedBy = "Nguyễn Văn Tuấn (Kế toán trưởng)",
                ReviewedAt = new DateTime(2025, 9, 10, 8, 30, 0, DateTimeKind.Utc),
                ReviewNotes = "Hồ sơ đầy đủ thẻ thương binh và giấy xác nhận phòng LĐ-TB&XH quận Cầu Giấy. Chấp thuận miễn giảm 100% học phí chính khóa.",
                ApprovedDiscountAmount = 1500000,
                CreatedAt = new DateTime(2025, 9, 5, 14, 0, 0, DateTimeKind.Utc)
            };

            await db.StudentFeeExemptionRequests.AddAsync(exemption, ct);
            await db.SaveChangesAsync(ct);
        }
    }

    private static async Task EnsureTablesExistAsync(SomsDbContext db, CancellationToken ct)
    {
        if (_tablesEnsured) return;

        lock (_syncLock)
        {
            if (_tablesEnsured) return;
        }

        try
        {
            var conn = db.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open)
            {
                await conn.OpenAsync(ct);
            }

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.fee_categories (
                    id UUID PRIMARY KEY,
                    school_id UUID,
                    code VARCHAR(50) NOT NULL,
                    name VARCHAR(150) NOT NULL,
                    type VARCHAR(50) NOT NULL DEFAULT 'service',
                    is_mandatory BOOLEAN NOT NULL DEFAULT true,
                    description TEXT,
                    order_index INT NOT NULL DEFAULT 0,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.fee_plans (
                    id UUID PRIMARY KEY,
                    school_id UUID,
                    fee_category_id UUID NOT NULL REFERENCES public.fee_categories(id) ON DELETE RESTRICT,
                    title VARCHAR(200) NOT NULL,
                    academic_year VARCHAR(50) NOT NULL,
                    semester VARCHAR(50) NOT NULL,
                    grade_level VARCHAR(50) NOT NULL DEFAULT 'Toàn trường',
                    standard_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
                    due_date TIMESTAMPTZ NOT NULL,
                    start_date TIMESTAMPTZ,
                    description TEXT,
                    is_active BOOLEAN NOT NULL DEFAULT true,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.student_fee_records (
                    id UUID PRIMARY KEY,
                    student_id UUID NOT NULL,
                    fee_plan_id UUID NOT NULL REFERENCES public.fee_plans(id) ON DELETE RESTRICT,
                    title VARCHAR(200) NOT NULL,
                    category VARCHAR(50) NOT NULL DEFAULT 'service',
                    academic_year VARCHAR(50) NOT NULL,
                    semester VARCHAR(50) NOT NULL,
                    original_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
                    discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
                    discount_reason VARCHAR(250),
                    final_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
                    paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
                    remaining_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
                    due_date TIMESTAMPTZ NOT NULL,
                    status VARCHAR(30) NOT NULL DEFAULT 'unpaid',
                    status_text_vi VARCHAR(50) NOT NULL DEFAULT 'Chưa thanh toán',
                    receipt_code VARCHAR(50),
                    paid_at TIMESTAMPTZ,
                    payment_method VARCHAR(50),
                    description TEXT,
                    notes TEXT,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.payment_transactions (
                    id UUID PRIMARY KEY,
                    transaction_code VARCHAR(50) NOT NULL,
                    order_code BIGINT NOT NULL,
                    student_id UUID NOT NULL,
                    student_fee_record_id UUID,
                    fee_record_ids_json TEXT,
                    amount NUMERIC(14,2) NOT NULL DEFAULT 0,
                    payment_method VARCHAR(50) NOT NULL DEFAULT 'vietqr',
                    status VARCHAR(30) NOT NULL DEFAULT 'pending',
                    provider VARCHAR(50) NOT NULL DEFAULT 'vietqr',
                    provider_transaction_id VARCHAR(100),
                    bank_account VARCHAR(50),
                    bank_name VARCHAR(100),
                    transfer_content VARCHAR(250) NOT NULL,
                    qr_code_url TEXT,
                    paid_at TIMESTAMPTZ,
                    failure_reason TEXT,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.electronic_receipts (
                    id UUID PRIMARY KEY,
                    receipt_code VARCHAR(50) NOT NULL UNIQUE,
                    form_number VARCHAR(30) NOT NULL DEFAULT '01GTTT0/001',
                    serial_number VARCHAR(30) NOT NULL DEFAULT 'SOMS/25E',
                    student_id UUID NOT NULL,
                    student_name VARCHAR(150) NOT NULL,
                    student_code VARCHAR(50) NOT NULL,
                    class_name VARCHAR(50) NOT NULL,
                    school_id UUID,
                    school_name VARCHAR(200),
                    school_tax_code VARCHAR(50),
                    fee_items_json TEXT NOT NULL,
                    total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
                    total_amount_in_words VARCHAR(250),
                    payment_method VARCHAR(100),
                    payment_transaction_id UUID,
                    issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    is_digitally_signed BOOLEAN NOT NULL DEFAULT true,
                    digital_signature TEXT,
                    signer_name VARCHAR(200),
                    verification_qr_url TEXT,
                    pdf_url TEXT,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.student_fee_exemption_requests (
                    id UUID PRIMARY KEY,
                    student_id UUID NOT NULL,
                    student_name VARCHAR(150) NOT NULL,
                    student_code VARCHAR(50) NOT NULL,
                    class_name VARCHAR(50) NOT NULL,
                    academic_year VARCHAR(50) NOT NULL,
                    semester VARCHAR(50) NOT NULL,
                    category_code VARCHAR(50) NOT NULL DEFAULT 'HOC_PHI',
                    policy_type VARCHAR(50) NOT NULL DEFAULT 'mien_100',
                    policy_type_name VARCHAR(250) NOT NULL,
                    discount_percentage NUMERIC(5,2) NOT NULL DEFAULT 100,
                    reason TEXT NOT NULL,
                    attachment_url TEXT,
                    attachment_file_name VARCHAR(200),
                    status VARCHAR(30) NOT NULL DEFAULT 'pending',
                    status_text_vi VARCHAR(100) NOT NULL DEFAULT 'Chờ phòng Kế toán duyệt',
                    reviewed_by VARCHAR(150),
                    reviewed_at TIMESTAMPTZ,
                    review_notes TEXT,
                    approved_discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );
            ";

            await cmd.ExecuteNonQueryAsync(ct);

            lock (_syncLock)
            {
                _tablesEnsured = true;
            }
        }
        catch
        {
            // Nếu không thể kết nối hoặc quyền bị giới hạn, để EF Core và fallback xử lý
        }
    }
}
