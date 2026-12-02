using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace SOMS.Api.Controllers;

public sealed partial class TeacherGradebookController
{
    [HttpGet("schools/{schoolId:guid}/schedule-changes")]
    public async Task<IActionResult> GetScheduleChanges(Guid schoolId, CancellationToken ct)
    {
        if (!await TeachingSchools().AnyAsync(row => row.SchoolId == schoolId, ct)) return NotFound();
        return Ok(await db.Database.SqlQuery<ScheduleChangeRow>($"""
            SELECT id AS "Id", slot_id AS "SlotId", proposed_date AS "ProposedDate",
                   reason AS "Reason", status AS "Status"
            FROM public.schedule_change_requests
            WHERE school_id = {schoolId} AND requester_id = {ActorId} AND request_type = 'swap'
            ORDER BY created_at DESC
            """).ToListAsync(ct));
    }

    [HttpPost("schools/{schoolId:guid}/schedule-changes")]
    public async Task<IActionResult> SubmitScheduleChange(Guid schoolId, SwapInput input, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, ct);
        if (staff is null) return NotFound();

        var id = Guid.NewGuid();
        var count = await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.schedule_change_requests
                (id, school_id, requester_id, slot_id, request_type, proposed_date, reason, status)
            SELECT {id}, {schoolId}, {ActorId}, s.id, 'swap', {input.ProposedDate}, {input.Reason.Trim()}, 'submitted'
            FROM public.timetable_slots s
            JOIN public.teaching_assignments a ON a.id = s.teaching_assignment_id AND a.staff_id = {staff.StaffId}
            JOIN public.classes c ON c.id = a.class_id AND c.school_id = {schoolId}
            JOIN public.schools sc ON sc.id = c.school_id
            JOIN public.timetable_versions v ON v.id = s.version_id AND v.semester_id = a.semester_id
            JOIN public.semesters term ON term.id = v.semester_id AND term.academic_year_id = c.academic_year_id
            WHERE s.id = {input.SlotId} AND a.status = 'active' AND v.status = 'published'
              AND {input.ProposedDate} BETWEEN term.start_date AND term.end_date
              AND {input.ProposedDate} >= (now() AT TIME ZONE sc.timezone)::date
            ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id
            """, ct);
        return count == 0 ? BadRequest("Tiết học hoặc ngày đề xuất không hợp lệ.") : StatusCode(201, new { id });
    }

    private IQueryable<HomeroomClass> HomeroomClasses(Guid schoolId, Guid staffId) =>
        db.Database.SqlQuery<HomeroomClass>($"""
            SELECT c.id AS "Id", c.name AS "Name"
            FROM public.classes c
            JOIN public.schools sc ON sc.id = c.school_id
            JOIN public.academic_years y ON y.id = c.academic_year_id AND y.school_id = c.school_id
            WHERE c.school_id = {schoolId} AND y.status = 'active'
              AND (
                  EXISTS (
                      SELECT 1 FROM public.academic_homeroom_assignments h
                      WHERE h.class_id = c.id AND h.staff_id = {staffId}
                        AND h.starts_on <= (now() AT TIME ZONE sc.timezone)::date
                        AND (h.ends_before IS NULL OR h.ends_before > (now() AT TIME ZONE sc.timezone)::date)
                  )
                  OR (c.homeroom_staff_id = {staffId} AND NOT EXISTS (
                      SELECT 1 FROM public.academic_homeroom_assignments h WHERE h.class_id = c.id
                  ))
              )
            """);

    [HttpGet("schools/{schoolId:guid}/homeroom")]
    public async Task<IActionResult> GetHomeroomClasses(Guid schoolId, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, ct);
        if (staff is null) return NotFound();
        return Ok(await HomeroomClasses(schoolId, staff.StaffId).OrderBy(row => row.Name).ToListAsync(ct));
    }

    [HttpGet("schools/{schoolId:guid}/homeroom/{classId:guid}/students")]
    public async Task<IActionResult> GetHomeroomStudents(Guid schoolId, Guid classId, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, ct);
        if (staff is null || !await HomeroomClasses(schoolId, staff.StaffId).AnyAsync(row => row.Id == classId, ct))
            return NotFound();

        return Ok(await db.Database.SqlQuery<HomeroomStudent>($"""
            SELECT st.id AS "Id", st.full_name AS "Name", st.student_code AS "Code", st.status AS "Status"
            FROM public.students st
            WHERE st.school_id = {schoolId} AND EXISTS (
                SELECT 1 FROM public.class_enrollments e
                WHERE e.student_id = st.id AND e.class_id = {classId} AND e.status = 'active'
            )
            """).OrderBy(row => row.Name).ToListAsync(ct));
    }

    public sealed record HomeroomClass(Guid Id, string Name);
    public sealed record HomeroomStudent(Guid Id, string Name, string Code, string Status);

    [HttpGet("schools/{schoolId:guid}/homeroom/{classId:guid}/leave-requests")]
    public async Task<IActionResult> GetHomeroomLeaveRequests(Guid schoolId, Guid classId, CancellationToken ct)
    {
        var staff = await TeachingSchools().SingleOrDefaultAsync(row => row.SchoolId == schoolId, ct);
        if (staff is null || !await HomeroomClasses(schoolId, staff.StaffId).AnyAsync(row => row.Id == classId, ct))
            return NotFound();

        return Ok(await db.Database.SqlQuery<HomeroomLeaveRow>($"""
            SELECT r.id AS "Id", st.id AS "StudentId", st.full_name AS "StudentName",
                   r.subject AS "Subject", r.description AS "Description", r.status AS "Status",
                   r.starts_on AS "StartsOn", r.ends_on AS "EndsOn"
            FROM public.workflow_requests r
            JOIN public.students st ON st.id = r.student_id AND st.school_id = r.school_id
            WHERE r.school_id = {schoolId} AND r.request_type = 'student_leave' AND r.status <> 'draft'
              AND EXISTS (
                  SELECT 1 FROM public.class_enrollments e
                  WHERE e.class_id = {classId} AND e.student_id = st.id AND e.status = 'active'
              )
            ORDER BY r.submitted_at DESC NULLS LAST, r.id
            """).ToListAsync(ct));
    }

    public sealed record HomeroomLeaveRow(Guid Id, Guid StudentId, string StudentName,
        string Subject, string? Description, string Status, DateOnly? StartsOn, DateOnly? EndsOn);
    public sealed record SwapInput(Guid SlotId, DateOnly ProposedDate, [Required, StringLength(2000)] string Reason);
    public sealed record ScheduleChangeRow(Guid Id, Guid? SlotId, DateOnly? ProposedDate, string Reason, string Status);
}
