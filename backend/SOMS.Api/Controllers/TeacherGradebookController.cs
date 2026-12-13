using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Common.Security;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/teacher")]
public sealed partial class TeacherGradebookController(SomsDbContext db, TimeProvider clock) : ControllerBase
{
    private Guid ActorId => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
        ? id : Guid.Empty;

    private IQueryable<TeacherAssignment> Assignments()
    {
        return db.Database.SqlQuery<TeacherAssignment>($"""
            SELECT a.id AS "Id", c.id AS "ClassId", c.name AS "ClassName",
                   s.subject_name AS "SubjectName", a.semester_id AS "SemesterId", c.school_id AS "SchoolId"
            FROM public.teaching_assignments a
            JOIN public.staff st ON st.id = a.staff_id
            JOIN public.classes c ON c.id = a.class_id AND c.school_id = st.school_id
            JOIN public.schools sc ON sc.id = c.school_id AND sc.status = 'active'
            JOIN public.subjects s ON s.id = a.subject_id
            WHERE st.user_id = {ActorId} AND st.employment_status = 'active'
              AND st.kind = 'teacher' AND a.status = 'active'
              AND EXISTS (
                  SELECT 1 FROM public.school_memberships m
                  WHERE m.user_id = st.user_id AND m.school_id = sc.id
                    AND m.role_code = {RoleCodes.Teacher} AND m.status = 'active'
                    AND (m.valid_from IS NULL OR m.valid_from <= (now() AT TIME ZONE sc.timezone)::date)
                    AND (m.valid_to IS NULL OR m.valid_to >= (now() AT TIME ZONE sc.timezone)::date)
              )
            """);
    }

