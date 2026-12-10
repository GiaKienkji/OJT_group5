using SOMS.Application.Modules.ParentMeetings.DTOs;

namespace SOMS.Application.Modules.ParentMeetings.Interfaces;

public interface IParentMeetingService
{
    ParentMeetingDto CreateMeeting(
        Guid teacherUserId,
        string teacherName,
        CreateParentMeetingRequest request);

    ParentMeetingDto? GetMeetingById(Guid meetingId);

    IReadOnlyList<ParentMeetingDto> GetMeetingsForTeacher(Guid teacherUserId, bool includeAll = false);

    IReadOnlyList<ParentMeetingDto> GetMeetingsForParent(
        Guid parentUserId,
        IReadOnlyCollection<Guid> linkedStudentIds,
        IReadOnlyCollection<string> linkedClassNames);

    ParentMeetingConfirmationDto? ConfirmAttendance(
        Guid meetingId,
        Guid parentUserId,
        ConfirmParentMeetingRequest request,
        IReadOnlyCollection<Guid> linkedStudentIds,
        IReadOnlyCollection<string> linkedClassNames,
        out bool isOutOfScope);

    ParentMeetingConfirmationSummaryDto? GetConfirmationSummary(Guid meetingId);
}
