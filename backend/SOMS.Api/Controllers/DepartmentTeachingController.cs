using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Common.Security;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/department")]
public sealed partial class DepartmentTeachingController(SomsDbContext db) : ControllerBase
{
    [HttpGet("teaching")]
    public async Task<IActionResult> GetTeaching(CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var actorId))
            return Forbid();

        var staff = await db.Database.SqlQuery<DepartmentTeacher>($"""
            SELECT d.id AS "DepartmentId", d.name AS "DepartmentName",
                   teacher.id AS "StaffId", teacher.full_name AS "TeacherName",
                   assignment.id AS "AssignmentId", class.name AS "ClassName",
                   subject.subject_name AS "SubjectName", assignment.semester_id AS "SemesterId",
                   assignment.weekly_periods AS "WeeklyPeriods"
            FROM public.departments d
            JOIN public.schools sc ON sc.id = d.school_id AND sc.status = 'active'
            JOIN public.staff head ON head.id = d.head_teacher_id AND head.school_id = sc.id
            JOIN public.staff teacher ON teacher.department_id = d.id AND teacher.school_id = sc.id
                AND teacher.kind = 'teacher' AND teacher.employment_status = 'active'
            LEFT JOIN public.teaching_assignments assignment ON assignment.staff_id = teacher.id
                AND assignment.status = 'active'
                AND EXISTS (SELECT 1 FROM public.classes c WHERE c.id = assignment.class_id AND c.school_id = sc.id)
            LEFT JOIN public.classes class ON class.id = assignment.class_id
            LEFT JOIN public.subjects subject ON subject.id = assignment.subject_id
            WHERE head.user_id = {actorId} AND head.employment_status = 'active'
              AND EXISTS (
                  SELECT 1 FROM public.school_memberships m
                  WHERE m.user_id = head.user_id AND m.school_id = sc.id
                    AND m.role_code = {RoleCodes.HeadOfDepartment} AND m.status = 'active'
                    AND (m.valid_from IS NULL OR m.valid_from <= (now() AT TIME ZONE sc.timezone)::date)
                    AND (m.valid_to IS NULL OR m.valid_to >= (now() AT TIME ZONE sc.timezone)::date)
              )
            """).OrderBy(row => row.DepartmentName).ThenBy(row => row.TeacherName).ToListAsync(ct);
        return Ok(staff);
    }

    public sealed record DepartmentTeacher(
        Guid DepartmentId, string DepartmentName, Guid StaffId, string TeacherName,
        Guid? AssignmentId, string? ClassName, string? SubjectName, Guid? SemesterId, int? WeeklyPeriods);
}
