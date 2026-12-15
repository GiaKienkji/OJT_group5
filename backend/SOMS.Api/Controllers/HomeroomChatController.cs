using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/homeroom-chat")]
public sealed class HomeroomChatController(SomsDbContext db) : ControllerBase
{
    private Guid ActorId => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : Guid.Empty;

    private IQueryable<Contact> Contacts() => db.Database.SqlQuery<Contact>($"""
        SELECT DISTINCT s.school_id AS "SchoolId", s.id AS "StudentId", s.full_name AS "StudentName",
               st.user_id AS "TeacherId", st.full_name AS "TeacherName",
               g.user_id AS "ParentId", g.full_name AS "ParentName"
        FROM public.students s
        JOIN public.schools sc ON sc.id = s.school_id AND sc.status = 'active'
        JOIN public.class_enrollments e ON e.student_id = s.id AND e.status = 'active'
        JOIN public.classes c ON c.id = e.class_id AND c.school_id = s.school_id
        JOIN public.academic_years y ON y.id = c.academic_year_id AND y.school_id = sc.id AND y.status = 'active'
        JOIN public.staff st ON st.school_id = sc.id AND st.kind = 'teacher' AND st.employment_status = 'active'
          AND (EXISTS (
              SELECT 1 FROM public.academic_homeroom_assignments h
              WHERE h.class_id = c.id AND h.staff_id = st.id
                AND h.starts_on <= (now() AT TIME ZONE sc.timezone)::date
                AND (h.ends_before IS NULL OR h.ends_before > (now() AT TIME ZONE sc.timezone)::date)
          ) OR (c.homeroom_staff_id = st.id AND NOT EXISTS (
              SELECT 1 FROM public.academic_homeroom_assignments h WHERE h.class_id = c.id
          )))
        JOIN public.student_guardians sg ON sg.student_id = s.id AND sg.verified_at IS NOT NULL
        JOIN public.guardians g ON g.id = sg.guardian_id AND g.school_id = sc.id
        WHERE ({ActorId} = st.user_id OR {ActorId} = g.user_id)
          AND st.user_id IS NOT NULL AND g.user_id IS NOT NULL AND st.user_id <> g.user_id
          AND EXISTS (
              SELECT 1 FROM public.school_memberships m
              WHERE m.school_id = sc.id AND m.user_id = st.user_id AND m.role_code = 'teacher' AND m.status = 'active'
                AND (m.valid_from IS NULL OR m.valid_from <= (now() AT TIME ZONE sc.timezone)::date)
                AND (m.valid_to IS NULL OR m.valid_to >= (now() AT TIME ZONE sc.timezone)::date)
          )
          AND EXISTS (
              SELECT 1 FROM public.school_memberships m
              WHERE m.school_id = sc.id AND m.user_id = g.user_id AND m.role_code = 'parent' AND m.status = 'active'
                AND (m.valid_from IS NULL OR m.valid_from <= (now() AT TIME ZONE sc.timezone)::date)
                AND (m.valid_to IS NULL OR m.valid_to >= (now() AT TIME ZONE sc.timezone)::date)
          )
        """);

    [HttpGet("contacts")]
    public async Task<IActionResult> ListContacts(CancellationToken ct) =>
        Ok(await Contacts().OrderBy(row => row.StudentName).ThenBy(row => row.ParentName).ToListAsync(ct));

    private Task<Contact?> FindContact(Guid studentId, Guid otherUserId, CancellationToken ct) =>
        Contacts().Where(row => row.StudentId == studentId &&
                (row.TeacherId == ActorId && row.ParentId == otherUserId ||
                 row.ParentId == ActorId && row.TeacherId == otherUserId))
            .OrderBy(row => row.StudentName).FirstOrDefaultAsync(ct);

    private IQueryable<Guid> Threads(Contact contact) => db.Database.SqlQuery<Guid>($"""
        SELECT c.id AS "Value" FROM public.conversations c
        WHERE c.school_id = {contact.SchoolId} AND c.student_id = {contact.StudentId}
          AND EXISTS (SELECT 1 FROM public.conversation_members a WHERE a.conversation_id = c.id AND a.user_id = {contact.TeacherId})
          AND EXISTS (SELECT 1 FROM public.conversation_members a WHERE a.conversation_id = c.id AND a.user_id = {contact.ParentId})
          AND NOT EXISTS (SELECT 1 FROM public.conversation_members a WHERE a.conversation_id = c.id
                          AND a.user_id NOT IN ({contact.TeacherId}, {contact.ParentId}))
        """);

    [HttpGet("students/{studentId:guid}/contacts/{otherUserId:guid}/messages")]
    public async Task<IActionResult> ReadMessages(Guid studentId, Guid otherUserId, CancellationToken ct)
    {
        var contact = await FindContact(studentId, otherUserId, ct);
        if (contact is null) return NotFound();
        var ids = await Threads(contact).ToArrayAsync(ct);
        var messages = await db.Database.SqlQuery<ChatMessage>($"""
            SELECT id AS "Id", (sender_id = {ActorId}) AS "IsMine", body AS "Body", sent_at AS "SentAt"
            FROM public.messages WHERE conversation_id = ANY({ids}) AND deleted_at IS NULL
              AND sender_id IN ({contact.TeacherId}, {contact.ParentId})
            """).OrderByDescending(row => row.SentAt).ThenByDescending(row => row.Id).Take(100).ToListAsync(ct);
        messages.Reverse();
        return Ok(messages);
    }

