namespace SOMS.Application.Modules.StudentPortal.DTOs;

public class StudentTimetableNoteDto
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
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public int CompletedItemsCount { get; set; }
    public int TotalItemsCount { get; set; }

    public List<StudentTimetableNoteItemDto> Items { get; set; } = new();
}

public class StudentTimetableNoteItemDto
{
    public Guid Id { get; set; }
    public Guid NoteId { get; set; }
    public string Content { get; set; } = string.Empty;
    public bool IsCompleted { get; set; }
    public int OrderIndex { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class CreateStudentTimetableNoteRequest
{
    public Guid? TimetableEntryId { get; set; }
    public string NoteTitle { get; set; } = string.Empty;
    public string? Content { get; set; }
    public string? SubjectName { get; set; }
    public int? Weekday { get; set; }
    public int? PeriodNo { get; set; }
    public string? Session { get; set; }
    public DateTime? LessonDate { get; set; }
    public DateTime? ReminderAt { get; set; }
    public string? Status { get; set; }
    public List<string>? Items { get; set; }
}

public class UpdateStudentTimetableNoteRequest
{
    public string? NoteTitle { get; set; }
    public string? Content { get; set; }
    public string? SubjectName { get; set; }
    public int? Weekday { get; set; }
    public int? PeriodNo { get; set; }
    public string? Session { get; set; }
    public DateTime? LessonDate { get; set; }
    public DateTime? ReminderAt { get; set; }
    public string? Status { get; set; }
}

public class UpdateNoteStatusRequest
{
    public string Status { get; set; } = "pending";
}

public class CreateNoteItemRequest
{
    public string Content { get; set; } = string.Empty;
    public int? OrderIndex { get; set; }
}

public class UpdateNoteItemRequest
{
    public string? Content { get; set; }
    public bool? IsCompleted { get; set; }
    public int? OrderIndex { get; set; }
}
