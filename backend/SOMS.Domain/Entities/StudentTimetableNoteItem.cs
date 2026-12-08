namespace SOMS.Domain.Entities;

public class StudentTimetableNoteItem
{
    public Guid Id { get; set; }
    public Guid NoteId { get; set; }
    public string Content { get; set; } = string.Empty;
    public bool IsCompleted { get; set; } = false;
    public int OrderIndex { get; set; } = 0;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public StudentTimetableNote? Note { get; set; }
}
