using System.Collections.Concurrent;
using SOMS.Application.Modules.ParentMeetings.DTOs;
using SOMS.Application.Modules.ParentMeetings.Interfaces;

namespace SOMS.Infrastructure.Services;

public sealed class ParentMeetingStore
{
    public ConcurrentDictionary<Guid, ParentMeetingDto> Meetings { get; } = new();
    // Composite key "{meetingId:N}:{parentUserId:N}:{studentId:N}" guarantees no duplicate confirmations per parent/student/meeting
    public ConcurrentDictionary<string, ParentMeetingConfirmationDto> Confirmations { get; } = new(StringComparer.OrdinalIgnoreCase);
}

public sealed class ParentMeetingService : IParentMeetingService
{
    private readonly ParentMeetingStore _store;

    public ParentMeetingService(ParentMeetingStore? store = null)
    {
        _store = store ?? new ParentMeetingStore();
    }

    public ParentMeetingDto CreateMeeting(
        Guid teacherUserId,
        string teacherName,
        CreateParentMeetingRequest request)
    {
        var now = DateTimeOffset.UtcNow;
        var meeting = new ParentMeetingDto
        {
            Id = Guid.NewGuid(),
            ClassId = request.ClassId,
            ClassName = request.ClassName.Trim(),
            Title = request.Title.Trim(),
            Agenda = request.Agenda?.Trim() ?? string.Empty,
            MeetingDate = request.MeetingDate.Trim(),
            StartTime = request.StartTime.Trim(),
            EndTime = string.IsNullOrWhiteSpace(request.EndTime) ? null : request.EndTime.Trim(),
            Location = request.Location?.Trim() ?? string.Empty,
            MeetingMode = string.IsNullOrWhiteSpace(request.MeetingMode) ? "in_person" : request.MeetingMode.Trim().ToLowerInvariant(),
            CreatedByTeacherUserId = teacherUserId,
            CreatedByTeacherName = string.IsNullOrWhiteSpace(teacherName) ? "Giáo viên chủ nhiệm" : teacherName.Trim(),
            TargetStudentIds = request.TargetStudentIds?
                .Where(id => id != Guid.Empty)
                .Distinct()
                .ToList() ?? new List<Guid>(),
            CreatedAt = now
        };

        _store.Meetings[meeting.Id] = meeting;
        return CloneMeeting(meeting, null);
    }

    public ParentMeetingDto? GetMeetingById(Guid meetingId)
    {
        return _store.Meetings.TryGetValue(meetingId, out var meeting)
            ? CloneMeeting(meeting, null)
            : null;
    }

    public IReadOnlyList<ParentMeetingDto> GetMeetingsForTeacher(Guid teacherUserId, bool includeAll = false)
    {
        return _store.Meetings.Values
            .Where(m => includeAll || m.CreatedByTeacherUserId == teacherUserId)
            .OrderByDescending(m => m.CreatedAt)
            .Select(m => CloneMeeting(m, null))
            .ToList();
    }

    public IReadOnlyList<ParentMeetingDto> GetMeetingsForParent(
        Guid parentUserId,
        IReadOnlyCollection<Guid> linkedStudentIds,
        IReadOnlyCollection<string> linkedClassNames)
    {
        var studentSet = linkedStudentIds.Where(id => id != Guid.Empty).ToHashSet();
        var classSet = linkedClassNames
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .Select(c => c.Trim())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        if (studentSet.Count == 0 && classSet.Count == 0)
        {
            return Array.Empty<ParentMeetingDto>();
        }

        var results = new List<ParentMeetingDto>();
        foreach (var meeting in _store.Meetings.Values.OrderByDescending(m => m.CreatedAt))
        {
            if (!IsMeetingInParentScope(meeting, studentSet, classSet))
            {
                continue;
            }

            var myConf = _store.Confirmations.Values
                .FirstOrDefault(c => c.MeetingId == meeting.Id && c.ParentUserId == parentUserId);

            results.Add(CloneMeeting(meeting, myConf));
        }

        return results;
    }

