using System.Globalization;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SOMS.Application.Common.Security;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[Route("api/academic")]
public sealed class AcademicReportsController(SomsDbContext db, TimeProvider clock, AcademicScheduleStore schedule)
    : AcademicControllerBase(db, clock)
{
    public record GradeInput(int GradeNumber);
    public record AttendanceProgress(Guid SlotId, DateOnly OnDate, string Status);
    public record GradeProgress(Guid Id, Guid SemesterId, string AcademicYear, string ClassCode, string Subject, string Title,
        DateOnly? AssessedOn, long Entered, long Expected);
    public record ReportOption(string Kind, Guid Id, string Label, Guid? AcademicYearId, string? AcademicYear);

    [HttpGet("reports/options")]
    public async Task<IActionResult> Options(Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, PermissionCodes.AcademicManage, ct);
        if (error != null) return error;
        return Ok(await Db.Database.SqlQuery<ReportOption>($"""
            SELECT 'class' AS "Kind", c.id AS "Id", c.code || ' · ' || c.name AS "Label",
                ay.id AS "AcademicYearId", ay.name AS "AcademicYear"
            FROM public.classes c JOIN public.academic_years ay
                ON ay.id = c.academic_year_id AND ay.school_id = c.school_id
            WHERE c.school_id = {school}
            UNION ALL SELECT 'subject', id, subject_name, NULL, NULL FROM public.subjects WHERE school_id = {school}
            UNION ALL SELECT 'teacher', id, full_name, NULL, NULL FROM public.staff WHERE school_id = {school} AND kind = 'teacher'
            UNION ALL SELECT 'semester', se.id, ay.name || ' · ' || se.name, ay.id, ay.name FROM public.semesters se
                JOIN public.academic_years ay ON ay.id = se.academic_year_id WHERE ay.school_id = {school}
            ORDER BY 1, 3, 5 DESC, 2
            """).ToListAsync(ct));
    }

    [HttpPost("grade-levels")]
    public Task<IActionResult> AddGrade(GradeInput input, Guid? schoolId, CancellationToken ct) =>
        WriteGrade(null, input.GradeNumber, schoolId, ct);

    [HttpPut("grade-levels/{id:guid}")]
    public Task<IActionResult> UpdateGrade(Guid id, GradeInput input, Guid? schoolId, CancellationToken ct) =>
        WriteGrade(id, input.GradeNumber, schoolId, ct);

    [HttpDelete("grade-levels/{id:guid}")]
    public Task<IActionResult> DeleteGrade(Guid id, Guid? schoolId, CancellationToken ct) =>
        WriteGrade(id, null, schoolId, ct);

    private async Task<IActionResult> WriteGrade(Guid? id, int? number, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, PermissionCodes.ClassesManage, ct);
        if (error != null) return error;
        if (number is int requestedGrade)
        {
            var configuration = await Db.Schools.SingleAsync(item => item.Id == school, ct);
            if (!configuration.GradeNumbers().Contains(requestedGrade))
                return Problem(statusCode: 400, title: "Khối lớp không thuộc cấp học của trường.");
        }
        var levels = Db.Set<GradeLevel>();
        var grade = id.HasValue ? await levels.SingleOrDefaultAsync(item => item.SchoolId == school && item.Id == id, ct)
            : new GradeLevel { Id = Guid.NewGuid(), SchoolId = school };
        if (grade == null) return NotFound();
        if (id.HasValue && number != grade.GradeNumber && await Db.Set<SchoolClass>().AnyAsync(row => row.GradeLevelId == id, ct))
            return Problem(statusCode: 409, title: "Khối đang được lớp sử dụng.");
        if (number == null) levels.Remove(grade);
        else
        {
            grade.GradeNumber = number.Value;
            if (!id.HasValue) levels.Add(grade);
        }
        try { await Db.SaveChangesAsync(ct); }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
            { SqlState: PostgresErrorCodes.UniqueViolation or PostgresErrorCodes.ForeignKeyViolation })
        {
            return Problem(statusCode: 409, title: "Khối đã tồn tại hoặc đang được lớp sử dụng.");
        }
        return Ok(grade);
    }

    [HttpGet("reports/progress")]
    public async Task<IActionResult> Progress(DateOnly from, DateOnly to, Guid? schoolId, Guid? semesterId,
        Guid? classId, Guid? subjectId, Guid? academicYearId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, PermissionCodes.AcademicManage, ct);
        if (error != null) return error;
        if (!ValidRange(from, to)) return InvalidRange();
        var allowedTerms = academicYearId.HasValue
            ? await (from term in Db.Set<Semester>()
                     join year in Db.Set<AcademicYear>() on term.AcademicYearId equals year.Id
                     where year.SchoolId == school && year.Id == academicYearId
                     select term.Id).ToArrayAsync(ct)
            : null;
        var lessons = (await schedule.Lessons(school, from, to, ct)).Where(item => item.EndsAt <= UtcNow
            && (allowedTerms == null || allowedTerms.Contains(item.SemesterId))
            && (semesterId == null || item.SemesterId == semesterId) && (classId == null || item.ClassId == classId)
            && (subjectId == null || item.SubjectId == subjectId)).ToList();
        var slotIds = lessons.Select(item => item.Id).Distinct().ToArray();
        var completed = (await Db.Database.SqlQuery<AttendanceProgress>($"""
            SELECT sl.id AS "SlotId", att.session_date AS "OnDate", att.status AS "Status"
            FROM public.timetable_slots sl JOIN public.attendance_sessions att
              ON att.slot_id = sl.id OR (att.slot_id IS NULL AND att.teaching_assignment_id = sl.teaching_assignment_id
                  AND (SELECT count(*) FROM public.timetable_slots alternative WHERE alternative.version_id = sl.version_id
                       AND alternative.weekday = sl.weekday AND alternative.teaching_assignment_id = sl.teaching_assignment_id) = 1)
            WHERE sl.id = ANY({slotIds}) AND att.session_date BETWEEN {from} AND {to} AND att.status = 'finalized'
            """).ToListAsync(ct)).Select(item => (item.SlotId, item.OnDate)).ToHashSet();
        var today = await SchoolToday(school, ct);
        var grades = await Db.Database.SqlQuery<GradeProgress>($"""
            SELECT a.id AS "Id", ta.semester_id AS "SemesterId", c.code AS "ClassCode", s.subject_name AS "Subject",
                y.name AS "AcademicYear", a.name AS "Title", a.assessed_on AS "AssessedOn",
                count(DISTINCT e.student_id) FILTER (WHERE g.score IS NOT NULL) AS "Entered",
                count(DISTINCT st.id) AS "Expected"
            FROM public.assessments a JOIN public.teaching_assignments ta ON ta.id = a.teaching_assignment_id
            JOIN public.classes c ON c.id = ta.class_id AND c.school_id = {school}
            JOIN public.academic_years y ON y.id = c.academic_year_id AND y.school_id = c.school_id
            JOIN public.subjects s ON s.id = ta.subject_id AND s.school_id = {school}
            JOIN public.semesters term ON term.id = ta.semester_id AND term.academic_year_id = y.id
            CROSS JOIN LATERAL (SELECT COALESCE(a.assessed_on, LEAST({to}, {today}, term.end_date)) AS day) cutoff
            LEFT JOIN public.class_enrollments e ON e.class_id = c.id AND e.enrolled_on <= cutoff.day
                AND (e.left_on IS NULL OR e.left_on > cutoff.day)
            LEFT JOIN public.students st ON st.id = e.student_id AND st.school_id = c.school_id
            LEFT JOIN public.grades g ON g.assessment_id = a.id AND g.student_id = st.id
            WHERE (CAST({semesterId} AS uuid) IS NULL OR ta.semester_id = {semesterId})
              AND (CAST({academicYearId} AS uuid) IS NULL OR y.id = {academicYearId})
              AND (CAST({classId} AS uuid) IS NULL OR c.id = {classId})
              AND (CAST({subjectId} AS uuid) IS NULL OR s.id = {subjectId})
              AND (a.assessed_on IS NULL OR a.assessed_on BETWEEN {from} AND {to} AND a.assessed_on <= {today})
            GROUP BY a.id, ta.semester_id, y.name, c.code, s.subject_name
            ORDER BY a.assessed_on NULLS LAST, c.code, a.id
            """).ToListAsync(ct);
        return Ok(new
        {
            Attendance = lessons.GroupBy(item => new { item.ClassId, item.ClassCode, item.SubjectId, item.SubjectName, item.AcademicYearName })
                .Select(group =>
                {
                    var pending = group.Where(item => !completed.Contains((item.Id, item.OnDate))).ToList();
                    return new
                    {
                        group.Key.ClassId, group.Key.ClassCode, group.Key.SubjectId, group.Key.SubjectName, group.Key.AcademicYearName,
                        Expected = group.Count(), Completed = group.Count() - pending.Count,
                        Pending = pending.Select(item => new { item.Id, item.OnDate, item.StartsAt, item.Timezone, item.TeacherName, item.RoomCode })
                    };
                }),
            Grades = grades
        });
    }

    [HttpGet("reports/schedule")]
    public async Task<IActionResult> Schedule(DateOnly from, DateOnly to, Guid? schoolId, Guid? semesterId,
        Guid? classId, Guid? teacherId, Guid? subjectId, bool csv, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, PermissionCodes.AcademicManage, ct);
        if (error != null) return error;
        if (!ValidRange(from, to)) return InvalidRange();
        var lessons = (await schedule.Lessons(school, from, to, ct)).Where(item =>
            (semesterId == null || item.SemesterId == semesterId) && (classId == null || item.ClassId == classId)
            && (teacherId == null || item.StaffId == teacherId) && (subjectId == null || item.SubjectId == subjectId)).ToList();
        var slotIds = lessons.Select(item => item.Id).Distinct().ToArray();
        var moves = (await Db.Database.SqlQuery<MovedSlot>($"""
            SELECT slot_id AS "Id", on_date AS "OnDate" FROM public.academic_slot_moves
            WHERE slot_id = ANY({slotIds}) AND on_date BETWEEN {from} AND {to}
            """).ToListAsync(ct)).Select(item => (item.Id, item.OnDate)).ToHashSet();
        var rows = lessons.Select(item => new { item.OnDate, item.ClassCode, item.SubjectName, item.TeacherName, item.RoomCode,
            item.StartsAt, item.EndsAt, item.Timezone, Moved = moves.Contains((item.Id, item.OnDate)),
            Substitute = item.StaffId != item.OriginalStaffId }).ToList();
        if (csv) return Csv("lich-giang-day.csv", ["Ngày", "Lớp", "Môn", "Giáo viên", "Phòng", "Bắt đầu", "Kết thúc", "Đổi tiết", "Dạy thay"],
            rows.Select(row => new[] { row.OnDate.ToString("yyyy-MM-dd"), row.ClassCode, row.SubjectName, row.TeacherName,
                row.RoomCode, row.StartsAt.ToString("O"), row.EndsAt.ToString("O"), row.Moved ? "Có" : "", row.Substitute ? "Có" : "" }));
        return Ok(new { Total = rows.Count, Moved = rows.Count(row => row.Moved), Substituted = rows.Count(row => row.Substitute), Rows = rows });
    }

    [HttpGet("classes/export")]
    public async Task<IActionResult> ClassesExport(Guid? schoolId, Guid? academicYearId, Guid? gradeLevelId,
        string? status, string? search, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, PermissionCodes.ClassesManage, ct);
        if (error != null) return error;
        search = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        if (search?.Length > 200) return Problem(statusCode: 400, title: "Từ khóa không được vượt quá 200 ký tự.");
        var rows = await (from c in Db.Set<SchoolClass>()
            join grade in Db.Set<GradeLevel>() on c.GradeLevelId equals grade.Id
            join year in Db.Set<AcademicYear>() on c.AcademicYearId equals year.Id
            where c.SchoolId == school && grade.SchoolId == school && year.SchoolId == school
                && (academicYearId == null || year.Id == academicYearId) && (gradeLevelId == null || grade.Id == gradeLevelId)
                && (status == null || c.Status == status)
                && (search == null || EF.Functions.ILike(EF.Functions.Collate(c.Code, "und-x-icu"), SearchPattern(search), "\\")
                    || EF.Functions.ILike(EF.Functions.Collate(c.Name, "und-x-icu"), SearchPattern(search), "\\"))
            orderby c.Code
            select new { c.Code, c.Name, Year = year.Name, grade.GradeNumber, c.Capacity, c.Status }).ToListAsync(ct);
        return Csv("danh-sach-lop.csv", ["Mã", "Tên lớp", "Năm học", "Khối", "Sức chứa", "Trạng thái"],
            rows.Select(row => new[] { row.Code, row.Name, row.Year, row.GradeNumber.ToString(CultureInfo.InvariantCulture),
                row.Capacity?.ToString(CultureInfo.InvariantCulture), row.Status }));
    }

    private sealed record MovedSlot(Guid Id, DateOnly OnDate);
    private static bool ValidRange(DateOnly from, DateOnly to) => from != default && to >= from && to.DayNumber - from.DayNumber <= 61;
    private ObjectResult InvalidRange() => Problem(statusCode: 400, title: "Chọn khoảng tối đa 62 ngày.");

    private FileContentResult Csv(string name, string[] headers, IEnumerable<string?[]> rows)
    {
        static string Quote(string? value)
        {
            var field = value ?? "";
            if (field.TrimStart().FirstOrDefault() is '=' or '+' or '-' or '@' || field.FirstOrDefault() is '\t' or '\r' or '\n')
                field = "'" + field;
            return "\"" + field.Replace("\"", "\"\"") + "\"";
        }
        var csv = string.Join("\r\n", rows.Prepend(headers).Select(row => string.Join(",", row.Select(Quote)))) + "\r\n";
        return File(Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(csv)).ToArray(), "text/csv; charset=utf-8", name);
    }
}
