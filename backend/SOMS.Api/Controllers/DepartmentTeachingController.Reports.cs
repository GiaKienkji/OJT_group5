using System.ComponentModel.DataAnnotations;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace SOMS.Api.Controllers;

public sealed partial class DepartmentTeachingController
{
    [HttpPost("{departmentId:guid}/requests/{requestId:guid}/comments")]
    public async Task<IActionResult> CommentOnLeaveRequest(Guid departmentId, Guid requestId, LeaveComment input, CancellationToken ct)
    {
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();
        var eventId = Guid.NewGuid();
        var written = await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.workflow_events (id, request_id, actor_id, event_type, old_status, new_status, note)
            SELECT {eventId}, w.id, {ActorId}, 'department_comment', w.status, w.status, {input.Comment.Trim()}
            FROM public.workflow_requests w
            JOIN public.staff st ON st.id = w.staff_id AND st.school_id = w.school_id
            WHERE w.id = {requestId} AND w.school_id = {department.SchoolId}
              AND st.department_id = {departmentId} AND w.request_type = 'teacher_leave'
              AND w.status IN ('submitted', 'in_review')
            ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id
            """, ct);
        return written == 0 ? NotFound() : StatusCode(201, new { id = eventId });
    }

    public sealed record LeaveComment([Required, StringLength(2000)] string Comment);

    [HttpGet("{departmentId:guid}/requests")]
    public async Task<IActionResult> GetDepartmentRequests(Guid departmentId, CancellationToken ct)
    {
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();
        return Ok(await db.Database.SqlQuery<DepartmentRequest>($"""
            SELECT w.id AS "Id", st.full_name AS "TeacherName", w.subject AS "Subject",
                   w.description AS "Description", w.status AS "Status", w.starts_on AS "Date",
                   'teacher_leave' AS "Type", w.ends_on AS "EndsOn", w.submitted_at AS "SubmittedAt"
            FROM public.workflow_requests w
            JOIN public.staff st ON st.id = w.staff_id AND st.school_id = w.school_id
            WHERE w.school_id = {department.SchoolId} AND st.department_id = {departmentId}
              AND w.request_type = 'teacher_leave' AND w.status <> 'draft'
            UNION ALL
            SELECT r.id, st.full_name, 'Đổi tiết', r.reason, r.status, r.proposed_date, 'schedule_change',
                   NULL::date, NULL::timestamptz
            FROM public.schedule_change_requests r
            JOIN public.timetable_slots slot ON slot.id = r.slot_id
            JOIN public.teaching_assignments ta ON ta.id = slot.teaching_assignment_id
            JOIN public.staff st ON st.id = ta.staff_id AND st.school_id = r.school_id
            WHERE r.school_id = {department.SchoolId} AND st.department_id = {departmentId}
            """).OrderByDescending(row => row.Date).ToListAsync(ct));
    }

    [HttpGet("{departmentId:guid}/grade-progress")]
    public async Task<IActionResult> GetGradeProgress(Guid departmentId, bool csv, CancellationToken ct)
    {
        var department = await Departments().SingleOrDefaultAsync(row => row.Id == departmentId, ct);
        if (department is null) return NotFound();

        var rows = await db.Database.SqlQuery<GradeProgress>($"""
            SELECT ta.id AS "AssignmentId", st.full_name AS "TeacherName", c.name AS "ClassName",
                   s.subject_name AS "SubjectName", count(DISTINCT a.id)::integer AS "Assessments",
                   count(g.score)::integer AS "EnteredScores",
                   round(avg(g.score / NULLIF(a.max_score, 0) * 10), 2) AS "MeanOutOfTen"
            FROM public.teaching_assignments ta
            JOIN public.classes c ON c.id = ta.class_id AND c.school_id = {department.SchoolId}
            JOIN public.staff st ON st.id = ta.staff_id AND st.school_id = c.school_id
            JOIN public.subjects s ON s.id = ta.subject_id
            LEFT JOIN public.assessments a ON a.teaching_assignment_id = ta.id
            LEFT JOIN public.grades g ON g.assessment_id = a.id
            WHERE st.department_id = {departmentId} AND ta.status = 'active'
            GROUP BY ta.id, st.full_name, c.name, s.subject_name
            """).OrderBy(row => row.TeacherName).ThenBy(row => row.ClassName).ToListAsync(ct);
        if (!csv) return Ok(rows);

        var output = new StringBuilder("Giáo viên,Lớp,Môn,Số cột điểm,Số điểm đã nhập,Điểm trung bình thang 10\r\n");
        foreach (var row in rows)
        {
            output.AppendLine(string.Join(",", new[] {
                CsvText(row.TeacherName), CsvText(row.ClassName), CsvText(row.SubjectName),
                row.Assessments.ToString(System.Globalization.CultureInfo.InvariantCulture),
                row.EnteredScores.ToString(System.Globalization.CultureInfo.InvariantCulture),
                row.MeanOutOfTen?.ToString(System.Globalization.CultureInfo.InvariantCulture) ?? ""
            }));
        }
        return File(Encoding.UTF8.GetBytes("\uFEFF" + output), "text/csv; charset=utf-8", "tien-do-nhap-diem.csv");
    }

    private static string CsvText(string value)
    {
        if (value.TrimStart().FirstOrDefault() is '=' or '+' or '-' or '@') value = "'" + value;
        return "\"" + value.Replace("\"", "\"\"") + "\"";
    }

    public sealed record DepartmentRequest(Guid Id, string TeacherName, string Subject,
        string? Description, string Status, DateOnly? Date, string Type, DateOnly? EndsOn, DateTimeOffset? SubmittedAt);
    public sealed record GradeProgress(Guid AssignmentId, string TeacherName, string ClassName,
        string SubjectName, int Assessments, int EnteredScores, decimal? MeanOutOfTen);
}