    [HttpPost("students/{studentId:guid}/contacts/{otherUserId:guid}/messages")]
    public Task<IActionResult> SendMessage(Guid studentId, Guid otherUserId, MessageInput input, CancellationToken ct)
    {
        var messageId = Guid.NewGuid();
        return db.Database.CreateExecutionStrategy().ExecuteAsync(async token =>
        {
            await using var transaction = await db.Database.BeginTransactionAsync(token);
            var contact = await FindContact(studentId, otherUserId, token);
            if (contact is null) return (IActionResult)NotFound();

            var lockKey = $"soms-homeroom:{contact.StudentId}:{contact.TeacherId}:{contact.ParentId}";
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                SELECT pg_advisory_xact_lock(hashtextextended({lockKey}, 0))
                """, token);
            var thread = await Threads(contact).OrderBy(id => id).FirstOrDefaultAsync(token);
            if (thread == Guid.Empty)
            {
                thread = Guid.NewGuid();
                await db.Database.ExecuteSqlInterpolatedAsync($"""
                    WITH created AS (
                        INSERT INTO public.conversations (id, school_id, student_id)
                        VALUES ({thread}, {contact.SchoolId}, {contact.StudentId}) RETURNING id
                    )
                    INSERT INTO public.conversation_members (conversation_id, user_id)
                    SELECT id, {contact.TeacherId} FROM created
                    UNION ALL SELECT id, {contact.ParentId} FROM created
                    """, token);
            }

            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO public.messages (id, conversation_id, sender_id, body)
                VALUES ({messageId}, {thread}, {ActorId}, {input.Body.Trim()})
                ON CONFLICT (id) DO NOTHING
                """, token);
            await transaction.CommitAsync(token);
            return StatusCode(201, new { id = messageId });
        }, ct);
    }

    public sealed record Contact(Guid SchoolId, Guid StudentId, string StudentName, Guid TeacherId,
        string TeacherName, Guid ParentId, string ParentName);
    public sealed record ChatMessage(Guid Id, bool IsMine, string Body, DateTimeOffset SentAt);
    public sealed record MessageInput([Required, StringLength(2000)] string Body);

    [HttpGet("parent-meetings")]
    public async Task<IActionResult> GetParentMeetings(CancellationToken ct)
    {
        return Ok(await db.Database.SqlQuery<ParentMeeting>($"""
            SELECT m.id AS "Id", m.title AS "Title", m.location AS "Location",
                   m.starts_at AS "StartsAt", m.ends_at AS "EndsAt", r.response AS "Response"
            FROM public.meeting_rsvps r
            JOIN public.meetings m ON m.id = r.meeting_id AND m.class_id IS NOT NULL AND m.department_id IS NULL
            JOIN public.schools sc ON sc.id = m.school_id AND sc.status = 'active'
            WHERE r.user_id = {ActorId} AND EXISTS (
                SELECT 1 FROM public.guardians g
                JOIN public.student_guardians sg ON sg.guardian_id = g.id AND sg.verified_at IS NOT NULL
                JOIN public.students s ON s.id = sg.student_id AND s.school_id = m.school_id
                JOIN public.class_enrollments e ON e.student_id = s.id AND e.class_id = m.class_id
                WHERE g.user_id = r.user_id AND g.school_id = m.school_id AND e.status = 'active'
            ) AND EXISTS (
                SELECT 1 FROM public.school_memberships sm WHERE sm.user_id = r.user_id AND sm.school_id = sc.id
                  AND sm.role_code = 'parent' AND sm.status = 'active'
                  AND (sm.valid_from IS NULL OR sm.valid_from <= (now() AT TIME ZONE sc.timezone)::date)
                  AND (sm.valid_to IS NULL OR sm.valid_to >= (now() AT TIME ZONE sc.timezone)::date)
            )
            """).OrderByDescending(row => row.StartsAt).Take(100).ToListAsync(ct));
    }

    [HttpPut("parent-meetings/{meetingId:guid}/rsvp")]
    public async Task<IActionResult> SaveParentRsvp(Guid meetingId, MeetingResponse input, CancellationToken ct)
    {
        if (input.Response is not ("yes" or "no" or "maybe")) return BadRequest("Phản hồi không hợp lệ.");
        var changed = await db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.meeting_rsvps r SET response = {input.Response},
                responded_at = CASE WHEN r.response = {input.Response} THEN r.responded_at ELSE now() END
            FROM public.meetings m JOIN public.schools sc ON sc.id = m.school_id AND sc.status = 'active'
            WHERE m.id = {meetingId} AND r.meeting_id = m.id AND r.user_id = {ActorId}
              AND m.class_id IS NOT NULL AND m.department_id IS NULL AND m.starts_at > now() AND EXISTS (
                SELECT 1 FROM public.guardians g
                JOIN public.student_guardians sg ON sg.guardian_id = g.id AND sg.verified_at IS NOT NULL
                JOIN public.students s ON s.id = sg.student_id AND s.school_id = m.school_id
                JOIN public.class_enrollments e ON e.student_id = s.id AND e.class_id = m.class_id
                WHERE g.user_id = r.user_id AND g.school_id = m.school_id AND e.status = 'active'
            )
              AND EXISTS (
                  SELECT 1 FROM public.school_memberships sm WHERE sm.user_id = r.user_id AND sm.school_id = sc.id
                    AND sm.role_code = 'parent' AND sm.status = 'active'
                    AND (sm.valid_from IS NULL OR sm.valid_from <= (now() AT TIME ZONE sc.timezone)::date)
                    AND (sm.valid_to IS NULL OR sm.valid_to >= (now() AT TIME ZONE sc.timezone)::date)
              )
            """, ct);
        return changed == 0 ? NotFound() : NoContent();
    }

    public sealed record ParentMeeting(Guid Id, string Title, string? Location, DateTimeOffset StartsAt,
        DateTimeOffset EndsAt, string Response);
    public sealed record MeetingResponse([Required] string Response);
}
