using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace SOMS.Api.Controllers;

public sealed partial class TeacherGradebookController
{
    [HttpGet("assignments/{assignmentId:guid}/schedule")]
    public async Task<IActionResult> GetSchedule(Guid assignmentId, CancellationToken ct)
    {
        if (!await Assignments().AnyAsync(row => row.Id == assignmentId, ct)) return NotFound();
        return Ok(await db.Database.SqlQuery<ScheduleSlot>($"""
            SELECT s.id AS "Id", s.weekday::integer AS "Weekday", s.period_id AS "PeriodId",
                   p.period_no::integer AS "PeriodNumber", p.shift AS "Shift",
                   s.room_id AS "RoomId", term.start_date AS "StartsOn", term.end_date AS "EndsOn"
            FROM public.timetable_slots s
            JOIN public.period_definitions p ON p.id = s.period_id
            JOIN public.timetable_versions v ON v.id = s.version_id
            JOIN public.semesters term ON term.id = v.semester_id
            JOIN public.teaching_assignments a ON a.id = s.teaching_assignment_id AND a.semester_id = term.id
            WHERE a.id = {assignmentId} AND v.status = 'published'
            """).OrderBy(row => row.Weekday).ThenBy(row => row.Shift)
            .ThenBy(row => row.PeriodNumber).ToListAsync(ct));
    }

    [HttpGet("assignments/{assignmentId:guid}/attendance/roster/{date}")]
    public async Task<IActionResult> GetAttendanceRoster(Guid assignmentId, DateOnly date, CancellationToken ct)
    {
        var assignment = await Assignments().SingleOrDefaultAsync(row => row.Id == assignmentId, ct);
        if (assignment is null) return NotFound();
        return Ok(await AttendanceRoster(assignment, date).OrderBy(row => row.Name).ToListAsync(ct));
    }

    private IQueryable<RosterStudent> AttendanceRoster(TeacherAssignment assignment, DateOnly date) =>
        db.Database.SqlQuery<RosterStudent>($"""
            SELECT DISTINCT st.id AS "Id", st.full_name AS "Name"
            FROM public.class_enrollments e
            JOIN public.students st ON st.id = e.student_id AND st.school_id = {assignment.SchoolId}
            JOIN public.semesters term ON term.id = {assignment.SemesterId}
            WHERE e.class_id = {assignment.ClassId} AND e.enrolled_on <= {date}
                AND (e.left_on IS NULL OR e.left_on > {date})
                AND {date} BETWEEN term.start_date AND term.end_date
            """);

