namespace SOMS.Domain.Entities;

/// <summary>
/// Kế hoạch thu cho từng năm học, học kỳ, khối lớp do nhà trường ban hành.
/// </summary>
public class FeePlan
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid? SchoolId { get; set; }
    public Guid FeeCategoryId { get; set; }
    public FeeCategory? FeeCategory { get; set; }

    public string Title { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = string.Empty; // e.g. "2025 – 2026"
    public string Semester { get; set; } = string.Empty; // e.g. "Học kỳ I", "Học kỳ II", "Cả năm"
    public string GradeLevel { get; set; } = "Toàn trường"; // Khối 10, Khối 11, Khối 12, Toàn trường

    public decimal StandardAmount { get; set; }
    public DateTime DueDate { get; set; }
    public DateTime? StartDate { get; set; }

    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
