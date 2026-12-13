using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Common.Security;
using SOMS.Application.Modules.Academic;

namespace SOMS.Api.Controllers;

public sealed partial class AcademicAssignmentsController
{
    private const string AssignmentReview = PermissionCodes.WorkflowApprove;
    private const string AssignmentRequestSubject = "Phê duyệt phân công giảng dạy";
    private const string DepartmentRequestPrefix = "Đề xuất phân công giảng dạy: ";
    private static readonly JsonSerializerOptions ProposalJson = new(JsonSerializerDefaults.Web);

    private sealed record AssignmentProposal(Guid? AssignmentId, TeachingAssignmentInput Input);
    private sealed record DepartmentProposal(Guid AssignmentId, Guid ProposedStaffId, short WeeklyPeriods, uint? Revision);
    private sealed record AssignmentRequest(Guid? RequesterId, string Subject, string Description, string Status);
    public record AssignmentDecision(string Decision, string? Reason);
    public record QueuedAssignment(Guid Id, Guid SchoolId, string SchoolName, string Subject, string TeacherName,
        string? ClassCode, string? SubjectName, string? WeeklyPeriods);

    private async Task<IActionResult> SubmitAssignment(Guid? id, TeachingAssignmentInput input, Guid school, CancellationToken ct)
    {
        var payload = JsonSerializer.Serialize(new AssignmentProposal(id, input), ProposalJson);
        var pending = await Db.Database.SqlQuery<Guid>($"""
            SELECT id AS "Value" FROM public.workflow_requests
            WHERE school_id = {school} AND requester_id = {ActorId} AND status = 'submitted'
              AND subject = {AssignmentRequestSubject} AND description = {payload}
            """).ToListAsync(ct);
        if (pending.Count > 0) return Accepted(new { id = pending[0] });

        var request = Guid.NewGuid();
        await Db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.workflow_requests (id, school_id, requester_id, request_type, subject, description, staff_id, status, submitted_at)
            VALUES ({request}, {school}, {ActorId}, 'other', {AssignmentRequestSubject}, {payload}, {input.StaffId}, 'submitted', {UtcNow});
            INSERT INTO public.approval_steps (request_id, step_no, assigned_role_code, status)
            VALUES ({request}, 1, 'school_management', 'pending');
            INSERT INTO public.workflow_events (request_id, actor_id, event_type, new_status)
            VALUES ({request}, {ActorId}, 'submitted', 'submitted');
            """, ct);
        return Accepted(new { id = request });
    }

    [HttpGet("teaching-assignments/review-queue")]
    public async Task<IActionResult> AssignmentReviewQueue(CancellationToken ct)
    {
        var management = (await GetSchools(AssignmentReview, ct)).Select(item => item.Id).ToArray();
        var academic = (await GetSchools(Teaching, ct)).Select(item => item.Id).ToArray();
        if (management.Length + academic.Length == 0) return Forbid();
        return Ok(await Db.Database.SqlQuery<QueuedAssignment>($"""
            SELECT w.id AS "Id", s.id AS "SchoolId", s.name AS "SchoolName", w.subject AS "Subject", st.full_name AS "TeacherName",
                   c.code AS "ClassCode", sub.subject_name AS "SubjectName",
                   COALESCE(payload.body->'input'->>'weeklyPeriods', payload.body->>'weeklyPeriods') AS "WeeklyPeriods"
            FROM public.workflow_requests w JOIN public.schools s ON s.id = w.school_id
            JOIN public.staff st ON st.id = w.staff_id AND st.school_id = w.school_id
            JOIN public.approval_steps step ON step.request_id = w.id AND step.step_no = 1 AND step.status = 'pending'
            CROSS JOIN LATERAL (SELECT CASE WHEN (w.subject = {AssignmentRequestSubject} OR starts_with(w.subject, {DepartmentRequestPrefix})) AND w.description IS JSON OBJECT
                THEN w.description::jsonb END AS body) payload
            LEFT JOIN public.teaching_assignments ta ON ta.id::text = payload.body->>'assignmentId'
            LEFT JOIN public.classes c ON c.school_id = w.school_id AND c.id::text = COALESCE(payload.body->'input'->>'classId', ta.class_id::text)
            LEFT JOIN public.subjects sub ON sub.school_id = w.school_id AND sub.id::text = COALESCE(payload.body->'input'->>'subjectId', ta.subject_id::text)
            WHERE w.request_type = 'other' AND w.status = 'submitted' AND w.requester_id <> {ActorId}
              AND ((w.subject = {AssignmentRequestSubject} AND s.id = ANY({management}))
                OR (starts_with(w.subject, {DepartmentRequestPrefix}) AND s.id = ANY({academic})))
            ORDER BY w.submitted_at, w.id
            """).ToListAsync(ct));
    }

    [HttpPost("teaching-assignments/review-queue/{id:guid}/decision")]
    public async Task<IActionResult> DecideAssignment(Guid id, AssignmentDecision input, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchoolForAny(schoolId, [AssignmentReview, Teaching], ct);
        if (error != null) return error;
        var reason = input.Reason?.Trim();
        if (input.Decision is not ("approved" or "rejected") || reason?.Length > 1000
            || input.Decision == "rejected" && string.IsNullOrEmpty(reason))
            return Problem(statusCode: 400, title: "Chọn quyết định và nhập lý do từ chối.");

        return await InTransaction(async () =>
        {
            await LockSchoolSchedule(school, ct);
            var request = (await Db.Database.SqlQuery<AssignmentRequest>($"""
                SELECT requester_id AS "RequesterId", subject AS "Subject", description AS "Description", status AS "Status"
                FROM public.workflow_requests
                WHERE school_id = {school} AND id = {id} AND request_type = 'other'
                  AND (subject = {AssignmentRequestSubject} OR starts_with(subject, {DepartmentRequestPrefix}))
                FOR UPDATE
                """).ToListAsync(ct)).SingleOrDefault();
            if (request == null) return NotFound();
            var department = request.Subject != AssignmentRequestSubject;
            var (_, roleError) = await ResolveSchool(school, department ? Teaching : AssignmentReview, ct);
            if (roleError != null) return roleError;
            if (request.RequesterId == null || request.RequesterId == ActorId) return Forbid();
            if (request.Status != "submitted")
                return Problem(statusCode: 409, title: "Đề xuất đã được xử lý.");

            var reviewStep = await Db.Database.SqlQuery<bool>($"""
                SELECT EXISTS (SELECT 1 FROM public.approval_steps WHERE request_id = {id}
                    AND step_no = 1 AND status = 'pending'
                    AND assigned_role_code = {(department ? "academic_affairs" : "school_management")}) AS "Value"
                """).SingleAsync(ct);
            if (!reviewStep) return Problem(statusCode: 409, title: "Không có bước duyệt phù hợp cho đề xuất.");

            object? result = null;
            if (input.Decision == "approved")
            {
                AssignmentProposal? proposal;
                try
                {
                    if (department)
                    {
                        var change = JsonSerializer.Deserialize<DepartmentProposal>(request.Description, ProposalJson);
                        if (change?.Revision == null) return Problem(statusCode: 409, title: "Đề xuất cũ cần được gửi lại.");
                        var assignment = await ScopedAssignments(school).AsNoTracking()
                            .SingleOrDefaultAsync(row => row.Id == change.AssignmentId, ct);
                        if (assignment == null) return NotFound();
                        proposal = new(change.AssignmentId, new(assignment.ClassId, assignment.SubjectId,
                            change.ProposedStaffId, assignment.SemesterId, change.WeeklyPeriods, "active", change.Revision));
                    }
                    else
                        proposal = JsonSerializer.Deserialize<AssignmentProposal>(request.Description, ProposalJson);
                }
                catch (JsonException)
                {
                    return Problem(statusCode: 409, title: "Đề xuất không còn đúng định dạng.");
                }
                if (proposal?.Input is not { Status: "active", WeeklyPeriods: > 0 })
                    return Problem(statusCode: 409, title: "Phân công đề xuất không hợp lệ.");
                var saved = await StoreAssignment(proposal.AssignmentId, proposal.Input, school, queueActivation: false, ct);
                if (saved is not ObjectResult { StatusCode: 200 or 201 } applied) return saved;
                result = applied.Value;
            }

            await Db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE public.workflow_requests SET status = {input.Decision}, decided_at = {UtcNow} WHERE id = {id};
                UPDATE public.approval_steps SET status = {input.Decision}, acted_by = {ActorId}, acted_at = {UtcNow}, comment = {reason}
                WHERE request_id = {id} AND step_no = 1;
                INSERT INTO public.workflow_events (request_id, actor_id, event_type, old_status, new_status, note)
                VALUES ({id}, {ActorId}, {input.Decision}, {request.Status}, {input.Decision}, {reason});
                """, ct);
            return Ok(new { id, status = input.Decision, assignment = result });
        }, ct);
    }
}