using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Common.Security;

namespace SOMS.Api.Controllers;

public sealed partial class DepartmentTeachingController
{
    private Guid ActorId => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
        ? id : Guid.Empty;

    private IQueryable<DepartmentScope> Departments() => db.Database.SqlQuery<DepartmentScope>($"""
        SELECT d.id AS "Id", d.school_id AS "SchoolId"
        FROM public.departments d
        JOIN public.staff head ON head.id = d.head_teacher_id AND head.school_id = d.school_id
        JOIN public.schools sc ON sc.id = d.school_id AND sc.status = 'active'
        WHERE head.user_id = {ActorId} AND head.employment_status = 'active'
          AND EXISTS (
              SELECT 1 FROM public.school_memberships m
              WHERE m.user_id = head.user_id AND m.school_id = sc.id
                AND m.role_code = {RoleCodes.HeadOfDepartment} AND m.status = 'active'
                AND (m.valid_from IS NULL OR m.valid_from <= (now() AT TIME ZONE sc.timezone)::date)
                AND (m.valid_to IS NULL OR m.valid_to >= (now() AT TIME ZONE sc.timezone)::date)
          )
        """);

    [HttpGet("{departmentId:guid}/tasks")]
    public async Task<IActionResult> GetDepartmentTasks(Guid departmentId, CancellationToken ct)
    {
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();
        return Ok(await db.Database.SqlQuery<DepartmentTaskRow>($"""
            SELECT t.id AS "Id", t.title AS "Title", t.description AS "Description",
                   t.assigned_to AS "AssigneeId", t.status AS "Status", t.priority AS "Priority", t.due_at AS "DueAt",
                   (SELECT c.body FROM public.task_comments c
                    WHERE c.task_id = t.id AND c.author_id = t.assigned_to
                    ORDER BY c.created_at DESC, c.id DESC LIMIT 1) AS "LatestFeedback"
            FROM public.tasks t WHERE t.department_id = {departmentId} AND t.school_id = {department.SchoolId}
            """).OrderBy(row => row.DueAt).ThenBy(row => row.Title).ToListAsync(ct));
    }

    [HttpPost("{departmentId:guid}/tasks")]
    public async Task<IActionResult> CreateTask(Guid departmentId, DepartmentTaskInput input, CancellationToken ct)
    {
        if (input.Priority is not ("low" or "medium" or "high"))
            return BadRequest("Mức ưu tiên không hợp lệ.");
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();

        var id = Guid.NewGuid();
        var inserted = await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.tasks
                (id, school_id, department_id, title, description, created_by, assigned_to, priority, status, due_at)
            SELECT {id}, {department.SchoolId}, {departmentId}, {input.Title.Trim()}, {input.Description},
                   {ActorId}, st.user_id, {input.Priority}, 'todo', {input.DueAt?.ToUniversalTime()}
            FROM public.staff st
            WHERE st.id = {input.StaffId} AND st.school_id = {department.SchoolId} AND st.department_id = {departmentId}
              AND st.kind = 'teacher' AND st.employment_status = 'active' AND st.user_id IS NOT NULL
            ON CONFLICT (id) DO NOTHING
            """, ct);
        if (inserted == 0 && !await db.Database.SqlQuery<Guid>($"""
            SELECT id AS "Value" FROM public.tasks WHERE id = {id}
            """).AnyAsync(ct))
            return BadRequest("Giáo viên không có tài khoản hoạt động trong tổ.");
        return StatusCode(201, new { id });
    }

    [HttpPut("{departmentId:guid}/tasks/{taskId:guid}/complete")]
    public async Task<IActionResult> CompleteTask(Guid departmentId, Guid taskId, CancellationToken ct)
    {
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();
        var updated = await db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.tasks
            SET status = 'done', completed_at = COALESCE(completed_at, now())
            WHERE id = {taskId} AND department_id = {departmentId} AND school_id = {department.SchoolId}
              AND status IN ('todo', 'in_progress', 'blocked', 'done')
            """, ct);
        return updated == 0 ? NotFound() : NoContent();
    }

    public sealed record DepartmentScope(Guid Id, Guid SchoolId);
    public sealed record DepartmentTaskInput(Guid StaffId, [Required, StringLength(150)] string Title,
        [StringLength(2000)] string? Description, [Required] string Priority, DateTimeOffset? DueAt);
    public sealed record DepartmentTaskRow(Guid Id, string Title, string? Description, Guid? AssigneeId,
        string Status, string Priority, DateTimeOffset? DueAt, string? LatestFeedback);
}
