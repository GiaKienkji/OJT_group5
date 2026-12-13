using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

public partial class ParentController
{
    private const string VisibleHomeroomNotices = """
        SELECT n.id, n.title, n.message, n.read_at, n.created_at
        FROM public.notifications n
        WHERE n.user_id = {0} AND n.kind = 'homeroom'
          AND EXISTS (
              SELECT 1
              FROM public.guardians g
              JOIN public.student_guardians sg ON sg.guardian_id = g.id AND sg.verified_at IS NOT NULL
              JOIN public.students s ON s.id = sg.student_id AND s.school_id = g.school_id
              JOIN public.class_enrollments e ON e.student_id = s.id AND e.status = 'active'
              JOIN public.classes c ON c.id = e.class_id AND c.school_id = s.school_id
              WHERE g.user_id = n.user_id AND c.id::text = n.payload ->> 'classId'
          )
        """;

    /// <summary>Lists homeroom notices delivered to the signed-in parent for verified pupils.</summary>
    [HttpGet("homeroom-notices")]
    [Authorize(Roles = "parent")]
    [ProducesResponseType<ParentHomeroomNotice[]>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetHomeroomNotices([FromServices] SomsDbContext db, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        return Ok(await db.Database.SqlQueryRaw<ParentHomeroomNotice>(
            """
            SELECT id AS "Id", title AS "Title", message AS "Message", read_at AS "ReadAt"
            FROM (
            """ + "\n" + VisibleHomeroomNotices + "\n" + """
            ) visible
            ORDER BY created_at DESC, id
            """, userId).ToListAsync(ct));
    }

    /// <summary>Marks one of the signed-in parent's homeroom notices as read.</summary>
    [HttpPut("homeroom-notices/{noticeId:guid}/read")]
    [Authorize(Roles = "parent")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ReadHomeroomNotice(Guid noticeId, [FromServices] SomsDbContext db, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var updated = await db.Database.ExecuteSqlRawAsync(
            """
            UPDATE public.notifications SET read_at = COALESCE(read_at, now())
            WHERE id = {1} AND id IN (
                SELECT id FROM (
            """ + "\n" + VisibleHomeroomNotices + "\n" + """
                ) visible
            )
            """, new object[] { userId, noticeId }, ct);
        return updated == 0 ? NotFound() : NoContent();
    }

    public sealed record ParentHomeroomNotice(Guid Id, string Title, string Message, DateTimeOffset? ReadAt);
}
