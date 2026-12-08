namespace SOMS.Domain.Entities;

public class StudentAcademicProgressionRecord
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid StudentId { get; set; }
    public string AcademicYear { get; set; } = string.Empty;
    public string Grade { get; set; } = string.Empty; // "Lớp 10", "Lớp 11", "Lớp 12"
    public string ClassName { get; set; } = string.Empty;
    public string SchoolName { get; set; } = "Trường THPT Chuyên “Học Lại”";
    public double? Semester1Gpa { get; set; }
    public double? Semester2Gpa { get; set; }
    public double YearGpa { get; set; }
    public string AcademicRank { get; set; } = "Giỏi";
    public string ConductRank { get; set; } = "Tốt";
    public string ClassRank { get; set; } = string.Empty;
    public string AwardTitle { get; set; } = string.Empty;
    public string HomeroomTeacher { get; set; } = string.Empty;
    public string TeacherComment { get; set; } = string.Empty;
    public string Status { get; set; } = "completed"; // completed, in_progress
    public int OrderIndex { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
