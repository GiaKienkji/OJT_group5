using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace SOMS.Api.Controllers;

public sealed partial class DepartmentTeachingController
{
    [HttpGet("{departmentId:guid}/plans")]
    public async Task<IActionResult> GetPlans(Guid departmentId, CancellationToken ct)
    {
        if (!await Departments().AnyAsync(row => row.Id == departmentId, ct)) return NotFound();
        if (!await PlansReady(ct)) return PlanMigrationRequired();

        return Ok(await db.Database.SqlQuery<DepartmentPlan>($"""
            SELECT id AS "Id", title AS "Title", description AS "Description", starts_on AS "StartsOn",
                   ends_on AS "EndsOn", status AS "Status"
            FROM public.tv3_department_plans WHERE department_id = {departmentId}
            """).OrderByDescending(row => row.StartsOn).ThenBy(row => row.Title).ToListAsync(ct));
    }

    [HttpPost("{departmentId:guid}/plans")]
    public async Task<IActionResult> CreatePlan(Guid departmentId, DepartmentPlanInput input, CancellationToken ct)
    {
        if (input.StartsOn == default || input.EndsOn < input.StartsOn)
            return BadRequest("Khoảng thời gian không hợp lệ.");
        if (!await Departments().AnyAsync(row => row.Id == departmentId, ct)) return NotFound();
        if (!await PlansReady(ct)) return PlanMigrationRequired();

        var id = Guid.NewGuid();
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.tv3_department_plans (id, department_id, created_by, title, description, starts_on, ends_on)
            VALUES ({id}, {departmentId}, {ActorId}, {input.Title.Trim()}, {input.Description}, {input.StartsOn}, {input.EndsOn})
            ON CONFLICT (id) DO NOTHING
            """, ct);
        return StatusCode(201, new { id });
    }

    [HttpPut("{departmentId:guid}/plans/{planId:guid}/status")]
    public async Task<IActionResult> UpdatePlanStatus(Guid departmentId, Guid planId, DepartmentPlanStatus input, CancellationToken ct)
    {
        if (input.Status is not ("active" or "completed" or "cancelled")) return BadRequest("Trạng thái không hợp lệ.");
        if (!await Departments().AnyAsync(row => row.Id == departmentId, ct)) return NotFound();
        if (!await PlansReady(ct)) return PlanMigrationRequired();

        var affected = await db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.tv3_department_plans
            SET status = {input.Status}, updated_at = CASE WHEN status = {input.Status} THEN updated_at ELSE now() END
            WHERE id = {planId} AND department_id = {departmentId}
              AND (status = {input.Status} OR (status = 'draft' AND {input.Status} IN ('active', 'cancelled'))
                  OR (status = 'active' AND {input.Status} IN ('completed', 'cancelled')))
            """, ct);
        return affected == 0 ? Conflict("Kế hoạch không tồn tại hoặc không thể chuyển trạng thái.") : NoContent();
    }

    private Task<bool> PlansReady(CancellationToken ct) => db.Database.SqlQuery<bool>($"""
        SELECT to_regclass('public.tv3_department_plans') IS NOT NULL AS "Value"
        """).SingleAsync(ct);

    private ObjectResult PlanMigrationRequired() =>
        Problem(statusCode: 503, title: "Cần cập nhật cơ sở dữ liệu để sử dụng kế hoạch tổ.");

    public sealed record DepartmentPlan(Guid Id, string Title, string? Description, DateOnly StartsOn, DateOnly EndsOn, string Status);
    public sealed record DepartmentPlanInput([Required, StringLength(150)] string Title,
        [StringLength(2000)] string? Description, DateOnly StartsOn, DateOnly EndsOn);
    public sealed record DepartmentPlanStatus([Required] string Status);
}
