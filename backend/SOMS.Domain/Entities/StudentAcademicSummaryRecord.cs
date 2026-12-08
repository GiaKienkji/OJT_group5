namespace SOMS.Domain.Entities;

public class StudentAcademicSummaryRecord
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid StudentId { get; set; }
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I"; // "Học kỳ I", "Học kỳ II", hoặc "Cả năm"
    public string ClassName { get; set; } = "11A1";
    public string GradeLevel { get; set; } = "Lớp 11";
    public string HomeroomTeacher { get; set; } = "Cô Phạm Minh Thư";

    public double? OverallGpa { get; set; }
    public string ClassRank { get; set; } = string.Empty;
    public string GradeRank { get; set; } = string.Empty;
    public int TotalSubjects { get; set; } = 10;
    public string PassRate { get; set; } = "100%";
    public string AcademicRank { get; set; } = "Giỏi"; // Xuất sắc, Giỏi, Khá, Đạt, Chưa đạt
    public string ConductRank { get; set; } = "Tốt";
    public string? TitleAward { get; set; }
    public string? PromotionStatus { get; set; }
    public string? TeacherFeedback { get; set; }
    public bool IsPublished { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
