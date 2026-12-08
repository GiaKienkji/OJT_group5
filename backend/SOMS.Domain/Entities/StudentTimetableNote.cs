namespace SOMS.Domain.Entities;

public class StudentTimetableNote
{
    public Guid Id { get; set; }
    public Guid StudentId { get; set; }
    public Guid? TimetableEntryId { get; set; }
    public string NoteTitle { get; set; } = string.Empty;
    public string? Content { get; set; }
    public string? SubjectName { get; set; }
    public int? Weekday { get; set; }
    public int? PeriodNo { get; set; }
    public string? Session { get; set; }
    public DateTime? LessonDate { get; set; }
    public DateTime? ReminderAt { get; set; }
    public string Status { get; set; } = "pending"; // pending, in_progress, completed
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<StudentTimetableNoteItem> Items { get; set; } = new List<StudentTimetableNoteItem>();
}
