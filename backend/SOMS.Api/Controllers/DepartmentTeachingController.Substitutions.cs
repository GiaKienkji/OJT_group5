using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace SOMS.Api.Controllers;

public sealed partial class DepartmentTeachingController
{
    [HttpGet("{departmentId:guid}/substitution-slots")]
    public async Task<IActionResult> GetSubstitutionSlots(Guid departmentId, DateOnly date, CancellationToken ct)
    {
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();
        if (date == default) return BadRequest("Chọn ngày dạy thay.");

        return Ok(await EligibleSubstitutionSlots(department, date).OrderBy(row => row.Label).ToListAsync(ct));
    }

    [HttpPost("{departmentId:guid}/substitutions")]
    public async Task<IActionResult> ProposeSubstitution(Guid departmentId, ProposedSubstitution input, CancellationToken ct)
    {
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();
        if (input.Date == default) return BadRequest("Chọn ngày dạy thay.");

        var slot = await EligibleSubstitutionSlots(department, input.Date)
            .SingleOrDefaultAsync(row => row.Id == input.SlotId, ct);
        if (slot is null) return NotFound();
        if (slot.OriginalStaffId == input.StaffId) return BadRequest("Chọn giáo viên khác để dạy thay.");

        var id = Guid.NewGuid();
        var affected = await db.Database.ExecuteSqlInterpolatedAsync($"""
            WITH proposal AS (
            INSERT INTO public.substitutions (id, original_slot_id, on_date, substitute_staff_id, status)
            SELECT {id}, {slot.Id}, {input.Date}, st.id, 'proposed'
            FROM public.staff st
            WHERE st.id = {input.StaffId} AND st.department_id = {department.Id}
              AND st.school_id = {department.SchoolId} AND st.kind = 'teacher' AND st.employment_status = 'active'
              AND (st.started_on IS NULL OR st.started_on <= {input.Date})
              AND (st.ended_on IS NULL OR st.ended_on >= {input.Date})
              AND NOT EXISTS (
                  SELECT 1 FROM public.workflow_requests w WHERE w.school_id = st.school_id AND w.staff_id = st.id
                    AND w.request_type = 'teacher_leave' AND w.status IN ('approved', 'completed')
                    AND w.starts_on <= {input.Date} AND (w.ends_on IS NULL OR w.ends_on >= {input.Date})
              )
              AND NOT EXISTS (
                  SELECT 1 FROM public.timetable_slots own
                  JOIN public.timetable_versions v ON v.id = own.version_id AND v.status = 'published'
                  JOIN public.teaching_assignments ta ON ta.id = own.teaching_assignment_id AND ta.staff_id = st.id
                  JOIN public.semesters term ON term.id = v.semester_id
                  WHERE own.weekday = {slot.Weekday} AND own.period_id = {slot.PeriodId}
                    AND {input.Date} BETWEEN term.start_date AND term.end_date
              )
              AND NOT EXISTS (
                  SELECT 1 FROM public.substitutions sub
                  JOIN public.timetable_slots other ON other.id = sub.original_slot_id
                  WHERE sub.substitute_staff_id = st.id AND sub.on_date = {input.Date}
                    AND other.period_id = {slot.PeriodId} AND sub.status = 'confirmed'
              )
            ON CONFLICT (original_slot_id, on_date) DO NOTHING
            RETURNING id, original_slot_id, on_date, substitute_staff_id
            ), source AS (
                INSERT INTO public.schedule_change_requests
                    (id, school_id, requester_id, slot_id, request_type, proposed_date, reason, status)
                SELECT p.id, {department.SchoolId}, {ActorId}, p.original_slot_id, 'substitution', p.on_date,
                       concat('Đề xuất dạy thay · ', {slot.Label}, ' · ', teacher.full_name), 'submitted'
                FROM proposal p JOIN public.staff teacher ON teacher.id = p.substitute_staff_id
                RETURNING id, reason
            )
            INSERT INTO public.notifications (user_id, title, message, kind, payload)
            SELECT DISTINCT m.user_id, 'Đề xuất dạy thay', source.reason, 'academic_substitution_proposal',
                   jsonb_build_object('requestId', source.id)
            FROM source JOIN public.school_memberships m ON m.school_id = {department.SchoolId}
            WHERE m.role_code = 'academic_affairs' AND m.status = 'active'
              AND (m.valid_from IS NULL OR m.valid_from <= CURRENT_DATE)
              AND (m.valid_to IS NULL OR m.valid_to >= CURRENT_DATE)
            """, ct);
        if (affected == 0 && !await db.Database.SqlQuery<Guid>($"""
            SELECT id AS "Value" FROM public.substitutions WHERE id = {id}
            """).AnyAsync(ct))
            return Conflict("Ca đã có đề xuất hoặc giáo viên không rảnh.");
        return StatusCode(201, new { id });
    }

    private IQueryable<DepartmentSlot> EligibleSubstitutionSlots(DepartmentScope department, DateOnly date) =>
        db.Database.SqlQuery<DepartmentSlot>($"""
            SELECT slot.id AS "Id", ta.staff_id AS "OriginalStaffId", slot.weekday::integer AS "Weekday",
                   slot.period_id AS "PeriodId",
                   concat(c.name, ' · ', subject.subject_name, ' · Tiết ', p.period_no, ' · ', p.shift) AS "Label"
            FROM public.timetable_slots slot
            JOIN public.timetable_versions v ON v.id = slot.version_id AND v.status = 'published'
            JOIN public.teaching_assignments ta ON ta.id = slot.teaching_assignment_id AND ta.semester_id = v.semester_id
            JOIN public.semesters term ON term.id = v.semester_id
            JOIN public.classes c ON c.id = ta.class_id AND c.school_id = {department.SchoolId}
            JOIN public.schools sc ON sc.id = c.school_id
            JOIN public.staff st ON st.id = ta.staff_id AND st.school_id = sc.id AND st.department_id = {department.Id}
            JOIN public.subjects subject ON subject.id = ta.subject_id
            JOIN public.period_definitions p ON p.id = slot.period_id AND p.school_id = sc.id
            WHERE slot.weekday = EXTRACT(ISODOW FROM CAST({date} AS date))
              AND {date} BETWEEN term.start_date AND term.end_date
              AND (({date} + p.starts_at) AT TIME ZONE sc.timezone) > now()
              AND NOT EXISTS (
                  SELECT 1 FROM public.attendance_sessions session
                  WHERE session.session_date = {date} AND session.status = 'finalized'
                    AND (session.slot_id = slot.id OR (session.slot_id IS NULL AND session.teaching_assignment_id = ta.id))
              )
            """);

    public sealed record ProposedSubstitution(Guid SlotId, Guid StaffId, DateOnly Date);
    public sealed record DepartmentSlot(Guid Id, Guid OriginalStaffId, int Weekday, Guid PeriodId, string Label);
}
