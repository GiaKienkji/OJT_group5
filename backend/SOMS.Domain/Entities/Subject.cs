namespace SOMS.Domain.Entities;

public class Subject
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid? SchoolId { get; set; }
    public bool IsActive { get; set; } = true;
    public uint Revision { get; set; }
    public string SubjectCode { get; set; } = string.Empty;
    public string SubjectName { get; set; } = string.Empty;
    public int OrderIndex { get; set; }
    public bool IsEvaluationOnly { get; set; } // true cho các môn đánh giá nhận xét (như GDTC: Đạt/Chưa đạt)
    public string Category { get; set; } = "Chung"; // KHTN, KHXH, Chung, Thể chất
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
