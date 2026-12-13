using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace SOMS.Api.Controllers;

public sealed partial class TeacherGradebookController
{
    [HttpGet("notifications")]
    public async Task<IActionResult> GetNotifications(CancellationToken ct)
    {
        if (!await TeachingSchools().AnyAsync(ct)) return Forbid();
        return Ok(await db.Database.SqlQuery<TeacherNotice>($"""
            SELECT id AS "Id", title AS "Title", message AS "Message", read_at AS "ReadAt", created_at AS "CreatedAt"
            FROM public.notifications WHERE user_id = {ActorId}
            """).OrderByDescending(row => row.CreatedAt).Take(100).ToListAsync(ct));
    }

    [HttpPut("notifications/{noticeId:guid}/read")]
    public async Task<IActionResult> ReadNotification(Guid noticeId, CancellationToken ct)
    {
        if (!await TeachingSchools().AnyAsync(ct)) return Forbid();
        var changed = await db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.notifications SET read_at = COALESCE(read_at, now())
            WHERE id = {noticeId} AND user_id = {ActorId}
            """, ct);
        return changed == 0 ? NotFound() : NoContent();
    }

    [HttpGet("schools/{schoolId:guid}/assets")]
    public async Task<IActionResult> GetAssets(Guid schoolId, CancellationToken ct)
    {
        if (!await TeachingSchools().AnyAsync(row => row.SchoolId == schoolId, ct)) return NotFound();
        return Ok(await db.Database.SqlQuery<TeacherAsset>($"""
            SELECT id AS "Id", code AS "Code", name AS "Name", status AS "Status"
            FROM public.assets WHERE school_id = {schoolId} AND status NOT IN ('retired', 'lost')
            """).OrderBy(row => row.Name).ToListAsync(ct));
    }

    [HttpGet("schools/{schoolId:guid}/asset-loans")]
    public async Task<IActionResult> GetAssetLoans(Guid schoolId, CancellationToken ct)
    {
        if (!await TeachingSchools().AnyAsync(row => row.SchoolId == schoolId, ct)) return NotFound();
        return Ok(await db.Database.SqlQuery<TeacherLoan>($"""
            SELECT l.id AS "Id", a.name AS "Name", l.status AS "Status",
                   l.due_at AS "DueAt", l.requested_at AS "RequestedAt"
            FROM public.asset_loans l JOIN public.assets a ON l.asset_id = a.id
            WHERE a.school_id = {schoolId} AND l.borrower_user_id = {ActorId}
            """).OrderByDescending(row => row.RequestedAt).ToListAsync(ct));
    }

    [HttpPost("schools/{schoolId:guid}/assets/{assetId:guid}/loans")]
    public async Task<IActionResult> RequestLoan(Guid schoolId, Guid assetId, LoanInput input, CancellationToken ct)
    {
        if (!await TeachingSchools().AnyAsync(row => row.SchoolId == schoolId, ct)) return NotFound();
        if (input.DueAt <= DateTimeOffset.UtcNow) return BadRequest("Hạn trả phải sau thời điểm hiện tại.");
        var id = Guid.NewGuid();
        var count = await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.asset_loans (id, asset_id, borrower_user_id, due_at, notes, status)
            SELECT {id}, a.id, {ActorId}, {input.DueAt.ToUniversalTime()}, {input.Notes}, 'requested'
            FROM public.assets a WHERE a.id = {assetId} AND a.school_id = {schoolId} AND a.status = 'working'
            ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id
            """, ct);
        return count == 0 ? NotFound() : StatusCode(201, new { id });
    }

    [HttpGet("schools/{schoolId:guid}/asset-incidents")]
    [ProducesResponseType(typeof(List<TeacherIncident>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAssetIncidents(Guid schoolId, CancellationToken ct)
    {
        if (!await TeachingSchools().AnyAsync(row => row.SchoolId == schoolId, ct)) return NotFound();
        return Ok(await db.Database.SqlQuery<TeacherIncident>($"""
            SELECT i.id AS "Id", a.name AS "Name", i.description AS "Description",
                   i.status AS "Status", i.reported_at AS "ReportedAt"
            FROM public.asset_incidents i JOIN public.assets a ON a.id = i.asset_id
            WHERE a.school_id = {schoolId} AND i.reported_by = {ActorId}
            """).OrderByDescending(row => row.ReportedAt).ThenBy(row => row.Id).ToListAsync(ct));
    }

    [HttpPost("schools/{schoolId:guid}/assets/{assetId:guid}/incidents")]
    public async Task<IActionResult> ReportIncident(Guid schoolId, Guid assetId, IncidentInput input, CancellationToken ct)
    {
        if (input.Priority is not ("low" or "medium" or "high" or "critical"))
            return BadRequest("Mức độ sự cố không hợp lệ.");
        if (!await TeachingSchools().AnyAsync(row => row.SchoolId == schoolId, ct)) return NotFound();
        var id = Guid.NewGuid();
        var count = await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.asset_incidents (id, asset_id, reported_by, priority, description, status)
            SELECT {id}, a.id, {ActorId}, {input.Priority}, {input.Description.Trim()}, 'open'
            FROM public.assets a WHERE a.id = {assetId} AND a.school_id = {schoolId}
              AND a.status NOT IN ('retired', 'lost')
            ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id
            """, ct);
        return count == 0 ? NotFound() : StatusCode(201, new { id });
    }

    public sealed record TeacherNotice(Guid Id, string Title, string Message, DateTimeOffset? ReadAt, DateTimeOffset CreatedAt);
    public sealed record TeacherAsset(Guid Id, string Code, string Name, string Status);
    public sealed record TeacherLoan(Guid Id, string Name, string Status, DateTimeOffset? DueAt, DateTimeOffset RequestedAt);
    public sealed record TeacherIncident(Guid Id, string Name, string Description, string Status, DateTimeOffset ReportedAt);
    public sealed record LoanInput(DateTimeOffset DueAt, [StringLength(2000)] string? Notes);
    public sealed record IncidentInput([Required] string Priority, [Required, StringLength(2000)] string Description);
}
