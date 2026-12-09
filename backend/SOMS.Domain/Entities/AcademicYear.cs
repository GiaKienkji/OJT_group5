namespace SOMS.Domain.Entities;

public class AcademicYear
{
    public Guid Id { get; set; }
    public Guid SchoolId { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string Status { get; set; } = "planned";
    public ICollection<Semester> Semesters { get; set; } = new List<Semester>();
}