    [HttpGet("assignments")]
    [ProducesResponseType(typeof(List<TeacherAssignment>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetAssignments(CancellationToken ct)
    {
        return Ok(await Assignments().OrderBy(row => row.ClassName).ThenBy(row => row.SubjectName).ToListAsync(ct));
    }

    [HttpGet("assignments/{assignmentId:guid}/gradebook")]
    [ProducesResponseType(typeof(TeacherGradebook), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetGradebook(Guid assignmentId, CancellationToken ct)
    {
        var assignment = await Assignments().SingleOrDefaultAsync(row => row.Id == assignmentId, ct);
        if (assignment is null) return NotFound();

        var roster = await db.Database.SqlQuery<RosterStudent>($"""
            SELECT DISTINCT s.id AS "Id", s.full_name AS "Name"
            FROM public.students s
            JOIN public.class_enrollments e ON e.student_id = s.id
            WHERE e.class_id = {assignment.ClassId} AND e.status = 'active'
            """).OrderBy(row => row.Name).ToListAsync(ct);
        var assessments = await db.Database.SqlQuery<AssessmentRow>($"""
            SELECT id AS "Id", name AS "Name", kind AS "Kind", assessed_on AS "AssessedOn",
                   max_score AS "MaxScore", weight AS "Weight", status AS "Status"
            FROM public.assessments WHERE teaching_assignment_id = {assignmentId}
            """).OrderBy(row => row.AssessedOn).ThenBy(row => row.Name).ToListAsync(ct);
        var grades = await db.Database.SqlQuery<GradeRow>($"""
            SELECT g.assessment_id AS "AssessmentId", g.student_id AS "StudentId",
                   g.score AS "Score", g.feedback AS "Feedback"
            FROM public.grades g JOIN public.assessments a ON a.id = g.assessment_id
            WHERE a.teaching_assignment_id = {assignmentId}
            """).ToListAsync(ct);
        return Ok(new TeacherGradebook(assignment, roster, assessments, grades));
    }

    [HttpPost("assignments/{assignmentId:guid}/assessments")]
    public async Task<IActionResult> CreateAssessment(Guid assignmentId, AssessmentInput input, CancellationToken ct)
    {
        if (input.Kind is not ("regular" or "midterm" or "final" or "other"))
            return BadRequest(new { message = "Loại đánh giá không hợp lệ." });
        if (!await Assignments().AnyAsync(row => row.Id == assignmentId, ct)) return NotFound();

        var id = Guid.NewGuid();
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.assessments (id, teaching_assignment_id, name, kind, assessed_on, max_score, weight)
            VALUES ({id}, {assignmentId}, {input.Name.Trim()}, {input.Kind}, {input.AssessedOn}, {input.MaxScore}, {input.Weight})
            ON CONFLICT (id) DO NOTHING
            """, ct);
        return StatusCode(201, new { id });
    }

    [HttpPut("assignments/{assignmentId:guid}/assessments/{assessmentId:guid}/grades/{studentId:guid}")]
    public Task<IActionResult> SaveGrade(
        Guid assignmentId, Guid assessmentId, Guid studentId, GradeInput input, CancellationToken ct)
    {
        return db.Database.CreateExecutionStrategy().ExecuteAsync(async cancellationToken =>
        {
            await using var tx = await db.Database.BeginTransactionAsync(cancellationToken);
            var assignment = await Assignments().SingleOrDefaultAsync(row => row.Id == assignmentId, cancellationToken);
            if (assignment is null) return (IActionResult)NotFound();

            var assessments = await db.Database.SqlQuery<AssessmentRow>($"""
                SELECT id AS "Id", name AS "Name", kind AS "Kind", assessed_on AS "AssessedOn",
                       max_score AS "MaxScore", weight AS "Weight", status AS "Status"
                FROM public.assessments WHERE id = {assessmentId} AND teaching_assignment_id = {assignmentId}
                FOR UPDATE
                """).ToListAsync(cancellationToken);
            var assessment = assessments.SingleOrDefault();
            if (assessment is null) return NotFound();
            if (assessment.Status != "open") return Conflict(new { message = "Cột điểm đã khóa." });
            if (input.Score is decimal score && (score < 0 || score > assessment.MaxScore))
                return BadRequest(new { message = "Điểm nằm ngoài thang điểm." });

            var written = await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO public.grades (assessment_id, student_id, score, feedback, entered_by)
                SELECT {assessmentId}, {studentId}, {input.Score}, {input.Feedback}, {ActorId}
                WHERE EXISTS (
                    SELECT 1 FROM public.class_enrollments
                    WHERE class_id = {assignment.ClassId} AND student_id = {studentId} AND status = 'active'
                )
                ON CONFLICT (assessment_id, student_id) DO UPDATE
                SET score = EXCLUDED.score, feedback = EXCLUDED.feedback,
                    entered_by = EXCLUDED.entered_by, updated_at = now()
                """, cancellationToken);
            if (written == 0) return NotFound();
            await tx.CommitAsync(cancellationToken);
            return NoContent();
        }, ct);
    }

    public sealed record AssessmentInput(
        [Required, StringLength(150)] string Name,
        [Required] string Kind,
        DateOnly? AssessedOn,
        [Range(typeof(decimal), "0.01", "999.99")] decimal MaxScore,
        [Range(typeof(decimal), "0.01", "100")] decimal Weight);

    public sealed record GradeInput(decimal? Score, [StringLength(1000)] string? Feedback);
    public sealed record TeacherAssignment(Guid Id, Guid ClassId, string ClassName, string SubjectName, Guid SemesterId, Guid SchoolId);
    public sealed record RosterStudent(Guid Id, string Name);
    public sealed record AssessmentRow(Guid Id, string Name, string Kind, DateOnly? AssessedOn, decimal MaxScore, decimal Weight, string Status);
    public sealed record GradeRow(Guid AssessmentId, Guid StudentId, decimal? Score, string? Feedback);
    public sealed record TeacherGradebook(TeacherAssignment Assignment, IReadOnlyList<RosterStudent> Roster,
        IReadOnlyList<AssessmentRow> Assessments, IReadOnlyList<GradeRow> Grades);
}
