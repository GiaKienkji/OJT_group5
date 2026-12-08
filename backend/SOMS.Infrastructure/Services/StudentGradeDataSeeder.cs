using Microsoft.EntityFrameworkCore;
using SOMS.Application.Modules.StudentPortal.Interfaces;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public static class StudentGradeDataSeeder
{
    public static async Task SeedAsync(SomsDbContext db, IGradeCalculationService calc, Guid studentId, CancellationToken ct)
    {
        // 1. Check if already seeded
        bool exists = await db.StudentGradeRecords.AnyAsync(g => g.StudentId == studentId, ct);
        if (exists) return;

        var grades = new List<StudentGradeRecord>();
        var summaries = new List<StudentAcademicSummaryRecord>();
        var progressions = new List<StudentAcademicProgressionRecord>();

        // ==================== 2025 – 2026 (LỚP 11A1 - HIỆN TẠI) ====================
        // Học kỳ I
        var hk1Subjects2025 = new (int Stt, string Name, string Code, string Tx1, string Tx2, string Tx3, string Gk, string Ck, bool IsEval)[]
        {
            (1, "Toán", "TOAN", "8,5", "9,0", "8,0", "8,5", "9,0", false),
            (2, "Ngữ văn", "VAN", "8,0", "8,5", "8,5", "8,0", "8,5", false),
            (3, "Tiếng Anh", "ANH", "9,0", "9,0", "8,5", "8,5", "9,0", false),
            (4, "Vật lý", "LY", "8,0", "8,0", "8,5", "8,0", "8,5", false),
            (5, "Hóa học", "HOA", "8,5", "8,5", "8,0", "8,0", "8,5", false),
            (6, "Sinh học", "SINH", "8,5", "9,0", "8,5", "8,5", "9,0", false),
            (7, "Lịch sử", "SU", "8,0", "8,5", "8,0", "8,0", "8,5", false),
            (8, "Địa lý", "DIA", "8,5", "8,5", "8,5", "8,0", "9,0", false),
            (9, "Tin học", "TIN", "9,0", "9,0", "9,0", "9,0", "9,5", false),
            (10, "GDTC", "GDTC", "Đ", "Đ", "Đ", "Đ", "Đ", true)
        };

        foreach (var s in hk1Subjects2025)
        {
            var avg = calc.CalculateSubjectSemesterAverage(s.Tx1, s.Tx2, s.Tx3, s.Gk, s.Ck, s.IsEval);
            var (ev, badge) = calc.EvaluateSubject(avg, s.IsEval);
            grades.Add(new StudentGradeRecord
            {
                StudentId = studentId,
                AcademicYear = "2025 – 2026",
                Semester = "Học kỳ I",
                OrderIndex = s.Stt,
                SubjectName = s.Name,
                SubjectCode = s.Code,
                DdgTx1 = s.Tx1,
                DdgTx2 = s.Tx2,
                DdgTx3 = s.Tx3,
                DdgGk = s.Gk,
                DdgCk = s.Ck,
                ScoreTb = avg,
                ScoreTbFormatted = s.IsEval ? "Đ" : (avg.HasValue ? avg.Value.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') : "-"),
                Evaluation = ev,
                EvaluationBadge = badge
            });
        }

        // Học kỳ II (2025 – 2026)
        var hk2Subjects2025 = new (int Stt, string Name, string Code, string Tx1, string Tx2, string Tx3, string Gk, string Ck, bool IsEval)[]
        {
            (1, "Toán", "TOAN", "9,0", "9,5", "8,5", "9,0", "9,0", false),
            (2, "Ngữ văn", "VAN", "8,5", "8,5", "8,5", "8,5", "8,5", false),
            (3, "Tiếng Anh", "ANH", "9,0", "9,5", "9,0", "9,0", "9,0", false),
            (4, "Vật lý", "LY", "8,5", "8,0", "8,5", "8,5", "8,5", false),
            (5, "Hóa học", "HOA", "8,5", "9,0", "8,5", "8,5", "8,5", false),
            (6, "Sinh học", "SINH", "8,5", "9,0", "8,5", "8,5", "9,0", false),
            (7, "Lịch sử", "SU", "8,5", "8,5", "8,0", "8,5", "8,5", false),
            (8, "Địa lý", "DIA", "8,5", "9,0", "8,5", "8,5", "9,0", false),
            (9, "Tin học", "TIN", "9,5", "9,0", "9,5", "9,5", "9,5", false),
            (10, "GDTC", "GDTC", "Đ", "Đ", "Đ", "Đ", "Đ", true)
        };

        foreach (var s in hk2Subjects2025)
        {
            var avg = calc.CalculateSubjectSemesterAverage(s.Tx1, s.Tx2, s.Tx3, s.Gk, s.Ck, s.IsEval);
            var (ev, badge) = calc.EvaluateSubject(avg, s.IsEval);
            grades.Add(new StudentGradeRecord
            {
                StudentId = studentId,
                AcademicYear = "2025 – 2026",
                Semester = "Học kỳ II",
                OrderIndex = s.Stt,
                SubjectName = s.Name,
                SubjectCode = s.Code,
                DdgTx1 = s.Tx1,
                DdgTx2 = s.Tx2,
                DdgTx3 = s.Tx3,
                DdgGk = s.Gk,
                DdgCk = s.Ck,
                ScoreTb = avg,
                ScoreTbFormatted = s.IsEval ? "Đ" : (avg.HasValue ? avg.Value.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') : "-"),
                Evaluation = ev,
                EvaluationBadge = badge
            });
        }

        // ==================== 2024 – 2025 (LỚP 10A1) ====================
        var hk1Subjects2024 = new (int Stt, string Name, string Code, string Tx1, string Tx2, string Tx3, string Gk, string Ck, bool IsEval)[]
        {
            (1, "Toán", "TOAN", "8,0", "8,5", "8,0", "8,0", "8,5", false),
            (2, "Ngữ văn", "VAN", "8,0", "8,0", "8,0", "8,0", "8,0", false),
            (3, "Tiếng Anh", "ANH", "8,5", "8,5", "8,5", "8,5", "8,5", false),
            (4, "Vật lý", "LY", "8,0", "8,0", "8,0", "8,0", "8,0", false),
            (5, "Hóa học", "HOA", "8,0", "7,5", "8,0", "8,0", "8,0", false),
            (6, "Sinh học", "SINH", "8,0", "8,5", "8,5", "8,5", "8,0", false),
            (7, "Lịch sử", "SU", "8,0", "8,0", "8,0", "8,0", "8,0", false),
            (8, "Địa lý", "DIA", "8,0", "8,5", "8,0", "8,0", "8,5", false),
            (9, "Tin học", "TIN", "9,0", "8,5", "9,0", "8,5", "9,0", false),
            (10, "GDTC", "GDTC", "Đ", "Đ", "Đ", "Đ", "Đ", true)
        };

        foreach (var s in hk1Subjects2024)
        {
            var avg = calc.CalculateSubjectSemesterAverage(s.Tx1, s.Tx2, s.Tx3, s.Gk, s.Ck, s.IsEval);
            var (ev, badge) = calc.EvaluateSubject(avg, s.IsEval);
            grades.Add(new StudentGradeRecord
            {
                StudentId = studentId,
                AcademicYear = "2024 – 2025",
                Semester = "Học kỳ I",
                OrderIndex = s.Stt,
                SubjectName = s.Name,
                SubjectCode = s.Code,
                DdgTx1 = s.Tx1,
                DdgTx2 = s.Tx2,
                DdgTx3 = s.Tx3,
                DdgGk = s.Gk,
                DdgCk = s.Ck,
                ScoreTb = avg,
                ScoreTbFormatted = s.IsEval ? "Đ" : (avg.HasValue ? avg.Value.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') : "-"),
                Evaluation = ev,
                EvaluationBadge = badge
            });
        }

        var hk2Subjects2024 = new (int Stt, string Name, string Code, string Tx1, string Tx2, string Tx3, string Gk, string Ck, bool IsEval)[]
        {
            (1, "Toán", "TOAN", "8,5", "8,5", "8,5", "8,5", "8,5", false),
            (2, "Ngữ văn", "VAN", "8,0", "8,5", "8,0", "8,5", "8,0", false),
            (3, "Tiếng Anh", "ANH", "8,5", "9,0", "8,5", "8,5", "8,5", false),
            (4, "Vật lý", "LY", "8,0", "8,5", "8,0", "8,5", "8,0", false),
            (5, "Hóa học", "HOA", "8,0", "8,5", "8,0", "8,0", "8,5", false),
            (6, "Sinh học", "SINH", "8,5", "8,5", "8,5", "8,5", "8,5", false),
            (7, "Lịch sử", "SU", "8,0", "8,0", "8,5", "8,0", "8,0", false),
            (8, "Địa lý", "DIA", "8,5", "8,5", "8,0", "8,5", "8,5", false),
            (9, "Tin học", "TIN", "9,0", "9,0", "9,0", "9,0", "9,0", false),
            (10, "GDTC", "GDTC", "Đ", "Đ", "Đ", "Đ", "Đ", true)
        };

        foreach (var s in hk2Subjects2024)
        {
            var avg = calc.CalculateSubjectSemesterAverage(s.Tx1, s.Tx2, s.Tx3, s.Gk, s.Ck, s.IsEval);
            var (ev, badge) = calc.EvaluateSubject(avg, s.IsEval);
            grades.Add(new StudentGradeRecord
            {
                StudentId = studentId,
                AcademicYear = "2024 – 2025",
                Semester = "Học kỳ II",
                OrderIndex = s.Stt,
                SubjectName = s.Name,
                SubjectCode = s.Code,
                DdgTx1 = s.Tx1,
                DdgTx2 = s.Tx2,
                DdgTx3 = s.Tx3,
                DdgGk = s.Gk,
                DdgCk = s.Ck,
                ScoreTb = avg,
                ScoreTbFormatted = s.IsEval ? "Đ" : (avg.HasValue ? avg.Value.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') : "-"),
                Evaluation = ev,
                EvaluationBadge = badge
            });
        }

        // ==================== 2026 – 2027 (LỚP 12A1) ====================
        var hk1Subjects2026 = new (int Stt, string Name, string Code, string Tx1, string Tx2, string Tx3, string Gk, string Ck, bool IsEval)[]
        {
            (1, "Toán", "TOAN", "9,5", "9,5", "9,0", "9,5", "9,0", false),
            (2, "Ngữ văn", "VAN", "8,5", "8,5", "8,5", "8,5", "8,5", false),
            (3, "Tiếng Anh", "ANH", "9,5", "9,0", "9,0", "9,0", "9,5", false),
            (4, "Vật lý", "LY", "9,0", "9,0", "8,5", "9,0", "8,5", false),
            (5, "Hóa học", "HOA", "8,5", "9,0", "8,5", "9,0", "8,5", false),
            (6, "Sinh học", "SINH", "8,5", "9,0", "8,5", "9,0", "9,0", false),
            (7, "Lịch sử", "SU", "8,5", "8,5", "8,5", "8,5", "8,5", false),
            (8, "Địa lý", "DIA", "8,5", "8,5", "9,0", "8,5", "9,0", false),
            (9, "Tin học", "TIN", "9,5", "9,5", "9,5", "9,5", "9,5", false),
            (10, "GDTC", "GDTC", "Đ", "Đ", "Đ", "Đ", "Đ", true)
        };

        foreach (var s in hk1Subjects2026)
        {
            var avg = calc.CalculateSubjectSemesterAverage(s.Tx1, s.Tx2, s.Tx3, s.Gk, s.Ck, s.IsEval);
            var (ev, badge) = calc.EvaluateSubject(avg, s.IsEval);
            grades.Add(new StudentGradeRecord
            {
                StudentId = studentId,
                AcademicYear = "2026 – 2027",
                Semester = "Học kỳ I",
                OrderIndex = s.Stt,
                SubjectName = s.Name,
                SubjectCode = s.Code,
                DdgTx1 = s.Tx1,
                DdgTx2 = s.Tx2,
                DdgTx3 = s.Tx3,
                DdgGk = s.Gk,
                DdgCk = s.Ck,
                ScoreTb = avg,
                ScoreTbFormatted = s.IsEval ? "Đ" : (avg.HasValue ? avg.Value.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') : "-"),
                Evaluation = ev,
                EvaluationBadge = badge
            });
        }

        var hk2Subjects2026 = new (int Stt, string Name, string Code, string Tx1, string Tx2, string Tx3, string Gk, string Ck, bool IsEval)[]
        {
            (1, "Toán", "TOAN", "9,5", "9,5", "9,5", "9,5", "9,5", false),
            (2, "Ngữ văn", "VAN", "8,5", "9,0", "8,5", "9,0", "8,5", false),
            (3, "Tiếng Anh", "ANH", "9,5", "9,5", "9,0", "9,5", "9,5", false),
            (4, "Vật lý", "LY", "9,0", "9,0", "9,0", "9,0", "9,0", false),
            (5, "Hóa học", "HOA", "9,0", "9,0", "8,5", "9,0", "9,0", false),
            (6, "Sinh học", "SINH", "9,0", "9,0", "9,0", "9,0", "9,0", false),
            (7, "Lịch sử", "SU", "8,5", "8,5", "8,5", "8,5", "8,5", false),
            (8, "Địa lý", "DIA", "8,5", "9,0", "8,5", "9,0", "9,0", false),
            (9, "Tin học", "TIN", "9,5", "9,5", "9,5", "9,5", "9,5", false),
            (10, "GDTC", "GDTC", "Đ", "Đ", "Đ", "Đ", "Đ", true)
        };

        foreach (var s in hk2Subjects2026)
        {
            var avg = calc.CalculateSubjectSemesterAverage(s.Tx1, s.Tx2, s.Tx3, s.Gk, s.Ck, s.IsEval);
            var (ev, badge) = calc.EvaluateSubject(avg, s.IsEval);
            grades.Add(new StudentGradeRecord
            {
                StudentId = studentId,
                AcademicYear = "2026 – 2027",
                Semester = "Học kỳ II",
                OrderIndex = s.Stt,
                SubjectName = s.Name,
                SubjectCode = s.Code,
                DdgTx1 = s.Tx1,
                DdgTx2 = s.Tx2,
                DdgTx3 = s.Tx3,
                DdgGk = s.Gk,
                DdgCk = s.Ck,
                ScoreTb = avg,
                ScoreTbFormatted = s.IsEval ? "Đ" : (avg.HasValue ? avg.Value.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') : "-"),
                Evaluation = ev,
                EvaluationBadge = badge
            });
        }

        // ==================== TỔNG KẾT HỌC KỲ & CẢ NĂM (SUMMARIES) ====================
        summaries.AddRange(new[]
        {
            // 2024 – 2025
            new StudentAcademicSummaryRecord
            {
                StudentId = studentId,
                AcademicYear = "2024 – 2025",
                Semester = "Học kỳ I",
                ClassName = "10A1",
                GradeLevel = "Lớp 10",
                HomeroomTeacher = "Cô Lê Thị Mai",
                OverallGpa = 8.1,
                ClassRank = "5 / 42",
                GradeRank = "28 / 320",
                TotalSubjects = 10,
                PassRate = "100%",
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Giỏi",
                PromotionStatus = "Đang học",
                TeacherFeedback = "Thích nghi nhanh, tư duy tốt.",
                IsPublished = true
            },
            new StudentAcademicSummaryRecord
            {
                StudentId = studentId,
                AcademicYear = "2024 – 2025",
                Semester = "Học kỳ II",
                ClassName = "10A1",
                GradeLevel = "Lớp 10",
                HomeroomTeacher = "Cô Lê Thị Mai",
                OverallGpa = 8.3,
                ClassRank = "4 / 42",
                GradeRank = "22 / 320",
                TotalSubjects = 10,
                PassRate = "100%",
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Giỏi cấp Trường",
                PromotionStatus = "Lên lớp 11A1 thẳng",
                TeacherFeedback = "Tiến bộ vượt bậc.",
                IsPublished = true
            },
            new StudentAcademicSummaryRecord
            {
                StudentId = studentId,
                AcademicYear = "2024 – 2025",
                Semester = "Cả năm",
                ClassName = "10A1",
                GradeLevel = "Lớp 10",
                HomeroomTeacher = "Cô Lê Thị Mai",
                OverallGpa = 8.2,
                ClassRank = "4 / 42",
                GradeRank = "22 / 320",
                TotalSubjects = 10,
                PassRate = "100%",
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Giỏi cấp Trường – Giải Nhì HSG Toán Cụm",
                PromotionStatus = "Được lên lớp 11A1 thẳng",
                TeacherFeedback = "Thích nghi rất tốt với môi trường THPT. Hoàn thành xuất sắc các nội dung học tập.",
                IsPublished = true
            },

            // 2025 – 2026 (Hiện tại)
            new StudentAcademicSummaryRecord
            {
                StudentId = studentId,
                AcademicYear = "2025 – 2026",
                Semester = "Học kỳ I",
                ClassName = "11A1",
                GradeLevel = "Lớp 11",
                HomeroomTeacher = "Cô Phạm Minh Thư",
                OverallGpa = 8.6,
                ClassRank = "3 / 42",
                GradeRank = "18 / 320",
                TotalSubjects = 10,
                PassRate = "100%",
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Giỏi cấp Trường",
                PromotionStatus = "Đang học",
                TeacherFeedback = "Học sinh có ý thức tự giác cao, tư duy logic tốt và luôn tích cực tham gia xây dựng bài.",
                IsPublished = true
            },
            new StudentAcademicSummaryRecord
            {
                StudentId = studentId,
                AcademicYear = "2025 – 2026",
                Semester = "Học kỳ II",
                ClassName = "11A1",
                GradeLevel = "Lớp 11",
                HomeroomTeacher = "Cô Phạm Minh Thư",
                OverallGpa = 8.8,
                ClassRank = "2 / 42",
                GradeRank = "12 / 320",
                TotalSubjects = 10,
                PassRate = "100%",
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Giỏi Xuất sắc",
                PromotionStatus = "Lên lớp 12A1 thẳng",
                TeacherFeedback = "Giữ vững phong độ học tập xuất sắc, hoàn thành tốt nhiệm vụ ban cán sự lớp.",
                IsPublished = true
            },
            new StudentAcademicSummaryRecord
            {
                StudentId = studentId,
                AcademicYear = "2025 – 2026",
                Semester = "Cả năm",
                ClassName = "11A1",
                GradeLevel = "Lớp 11",
                HomeroomTeacher = "Cô Phạm Minh Thư",
                OverallGpa = 8.7,
                ClassRank = "2 / 42",
                GradeRank = "15 / 320",
                TotalSubjects = 10,
                PassRate = "100%",
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Giỏi cấp Trường",
                PromotionStatus = "Được lên lớp thẳng",
                TeacherFeedback = "Học sinh Nguyễn Minh Anh có năng lực học tập vững vàng, tư duy nhạy bén và ý thức kỷ luật rất tốt.",
                IsPublished = true
            },

            // 2026 – 2027 (Lớp 12)
            new StudentAcademicSummaryRecord
            {
                StudentId = studentId,
                AcademicYear = "2026 – 2027",
                Semester = "Học kỳ I",
                ClassName = "12A1",
                GradeLevel = "Lớp 12",
                HomeroomTeacher = "Thầy Trần Quốc Huy",
                OverallGpa = 8.8,
                ClassRank = "1 / 42",
                GradeRank = "8 / 320",
                TotalSubjects = 10,
                PassRate = "100%",
                AcademicRank = "Xuất sắc",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Xuất sắc",
                PromotionStatus = "Đang học",
                TeacherFeedback = "Nỗ lực học tập vượt bậc, tư duy vững vàng.",
                IsPublished = true
            },
            new StudentAcademicSummaryRecord
            {
                StudentId = studentId,
                AcademicYear = "2026 – 2027",
                Semester = "Học kỳ II",
                ClassName = "12A1",
                GradeLevel = "Lớp 12",
                HomeroomTeacher = "Thầy Trần Quốc Huy",
                OverallGpa = 9.0,
                ClassRank = "1 / 42",
                GradeRank = "5 / 320",
                TotalSubjects = 10,
                PassRate = "100%",
                AcademicRank = "Xuất sắc",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Xuất sắc toàn diện",
                PromotionStatus = "Đủ điều kiện tốt nghiệp THPT",
                TeacherFeedback = "Làm chủ kiến thức toàn diện chuẩn bị cho kỳ thi tốt nghiệp THPT Quốc gia.",
                IsPublished = true
            },
            new StudentAcademicSummaryRecord
            {
                StudentId = studentId,
                AcademicYear = "2026 – 2027",
                Semester = "Cả năm",
                ClassName = "12A1",
                GradeLevel = "Lớp 12",
                HomeroomTeacher = "Thầy Trần Quốc Huy",
                OverallGpa = 8.9,
                ClassRank = "1 / 42",
                GradeRank = "5 / 320",
                TotalSubjects = 10,
                PassRate = "100%",
                AcademicRank = "Xuất sắc",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Xuất sắc – Tốt nghiệp THPT loại Xuất sắc",
                PromotionStatus = "Đủ điều kiện xét tuyển Đại học",
                TeacherFeedback = "Học sinh có ý chí phấn đấu cao, năng lực tư duy toàn diện, hoàn thành xuất sắc chương trình THPT Quốc gia.",
                IsPublished = true
            }
        });

        // ==================== QUÁ TRÌNH HỌC TẬP (PROGRESSION) ====================
        progressions.AddRange(new[]
        {
            new StudentAcademicProgressionRecord
            {
                StudentId = studentId,
                AcademicYear = "2024 – 2025",
                Grade = "Lớp 10",
                ClassName = "10A1",
                SchoolName = "Trường THPT Chuyên “Học Lại”",
                Semester1Gpa = 8.1,
                Semester2Gpa = 8.3,
                YearGpa = 8.2,
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                ClassRank = "4 / 42",
                AwardTitle = "Học sinh Giỏi cấp Trường – Giải Nhì HSG môn Toán cấp Cụm",
                HomeroomTeacher = "Cô Lê Thị Mai",
                TeacherComment = "Thích nghi rất tốt với chương trình giáo dục phổ thông THPT. Tư duy phản biện và khả năng tự nghiên cứu cao.",
                Status = "completed",
                OrderIndex = 1
            },
            new StudentAcademicProgressionRecord
            {
                StudentId = studentId,
                AcademicYear = "2025 – 2026",
                Grade = "Lớp 11",
                ClassName = "11A1",
                SchoolName = "Trường THPT Chuyên “Học Lại”",
                Semester1Gpa = 8.6,
                Semester2Gpa = 8.8,
                YearGpa = 8.7,
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                ClassRank = "2 / 42",
                AwardTitle = "Học sinh Giỏi cấp Trường – Lớp phó Học tập",
                HomeroomTeacher = "Cô Phạm Minh Thư",
                TeacherComment = "Giữ vững phong độ học tập xuất sắc, hoàn thành tốt nhiệm vụ ban cán sự lớp, tinh thần đồng đội cao.",
                Status = "in_progress",
                OrderIndex = 2
            },
            new StudentAcademicProgressionRecord
            {
                StudentId = studentId,
                AcademicYear = "2026 – 2027",
                Grade = "Lớp 12",
                ClassName = "12A1",
                SchoolName = "Trường THPT Chuyên “Học Lại”",
                Semester1Gpa = 8.8,
                Semester2Gpa = 9.0,
                YearGpa = 8.9,
                AcademicRank = "Xuất sắc",
                ConductRank = "Tốt",
                ClassRank = "1 / 42",
                AwardTitle = "Học sinh Xuất sắc – Tốt nghiệp THPT loại Xuất sắc",
                HomeroomTeacher = "Thầy Trần Quốc Huy",
                TeacherComment = "Nỗ lực học tập vượt bậc, làm chủ kiến thức toàn diện chuẩn bị cho kỳ thi tốt nghiệp THPT Quốc gia.",
                Status = "completed",
                OrderIndex = 3
            }
        });

        await db.StudentGradeRecords.AddRangeAsync(grades, ct);
        await db.StudentAcademicSummaryRecords.AddRangeAsync(summaries, ct);
        await db.StudentAcademicProgressionRecords.AddRangeAsync(progressions, ct);
        await db.SaveChangesAsync(ct);
    }
}
