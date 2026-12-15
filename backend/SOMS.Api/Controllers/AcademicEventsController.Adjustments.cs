using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Common.Security;
using SOMS.Application.Modules.Academic;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

public sealed partial class AcademicEventsController
{
    private const string ApproveScheduling = PermissionCodes.SchedulingApprove;

    public record AdjustmentInput(Guid SlotId, DateOnly OnDate, Guid? OtherSlotId, Guid? SubstituteStaffId,
        Guid? SourceRequestId, Guid? LeaveRequestId, string? Reason, uint? Revision = null);
    public record AdjustmentDecision(string? Reason);
    public record AdjustmentRow(Guid Id, Guid SlotId, DateOnly OnDate, Guid? OtherSlotId, Guid? SubstituteStaffId,
        Guid? SourceRequestId, Guid? LeaveRequestId, Guid RequesterId, string Status, string? Reason,
        string? Decision, Guid? DecidedBy, DateTimeOffset? DecidedAt, string? Details,
        string RequesterName, string? ReviewerName, string? SubstituteName, DateTimeOffset CreatedAt,
        DateTimeOffset? RevokedAt, string? RevokedBy, string? RevocationReason, string? RevocationDetails, uint Revision);
    public record ScheduleRequestRow(Guid Id, string Kind, Guid? SlotId, Guid? StaffId, DateOnly? From,
        DateOnly? To, string Status, string Reason);

