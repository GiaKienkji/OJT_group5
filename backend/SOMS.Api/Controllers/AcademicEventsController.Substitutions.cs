using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Modules.Academic;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

public sealed partial class AcademicEventsController
{
    [HttpGet("substitutions/affected-lessons")]
    public async Task<IActionResult> AffectedLessons(DateOnly onDate, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, Scheduling, ct);
        if (error != null) return error;
        if (onDate == default) return Problem(statusCode: 400, title: "Chọn ngày cần dạy thay.");

        var sources = (await ScheduleRequestRows(school, onDate).ToListAsync(ct))
            .Where(item => item.Kind == "teacher_leave").ToLookup(item => item.StaffId);
        var adjustments = await AdjustmentRows(school, onDate, null).ToListAsync(ct);
        var scheduled = adjustments.Where(item => item.Status is "draft" or "submitted")
            .SelectMany(item => new[] { item.SlotId, item.OtherSlotId ?? item.SlotId }).ToHashSet();
        var lessons = await schedule.Lessons(school, onDate, onDate, ct);
        return Ok(lessons.Where(lesson => lesson.StaffId == lesson.OriginalStaffId && !scheduled.Contains(lesson.Id))
            .Select(lesson => new { Lesson = lesson, Source = sources[lesson.OriginalStaffId].FirstOrDefault(),
                CanArrange = lesson.StartsAt > UtcNow })
            .Where(item => item.Source != null));
    }

    [HttpGet("substitutions/sessions")]
    public async Task<IActionResult> Sessions(DateOnly onDate, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchoolForAny(schoolId, [Scheduling, ApproveScheduling], ct);
        if (error != null) return error;
        if (onDate == default) return Problem(statusCode: 400, title: "Chọn ngày cần dạy thay.");
        return Ok(await schedule.Lessons(school, onDate, onDate, ct));
    }

    [HttpGet("substitutions")]
    public async Task<IActionResult> Substitutions(DateOnly onDate, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, Scheduling, ct);
        if (error != null) return error;
        if (onDate == default) return Problem(statusCode: 400, title: "Chọn ngày cần dạy thay.");
        return Ok(await SubstitutionRows(school, onDate, null).ToListAsync(ct));
    }

    [HttpGet("sessions/{id:guid}/substitute-candidates")]
    public async Task<IActionResult> Candidates(Guid id, DateOnly onDate, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, Scheduling, ct);
        if (error != null) return error;
        if (onDate == default) return Problem(statusCode: 400, title: "Chọn ngày cần dạy thay.");
        var events = await schedule.Between(school, onDate, onDate, ct);
        var lesson = events.SingleOrDefault(item => item.Kind == "lesson" && item.Id == id);
        if (lesson == null) return NotFound();
        if (await LessonLocked(lesson, ct))
            return Problem(statusCode: 409, title: "Ca đã bắt đầu hoặc đã chốt điểm danh.");
        var teachers = await TeachersOn(school, onDate, ct);
        var invigilating = await BusyInvigilators(school, lesson, events, ct);
        var available = teachers.Where(teacher => teacher.Id != lesson.OriginalStaffId && !invigilating.Contains(teacher.Id)
            && IsFree(teacher.Id, lesson, events)).ToList();
        var staffIds = available.Select(teacher => teacher.Id).ToArray();
        var assignments = await (from assignment in Db.Set<TeachingAssignment>()
                                 join row in Db.Set<SchoolClass>() on assignment.ClassId equals row.Id
                                 where row.SchoolId == school && assignment.SemesterId == lesson.SemesterId
                                    && assignment.Status == "active" && staffIds.Contains(assignment.StaffId)
                                    && (assignment.ClassId == lesson.ClassId || assignment.SubjectId == lesson.SubjectId)
                                 select new { assignment.StaffId, assignment.ClassId, assignment.SubjectId }).ToListAsync(ct);
        var matches = assignments.ToLookup(item => item.StaffId);
        return Ok(available.Select(teacher => new
        {
            teacher.Id, teacher.Code, teacher.FullName,
            SameClass = matches[teacher.Id].Any(item => item.ClassId == lesson.ClassId),
            SameSubject = matches[teacher.Id].Any(item => item.SubjectId == lesson.SubjectId)
        }).OrderByDescending(item => item.SameClass).ThenByDescending(item => item.SameSubject));
    }

    [HttpPost("substitutions")]
    public Task<IActionResult> AssignSubstitute(SubstitutionInput input, Guid? schoolId, CancellationToken ct) =>
        SaveAdjustment(null, new(input.SlotId, input.OnDate, null, input.StaffId, null, null, null), schoolId, ct);
    [HttpPost("substitutions/{id:guid}/cancel")]
    public async Task<IActionResult> CancelSubstitute(Guid id, CancelSubstitutionInput input, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, Scheduling, ct);
        if (error != null) return error;
        return await InTransaction(async () =>
        {
            await LockSchoolSchedule(school, ct);
            var substitution = (await SubstitutionRows(school, null, id).ToListAsync(ct)).SingleOrDefault();
            if (substitution == null) return NotFound();
            var events = await schedule.Between(school, substitution.OnDate, substitution.OnDate, ct);
            var lesson = events.SingleOrDefault(item => item.Kind == "lesson" && item.Id == substitution.SlotId);
            if (substitution.Revision != input.Revision || substitution.Status != "confirmed"
                || lesson == null || lesson.StaffId != substitution.StaffId || await LessonLocked(lesson, ct))
                return Problem(statusCode: 409, title: "Ca dạy thay đã kết thúc, bị khóa hoặc không còn hiệu lực.");
            var teachers = await TeachersOn(school, substitution.OnDate, ct);
            if (lesson.OriginalStaffId is not Guid original || teachers.All(item => item.Id != original) || !IsFree(original, lesson, events)
                || (await BusyInvigilators(school, lesson, events, ct)).Contains(original))
                return Problem(statusCode: 409, title: "Chưa thể trả ca cho giáo viên gốc vì đang nghỉ, không đủ điều kiện hoặc trùng lịch.");
            var changed = await Db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE public.substitutions SET status = 'cancelled'
                WHERE id = {id} AND xmin::text::bigint = {(long)substitution.Revision} AND status = 'confirmed'
                """, ct);
            if (changed != 1) return Problem(statusCode: 409, title: "Ca dạy thay đã thay đổi.");

            var restored = (await schedule.Lessons(school, substitution.OnDate, substitution.OnDate, ct))
                .SingleOrDefault(item => item.Id == lesson.Id);
            if (restored?.StaffId != original)
                return Problem(statusCode: 409, title: "Lịch đã thay đổi, không thể trả lại ca cho giáo viên gốc.");

            var reason = string.IsNullOrWhiteSpace(input.Reason) ? null : input.Reason.Trim();
            var revocation = Guid.NewGuid();
            var details = new { Before = new[] { lesson }, After = new[] { restored } };
            var snapshot = JsonSerializer.Serialize(details, new JsonSerializerOptions(JsonSerializerDefaults.Web));
            if (substitution.AdjustmentId is Guid adjustment)
            {
                var adjustmentChanged = await Db.Database.ExecuteSqlInterpolatedAsync($"""
                    UPDATE public.workflow_requests SET status = 'cancelled'
                    WHERE id = {adjustment} AND school_id = {school} AND status = 'completed'
                    """, ct);
                if (adjustmentChanged != 1)
                    return Problem(statusCode: 409, title: "Phương án dạy thay đã thay đổi.");
                await Db.Database.ExecuteSqlInterpolatedAsync($"""
                    INSERT INTO public.workflow_events (request_id, actor_id, event_type, old_status, new_status, note)
                    VALUES ({adjustment}, {ActorId}, 'cancelled', 'completed', 'cancelled', {reason})
                    """, ct);
            }
            await Db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO public.academic_substitution_revocations
                    (id, school_id, substitution_id, adjustment_id, on_date, actor_id, revoked_at, reason, details)
                VALUES ({revocation}, {school}, {id}, {substitution.AdjustmentId}, {substitution.OnDate},
                    {ActorId}, {UtcNow}, {reason}, CAST({snapshot} AS jsonb))
                """, ct);
            var recipients = await Db.Database.SqlQuery<Guid>($"""
                SELECT DISTINCT t.user_id AS "Value" FROM public.staff t
                JOIN public.school_memberships m ON m.school_id = t.school_id AND m.user_id = t.user_id
                WHERE t.school_id = {school} AND t.id IN ({original}, {substitution.StaffId})
                  AND m.role_code = 'teacher' AND m.status = 'active'
                  AND (m.valid_from IS NULL OR m.valid_from <= CURRENT_DATE)
                  AND (m.valid_to IS NULL OR m.valid_to >= CURRENT_DATE)
                """).ToArrayAsync(ct);
            await notifications.PublishInAppAsync(id, recipients, "academic_substitution_cancelled",
                "Ca dạy thay đã được hủy",
                $"Lớp {substitution.ClassCode} · {substitution.SubjectName} · {substitution.OnDate:dd/MM/yyyy}. Vui lòng kiểm tra lịch dạy.",
                System.Text.Json.JsonSerializer.Serialize(new { substitutionId = id, onDate = substitution.OnDate }), ct);
            await Audit(school, "substitutions", id, "UPDATE", new { status = "cancelled", original }, ct);
            return Ok(substitution with { Status = "cancelled" });
        }, ct);
    }

    private async Task<bool> LessonLocked(ScheduleOccurrence lesson, CancellationToken ct)
    {
        if (lesson.StartsAt <= UtcNow) return true;
        return (await Db.Database.SqlQuery<bool>($"""
            SELECT EXISTS (
                SELECT 1 FROM public.attendance_sessions a
                JOIN public.timetable_slots sl ON sl.id = {lesson.Id}
                WHERE a.session_date = {lesson.OnDate} AND a.status = 'finalized'
                  AND (a.slot_id = sl.id OR (a.slot_id IS NULL AND a.teaching_assignment_id = sl.teaching_assignment_id))
            )
            """).ToListAsync(ct)).Single();
    }

    private Task<List<TeacherOption>> TeachersOn(Guid school, DateOnly date, CancellationToken ct) =>
        Db.Database.SqlQuery<TeacherOption>($"""
            SELECT st.id AS "Id", st.employee_code AS "Code", st.full_name AS "FullName"
            FROM public.staff st
            WHERE st.school_id = {school} AND st.kind = 'teacher' AND st.employment_status = 'active'
              AND (st.started_on IS NULL OR st.started_on <= {date}) AND (st.ended_on IS NULL OR st.ended_on >= {date})
              AND NOT EXISTS (
                SELECT 1 FROM public.workflow_requests w WHERE w.school_id = {school}
                  AND w.staff_id = st.id AND w.request_type = 'teacher_leave' AND w.status IN ('approved', 'completed')
                  AND w.starts_on <= {date} AND (w.ends_on IS NULL OR w.ends_on >= {date})
              )
            ORDER BY st.full_name, st.id
            """).ToListAsync(ct);

    private async Task<HashSet<Guid>> BusyInvigilators(Guid school, ScheduleOccurrence lesson,
        IEnumerable<ScheduleOccurrence> events, CancellationToken ct)
    {
        var overlapping = events.Where(item => item.Kind == "exam"
            && AcademicScheduleStore.Overlaps(lesson.StartsAt, lesson.EndsAt, item)).Select(item => item.Id).ToArray();
        if (overlapping.Length == 0) return [];
        return (await schedule.Invigilators(school, overlapping, ct)).Select(item => item.StaffId).ToHashSet();
    }

    private static bool IsFree(Guid teacher, ScheduleOccurrence lesson, IEnumerable<ScheduleOccurrence> events) =>
        !events.Any(item => item.Id != lesson.Id && item.StaffId == teacher
            && AcademicScheduleStore.Overlaps(lesson.StartsAt, lesson.EndsAt, item));

    private IQueryable<SubstitutionRow> SubstitutionRows(Guid school, DateOnly? date, Guid? id) =>
        Db.Database.SqlQuery<SubstitutionRow>($"""
            SELECT s.id AS "Id", sl.id AS "SlotId", s.on_date AS "OnDate", t.id AS "StaffId",
                t.full_name AS "TeacherName", c.code AS "ClassCode", sb.subject_name AS "SubjectName", s.status AS "Status",
                s.xmin::text::bigint AS "Revision", s.academic_adjustment_id AS "AdjustmentId"
            FROM public.substitutions s
            JOIN public.timetable_slots sl ON sl.id = s.original_slot_id
            JOIN public.timetable_versions v ON v.id = sl.version_id
            JOIN public.teaching_assignments a ON a.id = sl.teaching_assignment_id AND a.semester_id = v.semester_id
            JOIN public.classes c ON c.id = a.class_id AND c.school_id = {school}
            JOIN public.semesters se ON se.id = v.semester_id AND se.academic_year_id = c.academic_year_id
            JOIN public.academic_years y ON y.id = se.academic_year_id AND y.school_id = {school}
            JOIN public.subjects sb ON sb.id = a.subject_id AND sb.school_id = {school}
            JOIN public.staff t ON t.id = s.substitute_staff_id AND t.school_id = {school}
            WHERE (s.on_date = CAST({date} AS date) OR CAST({date} AS date) IS NULL)
              AND (s.id = CAST({id} AS uuid) OR CAST({id} AS uuid) IS NULL)
            ORDER BY s.on_date, c.code, s.id
            """);
}
