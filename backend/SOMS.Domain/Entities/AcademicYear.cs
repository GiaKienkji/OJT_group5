namespace SOMS.Domain.Entities;

public class AcademicYear
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid SchoolId { get; set; }
    public string Name { get; set; } = string.Empty; // e.g. "Năm học 2025 - 2026"
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string Status { get; set; } = "planned"; // "planned", "active", "closed"

    // Computed/unmapped helpers for backward compatibility with DTOs
    public string Code
    {
        get => Name.Replace("Năm học", "", StringComparison.OrdinalIgnoreCase).Replace(" ", "").Trim();
        set { }
    }
    public bool IsActive
    {
        get => Status == "active";
        set => Status = value ? "active" : (Status == "active" ? "closed" : Status);
    }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public School School { get; set; } = null!;
    public ICollection<Semester> Semesters { get; set; } = new List<Semester>();
}

public class Semester
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid AcademicYearId { get; set; }
    public string Name { get; set; } = string.Empty; // e.g. "Học kỳ 1"
    public int TermNumber { get; set; } = 1; // maps to ordinal (1..3)
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string Status { get; set; } = "planned"; // "planned", "active", "closed"

    // Computed/unmapped helpers for backward compatibility with DTOs
    public string Code
    {
        get => $"HK{TermNumber}";
        set { }
    }
    public bool IsCurrent
    {
        get => Status == "active";
        set => Status = value ? "active" : (Status == "active" ? "closed" : Status);
    }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public AcademicYear AcademicYear { get; set; } = null!;
}