    public ParentMeetingConfirmationDto? ConfirmAttendance(
        Guid meetingId,
        Guid parentUserId,
        ConfirmParentMeetingRequest request,
        IReadOnlyCollection<Guid> linkedStudentIds,
        IReadOnlyCollection<string> linkedClassNames,
        out bool isOutOfScope)
    {
        isOutOfScope = false;

        if (!_store.Meetings.TryGetValue(meetingId, out var meeting))
        {
            return null;
        }

        var studentSet = linkedStudentIds.Where(id => id != Guid.Empty).ToHashSet();
        var classSet = linkedClassNames
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .Select(c => c.Trim())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        if (!studentSet.Contains(request.StudentId) || !IsMeetingInParentScope(meeting, new HashSet<Guid> { request.StudentId }, classSet))
        {
            isOutOfScope = true;
            return null;
        }

        var now = DateTimeOffset.UtcNow;
        var status = request.Status.Trim().ToLowerInvariant();
        var attendeeName = string.IsNullOrWhiteSpace(request.AttendeeName) ? null : request.AttendeeName.Trim();
        var note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();
        var key = BuildConfirmationKey(meetingId, parentUserId, request.StudentId);

        var saved = _store.Confirmations.AddOrUpdate(
            key,
            _ => new ParentMeetingConfirmationDto
            {
                ConfirmationId = Guid.NewGuid(),
                MeetingId = meetingId,
                ParentUserId = parentUserId,
                StudentId = request.StudentId,
                Status = status,
                AttendeeName = attendeeName,
                Note = note,
                IsUpdated = false,
                ConfirmedAt = now,
                UpdatedAt = now
            },
            (_, existing) => new ParentMeetingConfirmationDto
            {
                ConfirmationId = existing.ConfirmationId,
                MeetingId = existing.MeetingId,
                ParentUserId = existing.ParentUserId,
                StudentId = existing.StudentId,
                Status = status,
                AttendeeName = attendeeName,
                Note = note,
                IsUpdated = true,
                ConfirmedAt = existing.ConfirmedAt,
                UpdatedAt = now
            });

        return saved;
    }

    public ParentMeetingConfirmationSummaryDto? GetConfirmationSummary(Guid meetingId)
    {
        if (!_store.Meetings.TryGetValue(meetingId, out var meeting))
        {
            return null;
        }

        var confirmations = _store.Confirmations.Values
            .Where(c => c.MeetingId == meetingId)
            .OrderByDescending(c => c.UpdatedAt)
            .ToList();

        var attending = confirmations.Count(c => string.Equals(c.Status, "attending", StringComparison.OrdinalIgnoreCase));
        var declined = confirmations.Count(c => string.Equals(c.Status, "declined", StringComparison.OrdinalIgnoreCase));
        var delegated = confirmations.Count(c => string.Equals(c.Status, "delegated", StringComparison.OrdinalIgnoreCase));
        var totalTargets = Math.Max(meeting.TargetStudentIds.Count, confirmations.Count);
        var pending = Math.Max(0, totalTargets - confirmations.Count);

        return new ParentMeetingConfirmationSummaryDto
        {
            MeetingId = meeting.Id,
            Title = meeting.Title,
            ClassName = meeting.ClassName,
            TotalTargets = totalTargets,
            AttendingCount = attending,
            DeclinedCount = declined,
            DelegatedCount = delegated,
            PendingCount = pending,
            Confirmations = confirmations
        };
    }

    private static bool IsMeetingInParentScope(
        ParentMeetingDto meeting,
        HashSet<Guid> linkedStudentIds,
        HashSet<string> linkedClassNames)
    {
        if (meeting.TargetStudentIds.Count > 0)
        {
            return meeting.TargetStudentIds.Any(linkedStudentIds.Contains);
        }

        return !string.IsNullOrWhiteSpace(meeting.ClassName) && linkedClassNames.Contains(meeting.ClassName.Trim());
    }

    private static string BuildConfirmationKey(Guid meetingId, Guid parentUserId, Guid studentId) =>
        $"{meetingId:N}:{parentUserId:N}:{studentId:N}";

    private static ParentMeetingDto CloneMeeting(ParentMeetingDto source, ParentMeetingConfirmationDto? myConfirmation) =>
        new()
        {
            Id = source.Id,
            ClassId = source.ClassId,
            ClassName = source.ClassName,
            Title = source.Title,
            Agenda = source.Agenda,
            MeetingDate = source.MeetingDate,
            StartTime = source.StartTime,
            EndTime = source.EndTime,
            Location = source.Location,
            MeetingMode = source.MeetingMode,
            CreatedByTeacherUserId = source.CreatedByTeacherUserId,
            CreatedByTeacherName = source.CreatedByTeacherName,
            TargetStudentIds = new List<Guid>(source.TargetStudentIds),
            MyConfirmation = myConfirmation,
            CreatedAt = source.CreatedAt
        };
}