    [HttpGet("assignments/{assignmentId:guid}/attendance")]
    [ProducesResponseType(typeof(List<AttendanceRow>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAttendance(Guid assignmentId, CancellationToken ct)
    {
        if (!await Assignments().AnyAsync(row => row.Id == assignmentId, ct)) return NotFound();
        return Ok(await db.Database.SqlQuery<AttendanceRow>($"""
            SELECT s.id AS "SessionId", s.session_date AS "Date", s.slot_id AS "SlotId",
                   s.status AS "SessionStatus", r.student_id AS "StudentId",
                   r.status AS "Status", r.note AS "Note"
            FROM public.attendance_sessions s
            LEFT JOIN public.attendance_records r ON r.session_id = s.id
            WHERE s.teaching_assignment_id = {assignmentId}
            """).OrderByDescending(row => row.Date).ThenBy(row => row.SessionId).ToListAsync(ct));
    }

    [HttpPut("assignments/{assignmentId:guid}/attendance/{slotId:guid}/{date}")]
    [ProducesResponseType(typeof(AttendanceSaved), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public Task<IActionResult> SaveAttendance(Guid assignmentId, Guid slotId, DateOnly date,
        AttendanceInput input, CancellationToken ct)
    {
        if (input.Marks.Any(mark => mark is null || mark.Status is not
                ("present" or "late" or "absent_excused" or "absent_unexcused"))
            || input.Marks.Select(mark => mark.StudentId).Distinct().Count() != input.Marks.Length)
            return Task.FromResult<IActionResult>(BadRequest("Danh sách điểm danh không hợp lệ."));

        return db.Database.CreateExecutionStrategy().ExecuteAsync(async token =>
        {
            await using var tx = await db.Database.BeginTransactionAsync(token);
            var assignment = await Assignments().SingleOrDefaultAsync(row => row.Id == assignmentId, token);
            if (assignment is null) return (IActionResult)NotFound();

            var weekday = date.DayOfWeek == DayOfWeek.Sunday ? 7 : (int)date.DayOfWeek;
            var validSlot = await db.Database.SqlQuery<Guid>($"""
                SELECT s.id AS "Value"
                FROM public.timetable_slots s
                JOIN public.timetable_versions v ON v.id = s.version_id
                JOIN public.semesters term ON term.id = v.semester_id
                JOIN public.academic_years y ON y.id = term.academic_year_id
                JOIN public.schools school ON school.id = y.school_id
                JOIN public.classes c ON c.id = {assignment.ClassId}
                    AND c.school_id = school.id AND c.academic_year_id = y.id
                WHERE s.id = {slotId} AND s.teaching_assignment_id = {assignmentId}
                    AND v.semester_id = {assignment.SemesterId} AND v.status = 'published'
                    AND s.weekday = {weekday} AND {date} BETWEEN term.start_date AND term.end_date
                    AND {date} <= (now() AT TIME ZONE school.timezone)::date
                """).AnyAsync(token);
            if (!validSlot) return BadRequest("Tiết học hoặc ngày điểm danh không hợp lệ.");

            var roster = await AttendanceRoster(assignment, date).Select(row => row.Id).ToListAsync(token);
            if (input.Marks.Any(mark => !roster.Contains(mark.StudentId)))
                return BadRequest("Danh sách có học sinh ngoài lớp tại ngày điểm danh.");
            if (input.Finalize && input.Marks.Length != roster.Count)
                return BadRequest("Hãy điểm danh đủ học sinh trước khi chốt.");

            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO public.attendance_sessions (teaching_assignment_id, session_date, slot_id, taken_by, status)
                VALUES ({assignmentId}, {date}, {slotId}, {ActorId}, 'draft')
                ON CONFLICT (teaching_assignment_id, session_date, slot_id) DO NOTHING
                """, token);
            var sessions = await db.Database.SqlQuery<AttendanceSession>($"""
                SELECT id AS "Id", status AS "Status" FROM public.attendance_sessions
                WHERE teaching_assignment_id = {assignmentId} AND session_date = {date} AND slot_id = {slotId}
                FOR UPDATE
                """).ToListAsync(token);
            var session = sessions.Single();
            if (session.Status == "finalized") return Conflict("Buổi điểm danh đã chốt.");

            foreach (var mark in input.Marks)
            {
                await db.Database.ExecuteSqlInterpolatedAsync($"""
                    INSERT INTO public.attendance_records (session_id, student_id, status, note)
                    VALUES ({session.Id}, {mark.StudentId}, {mark.Status}, {mark.Note})
                    ON CONFLICT (session_id, student_id) DO UPDATE
                    SET status = EXCLUDED.status, note = EXCLUDED.note, updated_at = now()
                    """, token);
            }

            await db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE public.attendance_sessions
                SET taken_by = {ActorId}, status = CASE WHEN {input.Finalize} THEN 'finalized' ELSE 'draft' END,
                    finalized_at = CASE WHEN {input.Finalize} THEN now() ELSE NULL END
                WHERE id = {session.Id}
                """, token);
            await tx.CommitAsync(token);
            return Ok(new AttendanceSaved(session.Id));
        }, ct);
    }

    public sealed record AttendanceInput([Required, MinLength(1), MaxLength(500)] AttendanceMark[] Marks, bool Finalize);
    public sealed record AttendanceMark(Guid StudentId, [Required] string Status, [StringLength(1000)] string? Note);
    public sealed record AttendanceSession(Guid Id, string Status);
    public sealed record AttendanceSaved(Guid SessionId);
    public sealed record ScheduleSlot(Guid Id, int Weekday, Guid PeriodId, int PeriodNumber, string Shift, Guid RoomId,
        DateOnly StartsOn, DateOnly EndsOn);
    public sealed record AttendanceRow(Guid SessionId, DateOnly Date, Guid? SlotId, string SessionStatus,
        Guid? StudentId, string? Status, string? Note);
}
