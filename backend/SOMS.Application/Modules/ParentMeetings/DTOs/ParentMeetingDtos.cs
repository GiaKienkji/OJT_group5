namespace SOMS.Application.Modules.ParentMeetings.DTOs;

public sealed class CreateParentMeetingRequest
{
    public Guid? ClassId { get; set; }
    public string ClassName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Agenda { get; set; } = string.Empty;
    public string MeetingDate { get; set; } = string.Empty; // yyyy-MM-dd
    public string StartTime { get; set; } = string.Empty;   // HH:mm
    public string? EndTime { get; set; }
    public string Location { get; set; } = string.Empty;
    public string MeetingMode { get; set; } = "in_person";  // in_person | online | hybrid
    public List<Guid>? TargetStudentIds { get; set; }
}

public sealed class ConfirmParentMeetingRequest
{
    public Guid StudentId { get; set; }
    public string Status { get; set; } = "attending"; // attending | declined | delegated
    public string? AttendeeName { get; set; }
    public string? Note { get; set; }
}

public sealed class ParentMeetingConfirmationDto
{
    public Guid ConfirmationId { get; set; }
    public Guid MeetingId { get; set; }
    public Guid ParentUserId { get; set; }
    public Guid StudentId { get; set; }
    public string Status { get; set; } = string.Empty; // attending | declined | delegated
    public string? AttendeeName { get; set; }
    public string? Note { get; set; }
    public bool IsUpdated { get; set; }
    public DateTimeOffset ConfirmedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}

public sealed class ParentMeetingDto
{
    public Guid Id { get; set; }
    public Guid? ClassId { get; set; }
    public string ClassName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Agenda { get; set; } = string.Empty;
    public string MeetingDate { get; set; } = string.Empty;
    public string StartTime { get; set; } = string.Empty;
    public string? EndTime { get; set; }
    public string Location { get; set; } = string.Empty;
    public string MeetingMode { get; set; } = "in_person";
    public Guid CreatedByTeacherUserId { get; set; }
    public string CreatedByTeacherName { get; set; } = string.Empty;
    public List<Guid> TargetStudentIds { get; set; } = new();
    public ParentMeetingConfirmationDto? MyConfirmation { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

public sealed class ParentMeetingConfirmationSummaryDto
{
    public Guid MeetingId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;
    public int TotalTargets { get; set; }
    public int AttendingCount { get; set; }
    public int DeclinedCount { get; set; }
    public int DelegatedCount { get; set; }
    public int PendingCount { get; set; }
    public List<ParentMeetingConfirmationDto> Confirmations { get; set; } = new();
}