    [HttpGet("schedule-requests")]
    public async Task<IActionResult> ScheduleRequests(DateOnly onDate, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, Scheduling, ct);
        if (error != null) return error;
        if (onDate == default) return BadRequest();
        return Ok(await ScheduleRequestRows(school, onDate).ToListAsync(ct));
    }

    private IQueryable<ScheduleRequestRow> ScheduleRequestRows(Guid school, DateOnly onDate) =>
        Db.Database.SqlQuery<ScheduleRequestRow>($"""
            SELECT id AS "Id", request_type AS "Kind", slot_id AS "SlotId", NULL::uuid AS "StaffId",
                proposed_date AS "From", proposed_date AS "To", status AS "Status", reason AS "Reason"
            FROM public.schedule_change_requests
            WHERE school_id = {school} AND (proposed_date IS NULL OR proposed_date = {onDate})
            UNION ALL
            SELECT id, request_type, NULL::uuid, staff_id, starts_on, ends_on, status, subject
            FROM public.workflow_requests
            WHERE school_id = {school} AND request_type = 'teacher_leave' AND status IN ('approved', 'completed')
              AND starts_on <= {onDate} AND (ends_on IS NULL OR ends_on >= {onDate})
            ORDER BY "Kind", "Id"
            """);

    [HttpGet("adjustments")]
    public async Task<IActionResult> Adjustments(DateOnly? onDate, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchoolForAny(schoolId, [Scheduling, ApproveScheduling], ct);
        return error ?? Ok(await AdjustmentRows(school, onDate, null).ToListAsync(ct));
    }

    [HttpPost("adjustments")]
    public Task<IActionResult> CreateAdjustment(AdjustmentInput input, Guid? schoolId, CancellationToken ct) =>
        SaveAdjustment(null, input, schoolId, ct);

    [HttpPut("adjustments/{id:guid}")]
    public Task<IActionResult> UpdateAdjustment(Guid id, AdjustmentInput input, Guid? schoolId, CancellationToken ct) =>
        SaveAdjustment(id, input, schoolId, ct);

    private async Task<IActionResult> SaveAdjustment(Guid? id, AdjustmentInput input, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, Scheduling, ct);
        if (error != null) return error;
        if (input.OnDate == default || input.SlotId == Guid.Empty || input.OtherSlotId == input.SlotId
            || input.OtherSlotId.HasValue == input.SubstituteStaffId.HasValue
            || input.SourceRequestId.HasValue && input.LeaveRequestId.HasValue || input.Reason?.Length > 1000)
            return Problem(statusCode: 400, title: "Thông tin phương án chưa hợp lệ.");
        return await InTransaction(async () =>
        {
            await LockSchoolSchedule(school, ct);
            var events = await schedule.Between(school, input.OnDate, input.OnDate, ct);
            var lesson = events.SingleOrDefault(item => item.Kind == "lesson" && item.Id == input.SlotId);
            if (lesson == null) return NotFound();
            if (input.OtherSlotId is Guid other && !await Db.Database.SqlQuery<bool>($"""
                SELECT EXISTS (SELECT 1 FROM public.timetable_slots WHERE id = {other} AND version_id = {lesson.VersionId}
                    AND weekday = {(input.OnDate.DayOfWeek == DayOfWeek.Sunday ? 7 : (int)input.OnDate.DayOfWeek)}) AS "Value"
                """).SingleAsync(ct)) return NotFound();
            if (input.SubstituteStaffId is Guid staff &&
                (staff == lesson.OriginalStaffId || (await TeachersOn(school, input.OnDate, ct)).All(teacher => teacher.Id != staff)))
                return Problem(statusCode: 400, title: "Giáo viên thay không đủ điều kiện.");
            if (input.SubstituteStaffId is Guid substitute && !IsFree(substitute, lesson, events))
                return Problem(statusCode: 409, title: "Giáo viên thay đã có lịch trong ca này.");
            if (input.SubstituteStaffId.HasValue && await LessonLocked(lesson, ct))
                return Problem(statusCode: 409, title: "Ca đã bắt đầu hoặc đã chốt điểm danh.");
            if (!await SourceValid(school, input, lesson, ct)) return NotFound();
            var key = id ?? Guid.NewGuid();
            if (id.HasValue)
            {
                var old = await AdjustmentRows(school, null, id).SingleOrDefaultAsync(ct);
                if (old == null) return NotFound();
                if (old.RequesterId != ActorId) return Forbid();
                if (old.Status != "draft" || old.Revision != input.Revision)
                    return Problem(statusCode: 409, title: "Phương án đã thay đổi hoặc không còn là bản nháp. Hãy tải lại.");
                await Db.Database.ExecuteSqlInterpolatedAsync($"""
                    UPDATE public.workflow_requests SET description = {input.Reason}, starts_on = {input.OnDate},
                        ends_on = {input.OnDate} WHERE id = {key}
                    """, ct);
            }
            else
            {
                await Db.Database.ExecuteSqlInterpolatedAsync($"""
                    INSERT INTO public.workflow_requests (id, school_id, requester_id, request_type, subject,
                        description, starts_on, ends_on, status)
                    VALUES ({key}, {school}, {ActorId}, 'schedule_change', 'Điều chỉnh lịch',
                        {input.Reason}, {input.OnDate}, {input.OnDate}, 'draft')
                    """, ct);
            }
            await Db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO public.academic_schedule_adjustments
                    (id, source_request_id, leave_request_id, slot_id, on_date, other_slot_id, substitute_staff_id)
                VALUES ({key}, {input.SourceRequestId}, {input.LeaveRequestId}, {input.SlotId},
                    {input.OnDate}, {input.OtherSlotId}, {input.SubstituteStaffId})
                ON CONFLICT (id) DO UPDATE SET source_request_id = EXCLUDED.source_request_id,
                    leave_request_id = EXCLUDED.leave_request_id, slot_id = EXCLUDED.slot_id, on_date = EXCLUDED.on_date,
                    other_slot_id = EXCLUDED.other_slot_id, substitute_staff_id = EXCLUDED.substitute_staff_id
                """, ct);
            return Ok(await AdjustmentRows(school, null, key).SingleAsync(ct));
        }, ct);
    }

    [HttpPost("adjustments/{id:guid}/submit")]
    public Task<IActionResult> SubmitAdjustment(Guid id, Guid? schoolId, CancellationToken ct) =>
        TransitionAdjustment(id, "submitted", null, schoolId, ct);

    [HttpPost("adjustments/{id:guid}/approve")]
    public Task<IActionResult> ApproveAdjustment(Guid id, Guid? schoolId, CancellationToken ct) =>
        TransitionAdjustment(id, "completed", null, schoolId, ct);

    [HttpPost("adjustments/{id:guid}/reject")]
    public Task<IActionResult> RejectAdjustment(Guid id, AdjustmentDecision input, Guid? schoolId, CancellationToken ct) =>
        TransitionAdjustment(id, "rejected", input.Reason?.Trim(), schoolId, ct);

    private async Task<IActionResult> TransitionAdjustment(Guid id, string next, string? reason, Guid? schoolId, CancellationToken ct)
    {
        var submitting = next == "submitted";
        var (school, error) = await ResolveSchool(schoolId, submitting ? Scheduling : ApproveScheduling, ct);
        if (error != null) return error;
        if (next == "rejected" && (string.IsNullOrWhiteSpace(reason) || reason.Length > 1000))
            return Problem(statusCode: 400, title: "Nhập lý do từ chối.");
        return await InTransaction(async () =>
        {
            await LockSchoolSchedule(school, ct);
            var row = await AdjustmentRows(school, null, id).SingleOrDefaultAsync(ct);
            if (row == null) return NotFound();
            if ((row.RequesterId == ActorId) != submitting) return Forbid();
            if (row.Status == next) return Ok(row);
            if (row.Status != (submitting ? "draft" : "submitted"))
                return Problem(statusCode: 409, title: "Trạng thái phương án đã thay đổi.");
            if ((submitting || next == "completed") &&
                await CheckAndApplyAdjustment(school, row, apply: !submitting, ct) is IActionResult conflict)
                return conflict;
            if (submitting)
                await Db.Database.ExecuteSqlInterpolatedAsync($"""
                    INSERT INTO public.approval_steps (request_id, step_no, assigned_role_code, status)
                    VALUES ({id}, 1, 'school_management', 'pending')
                    """, ct);
            else
            {
                if (next == "rejected" && row.SourceRequestId is Guid sourceId)
                {
                    await Db.Database.ExecuteSqlInterpolatedAsync($"""
                        WITH declined AS (
                            UPDATE public.schedule_change_requests SET status = 'rejected'
                            WHERE id = {sourceId} AND school_id = {school} AND status IN ('submitted','reviewing','approved')
                            RETURNING requester_id
                        )
                        INSERT INTO public.notifications (user_id, title, message, kind, payload)
                        SELECT requester_id, 'Yêu cầu điều chỉnh lịch bị từ chối', {reason}, 'academic_schedule_rejected',
                               jsonb_build_object('requestId', {sourceId})
                        FROM declined WHERE requester_id IS NOT NULL;
                        DELETE FROM public.substitutions WHERE id = {sourceId} AND status = 'proposed'
                          AND original_slot_id = {row.SlotId} AND on_date = {row.OnDate}
                        """, ct);
                }
                var decision = next == "completed" ? "approved" : "rejected";
                await Db.Database.ExecuteSqlInterpolatedAsync($"""
                    UPDATE public.approval_steps SET status = {decision}, acted_by = {ActorId},
                        acted_at = {UtcNow}, comment = {reason}
                    WHERE request_id = {id} AND step_no = 1
                    """, ct);
            }
            await Db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE public.workflow_requests SET status = {next},
                    submitted_at = CASE WHEN {submitting} THEN {UtcNow} ELSE submitted_at END,
                    decided_at = CASE WHEN {submitting} THEN NULL ELSE {UtcNow} END
                WHERE id = {id}
                """, ct);
            await Db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO public.workflow_events (request_id, actor_id, event_type, old_status, new_status, note)
                VALUES ({id}, {ActorId}, {next}, {row.Status}, {next}, {reason})
                """, ct);
            return Ok(await AdjustmentRows(school, null, id).SingleAsync(ct));
        }, ct);
    }

    private async Task<IActionResult?> CheckAndApplyAdjustment(Guid school, AdjustmentRow row, bool apply, CancellationToken ct)
    {
        var events = await schedule.Between(school, row.OnDate, row.OnDate, ct);
        var first = events.SingleOrDefault(item => item.Kind == "lesson" && item.Id == row.SlotId);
        var other = events.SingleOrDefault(item => item.Kind == "lesson" && item.Id == row.OtherSlotId);
        var input = new AdjustmentInput(row.SlotId, row.OnDate, row.OtherSlotId, row.SubstituteStaffId,
            row.SourceRequestId, row.LeaveRequestId, row.Reason);
        if (first == null || await LessonLocked(first, ct) || !await SourceValid(school, input, first, ct)
            || row.OtherSlotId.HasValue && (other == null || first.VersionId != other.VersionId || await LessonLocked(other, ct)))
            return Problem(statusCode: 409, title: "Yêu cầu hoặc ca học đã thay đổi hay bị khóa.");
        var ids = other == null ? new[] { first.Id } : new[] { first.Id, other.Id };
        if (events.Any(item => ids.Contains(item.Id) && item.StaffId != item.OriginalStaffId)
            || await Db.Database.SqlQuery<bool>($"""
                SELECT EXISTS (SELECT 1 FROM public.academic_slot_moves WHERE slot_id = ANY({ids})
                    AND on_date = {row.OnDate}) AS "Value"
                """).SingleAsync(ct))
            return Problem(statusCode: 409, title: "Ca đã có điều chỉnh.");
        ScheduleOccurrence[] before = other == null ? [first] : [first, other];
        ScheduleOccurrence[] after = other == null ? [first with { StaffId = row.SubstituteStaffId }]
            : [Move(first, other), Move(other, first)];
        var classIds = after.Select(item => item.ClassId).Distinct().ToArray();
        if (await LockClasses(school, classIds, ct) != classIds.Length)
            return Problem(statusCode: 409, title: "Lớp học đã thay đổi.");
        var available = await TeachersOn(school, row.OnDate, ct);
        var rooms = await Db.Database.SqlQuery<TimetableRoomOption>($"""
            SELECT id AS "Id", code AS "Code", name AS "Name", capacity AS "Capacity"
            FROM public.rooms WHERE school_id = {school} AND status = 'available' AND id = ANY({after.Select(item => item.RoomId!.Value).Distinct().ToArray()})
            """).ToListAsync(ct);
        var exceptions = await schedule.Exceptions(school, row.OnDate, row.OnDate, ct);
        var invigilators = (await schedule.Invigilators(school, events.Where(item => item.Kind == "exam")
            .Select(item => item.Id).ToArray(), ct)).ToLookup(item => item.ExamId, item => item.StaffId);
        foreach (var item in after)
        {
            var room = rooms.SingleOrDefault(room => room.Id == item.RoomId);
            if (item.StaffId == first.OriginalStaffId && other == null
                || available.All(teacher => teacher.Id != item.StaffId)
                || room == null || room.Capacity is int capacity && await Db.Set<ClassEnrollment>()
                    .CountAsync(enrollment => enrollment.ClassId == item.ClassId && enrollment.EnrolledOn <= row.OnDate
                        && (enrollment.LeftOn == null || enrollment.LeftOn > row.OnDate), ct) > capacity)
                return Problem(statusCode: 409, title: "Giáo viên hoặc phòng không khả dụng.");
            var start = TimeOnly.FromDateTime(TimeZoneInfo.ConvertTimeBySystemTimeZoneId(item.StartsAt, item.Timezone).DateTime);
            var end = TimeOnly.FromDateTime(TimeZoneInfo.ConvertTimeBySystemTimeZoneId(item.EndsAt, item.Timezone).DateTime);
            if (exceptions.Any(exception => exception.RoomId == null ||
                exception.RoomId == item.RoomId && exception.StartsAt < end && start < exception.EndsAt))
                return Problem(statusCode: 409, title: "Phương án rơi vào ngày nghỉ hoặc giờ khóa phòng.");
            var conflict = events.Where(existing => existing.Kind != "lesson" || !ids.Contains(existing.Id))
                .Concat(after.Where(existing => existing.Id != item.Id))
                .FirstOrDefault(existing => (existing.ClassId == item.ClassId || existing.StaffId == item.StaffId
                    || existing.RoomId == item.RoomId || existing.Kind == "exam" && item.StaffId is Guid staff
                        && invigilators[existing.Id].Contains(staff)) && AcademicScheduleStore.Overlaps(item.StartsAt, item.EndsAt, existing));
            if (conflict != null) return ConflictWith(conflict);
        }
        if (!apply) return null;

        if (other == null)
        {
            await Db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO public.substitutions (id, request_id, original_slot_id, on_date, substitute_staff_id, confirmed_by, status, academic_adjustment_id)
                VALUES ({Guid.NewGuid()}, {row.SourceRequestId}, {first.Id}, {row.OnDate}, {row.SubstituteStaffId}, {ActorId}, 'confirmed', {row.Id})
                ON CONFLICT (original_slot_id, on_date) DO UPDATE SET request_id = EXCLUDED.request_id,
                    substitute_staff_id = EXCLUDED.substitute_staff_id, confirmed_by = EXCLUDED.confirmed_by, status = 'confirmed',
                    academic_adjustment_id = EXCLUDED.academic_adjustment_id, tv3_acknowledged_at = NULL
                """, ct);
        }
        else
        {
            await Db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO public.academic_slot_moves (slot_id, on_date, target_slot_id, adjustment_id)
                VALUES ({first.Id}, {row.OnDate}, {other.Id}, {row.Id}),
                       ({other.Id}, {row.OnDate}, {first.Id}, {row.Id})
                """, ct);
        }
        var updated = (await schedule.Lessons(school, row.OnDate, row.OnDate, ct)).Where(item => ids.Contains(item.Id));
        var details = new { Before = before, After = updated.ToArray() };
        var json = JsonSerializer.Serialize(details, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        await Db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.academic_schedule_adjustments SET applied_details = CAST({json} AS jsonb) WHERE id = {row.Id}
            """, ct);
        if (row.SourceRequestId is Guid source)
            await Db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE public.schedule_change_requests SET status = 'completed' WHERE id = {source} AND school_id = {school}
                """, ct);
        await Audit(school, "academic_schedule_adjustments", row.Id, "UPDATE", details, ct);
        var staffIds = before.Concat(after).Select(item => item.StaffId).OfType<Guid>().Distinct().ToArray();
        await PublishScheduleNotice(school, row.Id, row.Id, row.OnDate, classIds, staffIds, revoked: false, ct);
        return null;
    }

    private async Task PublishScheduleNotice(Guid school, Guid eventId, Guid? adjustmentId, DateOnly onDate,
        Guid[] classIds, Guid[] staffIds, bool revoked, CancellationToken ct)
    {
        var today = await SchoolToday(school, ct);
        var recipients = await Db.Database.SqlQuery<Guid>($"""
            WITH affected_students AS (
                SELECT s.id, s.user_id
                FROM public.class_enrollments e
                JOIN public.students s ON s.id = e.student_id AND s.school_id = {school}
                WHERE e.class_id = ANY({classIds}) AND e.enrolled_on <= {onDate}
                    AND (e.left_on IS NULL OR e.left_on > {onDate})
            ), candidates AS (
                SELECT user_id, {PermissionCodes.StudentTimetableView} AS permission FROM affected_students
                UNION
                SELECT g.user_id, {PermissionCodes.ParentAcademicsView}
                FROM affected_students s
                JOIN public.student_guardians sg ON sg.student_id = s.id
                    AND sg.verified_at IS NOT NULL AND sg.can_view_academics
                JOIN public.guardians g ON g.id = sg.guardian_id AND g.school_id = {school}
                UNION
                SELECT t.user_id, {PermissionCodes.TeachingScheduleView}
                FROM public.staff t WHERE t.school_id = {school} AND t.id = ANY({staffIds})
            )
            SELECT DISTINCT c.user_id AS "Value" FROM candidates c
            JOIN public.school_memberships m ON m.school_id = {school} AND m.user_id = c.user_id
            JOIN public.role_permissions rp ON rp.role_code = m.role_code AND rp.permission_code = c.permission
            WHERE m.status = 'active' AND (m.valid_from IS NULL OR m.valid_from <= {today})
                AND (m.valid_to IS NULL OR m.valid_to >= {today})
            """).ToArrayAsync(ct);
        var payload = JsonSerializer.Serialize(new { adjustmentId, onDate, revoked });
        await notifications.PublishInAppAsync(eventId, recipients,
            revoked ? "academic_substitution_revoked" : "academic_schedule_adjustment",
            revoked ? "Ca dạy thay đã được hủy" : "Lịch học đã được điều chỉnh",
            $"Lịch ngày {onDate:dd/MM/yyyy} đã thay đổi. Vui lòng kiểm tra thời khóa biểu cập nhật.", payload, ct);
    }

    private static ScheduleOccurrence Move(ScheduleOccurrence lesson, ScheduleOccurrence target) =>
        lesson with { StartsAt = target.StartsAt, EndsAt = target.EndsAt, RoomId = target.RoomId, RoomCode = target.RoomCode };

    private async Task<bool> SourceValid(Guid school, AdjustmentInput input, ScheduleOccurrence lesson, CancellationToken ct)
    {
        if (input.SourceRequestId is Guid source)
            return await Db.Database.SqlQuery<bool>($"""
                SELECT EXISTS (SELECT 1 FROM public.schedule_change_requests WHERE id = {source} AND school_id = {school}
                    AND slot_id = {input.SlotId} AND (proposed_date IS NULL OR proposed_date = {input.OnDate})
                    AND request_type = {(input.OtherSlotId.HasValue ? "swap" : "substitution")}
                    AND status IN ('submitted', 'reviewing', 'approved')) AS "Value"
                """).SingleAsync(ct);
        if (input.LeaveRequestId is Guid leave)
            return await Db.Database.SqlQuery<bool>($"""
                SELECT EXISTS (SELECT 1 FROM public.workflow_requests WHERE id = {leave} AND school_id = {school}
                    AND staff_id = {lesson.OriginalStaffId} AND request_type = 'teacher_leave' AND status IN ('approved', 'completed')
                    AND starts_on <= {input.OnDate} AND (ends_on IS NULL OR ends_on >= {input.OnDate})) AS "Value"
                """).SingleAsync(ct);
        return true;
    }

    private IQueryable<AdjustmentRow> AdjustmentRows(Guid school, DateOnly? date, Guid? id) =>
        Db.Database.SqlQuery<AdjustmentRow>($"""
            SELECT a.id AS "Id", a.slot_id AS "SlotId", a.on_date AS "OnDate", a.other_slot_id AS "OtherSlotId",
                a.substitute_staff_id AS "SubstituteStaffId", a.source_request_id AS "SourceRequestId",
                a.leave_request_id AS "LeaveRequestId", w.requester_id AS "RequesterId", w.status AS "Status",
                w.description AS "Reason", step.comment AS "Decision", step.acted_by AS "DecidedBy",
                step.acted_at AS "DecidedAt", a.applied_details::text AS "Details",
                requester.full_name AS "RequesterName", reviewer.full_name AS "ReviewerName",
                substitute.full_name AS "SubstituteName", w.created_at AS "CreatedAt", revoke.revoked_at AS "RevokedAt",
                revoker.full_name AS "RevokedBy", revoke.reason AS "RevocationReason", revoke.details::text AS "RevocationDetails",
                w.xmin::text::bigint AS "Revision"
            FROM public.academic_schedule_adjustments a JOIN public.workflow_requests w ON w.id = a.id
            JOIN public.profiles requester ON requester.id = w.requester_id
            LEFT JOIN public.approval_steps step ON step.request_id = w.id AND step.step_no = 1
            LEFT JOIN public.profiles reviewer ON reviewer.id = step.acted_by
            LEFT JOIN public.staff substitute ON substitute.id = a.substitute_staff_id AND substitute.school_id = w.school_id
            LEFT JOIN public.academic_substitution_revocations revoke ON revoke.adjustment_id = a.id AND revoke.school_id = w.school_id
            LEFT JOIN public.profiles revoker ON revoker.id = revoke.actor_id
            WHERE w.school_id = {school} AND (CAST({date} AS date) IS NULL OR a.on_date = {date})
                AND (CAST({id} AS uuid) IS NULL OR a.id = {id})
            ORDER BY a.on_date DESC, w.created_at DESC
            """);
}
