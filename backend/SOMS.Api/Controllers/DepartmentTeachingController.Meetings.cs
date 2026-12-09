using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace SOMS.Api.Controllers;

public sealed partial class DepartmentTeachingController
{
    [HttpPost("{departmentId:guid}/notifications")]
    public async Task<IActionResult> SendDepartmentNotification(Guid departmentId, DepartmentNoticeInput input, CancellationToken ct)
    {
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();
        var notificationId = Guid.NewGuid();
        var recipients = await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.notifications (user_id, title, message, kind, payload)
            SELECT DISTINCT st.user_id, {input.Title.Trim()}, {input.Message.Trim()}, 'department',
                   jsonb_build_object('departmentId', {departmentId}, 'notificationId', {notificationId})
            FROM public.staff st
            WHERE st.school_id = {department.SchoolId} AND st.department_id = {departmentId}
              AND st.kind = 'teacher' AND st.employment_status = 'active'
              AND st.user_id IS NOT NULL AND st.user_id <> {ActorId}
              AND NOT EXISTS (
                  SELECT 1 FROM public.notifications n
                  WHERE n.user_id = st.user_id AND n.payload ->> 'notificationId' = {notificationId.ToString()}
              )
            """, ct);
        return Ok(new { recipients });
    }

    public sealed record DepartmentNoticeInput([Required, StringLength(150)] string Title,
        [Required, StringLength(2000)] string Message);

    [HttpGet("{departmentId:guid}/meetings")]
    public async Task<IActionResult> GetMeetings(Guid departmentId, CancellationToken ct)
    {
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();
        return Ok(await db.Database.SqlQuery<TeachingMeetingRow>($"""
            SELECT m.id AS "Id", m.title AS "Title", m.starts_at AS "StartsAt", m.ends_at AS "EndsAt",
                   m.location AS "Location", count(r.user_id)::integer AS "Invited",
                   count(*) FILTER (WHERE r.response = 'yes')::integer AS "Accepted",
                   count(*) FILTER (WHERE r.response = 'no')::integer AS "Declined",
                   count(*) FILTER (WHERE r.response = 'maybe')::integer AS "Tentative"
            FROM public.meetings m
            LEFT JOIN public.meeting_rsvps r ON r.meeting_id = m.id
            WHERE m.department_id = {departmentId} AND m.school_id = {department.SchoolId}
            GROUP BY m.id
            ORDER BY m.starts_at DESC
            """).ToListAsync(ct));
    }

    [HttpPost("{departmentId:guid}/meetings")]
    public async Task<IActionResult> CreateMeeting(Guid departmentId, TeachingMeetingInput input, CancellationToken ct)
    {
        if (!input.HasValidTime) return BadRequest("Thời gian họp không hợp lệ.");
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();

        var id = Guid.NewGuid();
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            WITH meeting AS (
                INSERT INTO public.meetings (id, school_id, department_id, title, starts_at, ends_at, organizer_id, location)
                VALUES ({id}, {department.SchoolId}, {departmentId}, {input.Title.Trim()},
                        {input.StartsAt.ToUniversalTime()}, {input.EndsAt.ToUniversalTime()}, {ActorId}, {input.Location})
                ON CONFLICT (id) DO NOTHING
                RETURNING id, title, starts_at
            ), invitations AS (
                INSERT INTO public.meeting_rsvps (meeting_id, user_id)
                SELECT DISTINCT m.id, st.user_id
                FROM meeting m
                CROSS JOIN public.staff st
                WHERE st.school_id = {department.SchoolId} AND st.department_id = {departmentId}
                  AND st.kind = 'teacher' AND st.employment_status = 'active'
                  AND st.user_id IS NOT NULL AND st.user_id <> {ActorId}
                RETURNING meeting_id, user_id
            )
            INSERT INTO public.notifications (user_id, title, message, kind, payload)
            SELECT i.user_id, m.title, 'Bạn được mời tham dự họp tổ chuyên môn.', 'meeting',
                   jsonb_build_object('meetingId', m.id, 'startsAt', m.starts_at)
            FROM invitations i JOIN meeting m ON m.id = i.meeting_id
            """, ct);
        return StatusCode(201, new { id });
    }
}
