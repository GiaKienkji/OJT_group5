namespace SOMS.Domain.Entities;

public class StudentGradeRecord
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid StudentId { get; set; }
    public string SubjectCode { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = string.Empty; // e.g. "2025 – 2026"
    public string Semester { get; set; } = string.Empty; // e.g. "Học kỳ I", "Học kỳ II"
    public int OrderIndex { get; set; }

    // Các cột điểm thành phần theo Thông tư 22
    public string DdgTx1 { get; set; } = string.Empty; // ĐĐG thường xuyên 1
    public string DdgTx2 { get; set; } = string.Empty; // ĐĐG thường xuyên 2
    public string DdgTx3 { get; set; } = string.Empty; // ĐĐG thường xuyên 3
    public string DdgGk { get; set; } = string.Empty;  // ĐĐG giữa kỳ
    public string DdgCk { get; set; } = string.Empty;  // ĐĐG cuối kỳ

    // Điểm trung bình môn tính toán
    public double? ScoreTb { get; set; }
    public string ScoreTbFormatted { get; set; } = string.Empty; // "8,7" hoặc "Đ"

    // Xếp loại môn học
    public string Evaluation { get; set; } = "Giỏi"; // Xuất sắc, Giỏi, Khá, Đạt, Chưa đạt
    public string EvaluationBadge { get; set; } = "gioi"; // xuat_sac, gioi, kha, dat, chua_dat

    public string? TeacherFeedback { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
