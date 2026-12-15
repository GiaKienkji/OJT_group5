using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Api.Authorization;
using SOMS.Application.Common.Security;

namespace SOMS.Api.Controllers;

[ApiController, Authorize, Route("api/tv1")]
public class SchoolWorkspaceController : SchoolScopedController
{
    public record Setting(Guid Id, string Section, string Data, DateTimeOffset UpdatedAt);
    public record Message(Guid Id, string Title, string MessageText, DateTimeOffset? ReadAt, DateTimeOffset CreatedAt);
    public record Review(string Decision, string Note);

    public record DailyActivity(DateOnly Day, int Events);
    public record DailyVolume(DateOnly Day, int Requests, int Tasks);

    [HttpGet("activity")]
    [RequirePermission(PermissionCodes.AuditLogsRead)]
    public async Task<IActionResult> Activity(CancellationToken ct)
    {
        return Ok(await Db.Database.SqlQuery<DailyActivity>($"""
            SELECT (occurred_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS "Day",
                   count(*)::int AS "Events"
            FROM public.audit_logs
            WHERE school_id = {SchoolId} AND occurred_at >= now() - interval '30 days'
            GROUP BY 1 ORDER BY 1
            """).ToListAsync(ct));
    }

    [HttpGet("operations")]
    [RequirePermission(PermissionCodes.OperationsView)]
    public async Task<IActionResult> Operations(CancellationToken ct)
    {
        return Ok(await Db.Database.SqlQuery<DailyVolume>($"""
            SELECT (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS "Day",
                   count(*) FILTER (WHERE is_request)::int AS "Requests",
                   count(*) FILTER (WHERE NOT is_request)::int AS "Tasks"
            FROM (
                SELECT created_at, true AS is_request FROM public.workflow_requests
                WHERE school_id = {SchoolId} AND created_at >= now() - interval '30 days'
                UNION ALL
                SELECT created_at, false FROM public.tasks
                WHERE school_id = {SchoolId} AND created_at >= now() - interval '30 days'
            ) events
            GROUP BY 1 ORDER BY 1
            """).ToListAsync(ct));
    }

    public record SearchResult(string Page, string Target, string Label);

    [HttpGet("search")]
    public async Task<IActionResult> Search(string term, bool manager, CancellationToken ct)
    {
        term = term.Trim().ToLowerInvariant();
        if (term.Length is < 2 or > 100) return BadRequest(new { message = "Hãy nhập từ 2 đến 100 ký tự." });
        var results = new List<SearchResult>();
        if (!manager && Grants.Contains(PermissionCodes.UsersRead))
            results.AddRange(await Db.Database.SqlQuery<SearchResult>($"""
                SELECT 'users' AS "Page", COALESCE(u.email, p.full_name) AS "Target", p.full_name AS "Label"
                FROM public.profiles p LEFT JOIN auth.users u ON p.id=u.id
                WHERE EXISTS (SELECT 1 FROM public.school_memberships m WHERE m.school_id={SchoolId} AND m.user_id=p.id)
                AND (strpos(lower(p.full_name),{term})>0 OR strpos(lower(u.email),{term})>0)
                ORDER BY p.full_name, p.id LIMIT 6
                """).ToListAsync(ct));
        if (!manager && Grants.Contains(PermissionCodes.RolesManage))
            results.AddRange(await Db.Roles.Where(r => r.NameVi.ToLower().Contains(term) || r.Code.Contains(term))
                .OrderBy(r => r.NameVi).Take(5).Select(r => new SearchResult("roles", r.Code, r.NameVi)).ToListAsync(ct));
        if (manager && Grants.Contains(PermissionCodes.WorkflowApprove))
            results.AddRange(await Db.ApprovalRequests.Where(r => r.SchoolId == SchoolId && r.Title.ToLower().Contains(term))
                .OrderByDescending(r => r.CreatedAt).Take(5).Select(r => new SearchResult("approvals", r.Id.ToString(), r.Title)).ToListAsync(ct));
        if (manager && Grants.Contains(PermissionCodes.OperationsView))
        {
            results.AddRange(await Db.SchoolTasks.Where(t => t.SchoolId == SchoolId && t.Title.ToLower().Contains(term))
                .OrderByDescending(t => t.CreatedAt).Take(5).Select(t => new SearchResult("tasks", t.Id.ToString(), t.Title)).ToListAsync(ct));
            results.AddRange(await Db.Database.SqlQuery<SearchResult>($"""
                SELECT 'announcements' AS "Page", id::text AS "Target", title AS "Label"
                FROM public.school_announcements WHERE school_id={SchoolId} AND strpos(lower(title),{term})>0
                ORDER BY created_at DESC LIMIT 5
                """).ToListAsync(ct));
        }
        return Ok(results);
    }

    [HttpGet("inbox")]
    public async Task<IActionResult> Inbox(CancellationToken ct)
    {
        var messages = await Db.Database.SqlQuery<Message>($"""
            SELECT n.id AS "Id", n.title AS "Title", n.message AS "MessageText",
                   n.read_at AS "ReadAt", n.created_at AS "CreatedAt"
            FROM public.notifications n JOIN public.school_announcements a ON a.id::text=n.payload->>'announcementId'
            WHERE n.user_id={ActorId} AND a.school_id={SchoolId} AND n.kind IN ('announcement','announcement_reminder')
            ORDER BY n.created_at DESC
            """).ToListAsync(ct);
        return Ok(messages);
    }

    [HttpPut("inbox/{id:guid}")]
    public async Task<IActionResult> ReadMessage(Guid id, CancellationToken ct)
    {
        var count = await Db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.notifications n SET read_at=coalesce(n.read_at,now())
            FROM public.school_announcements a
            WHERE a.school_id={SchoolId} AND n.user_id={ActorId} AND n.kind IN ('announcement','announcement_reminder')
              AND n.payload->>'announcementId'=a.id::text
              AND EXISTS (SELECT 1 FROM public.notifications src WHERE src.user_id=n.user_id AND src.id={id}
                  AND src.payload->>'announcementId'=a.id::text)
            """,ct);
        return count > 0 ? Ok(new { count }) : NotFound();
    }

    [HttpGet("sessions")]
    public async Task<IActionResult> Sessions(CancellationToken ct)
    {
        Guid.TryParse(User.FindFirst("soms_session")?.Value, out var current);
        return Ok(await Db.UserSessions.Where(s => s.UserId == ActorId && s.RevokedAt == null &&
            s.ExpiresAt > DateTimeOffset.UtcNow).OrderByDescending(s => s.CreatedAt)
            .Select(s => new { s.Id, s.UserAgent, s.CreatedAt, s.ExpiresAt, current = s.Id == current }).ToListAsync(ct));
    }

    [HttpDelete("sessions/{id:guid}")]
    public async Task<IActionResult> SignOut(Guid id, CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("soms_session")?.Value, out var current) || current == id) return BadRequest();
        var rows = await Db.UserSessions.Where(s => s.UserId == ActorId && s.Id == id && s.RevokedAt == null)
            .ExecuteUpdateAsync(set => set.SetProperty(s => s.RevokedAt, DateTimeOffset.UtcNow), ct);
        return rows == 1 ? Ok(new { rows }) : NotFound();
    }

    [HttpGet("settings/{section}")]
    public async Task<IActionResult> Settings(string section, CancellationToken ct)
    {
        if (section != "branding" && !(section == "templates" && Grants.Contains(PermissionCodes.AnnouncementsPublishSchool)) && !CanEdit(section)) return Forbid();
        return Ok(await Db.Database.SqlQuery<Setting>($"""
            SELECT entry_id AS "Id", section AS "Section", data::text AS "Data", updated_at AS "UpdatedAt"
            FROM public.tv1_settings WHERE school_id={SchoolId} AND section={section} ORDER BY updated_at DESC
            """).ToListAsync(ct));
    }

    private bool CanEdit(string section) => section switch
    {
        "branding" or "catalog" or "communication" or "templates" or "backup" => Grants.Contains(PermissionCodes.SchoolConfigure),
        "education" => Grants.Contains(PermissionCodes.AcademicPlansReview),
        _ => false
    };

    [HttpPut("settings/{section}/{id:guid}")]
    public async Task<IActionResult> Save(string section, Guid id, [FromBody] JsonElement data, CancellationToken ct)
    {
        if (!CanEdit(section) || section == "backup") return Forbid();
        if (data.ValueKind != JsonValueKind.Object || data.GetRawText().Length > 32000) return BadRequest();
        string[] allowed = section switch
        {
            "branding" => ["logo"],
            "communication" => ["email","phone"],
            "education" => ["goals","content"],
            _ => ["name","content","status"]
        };
        if (data.EnumerateObject().Any(p => !allowed.Contains(p.Name) || p.Value.ValueKind != JsonValueKind.String)
            || allowed.Any(k => !data.TryGetProperty(k, out _)))
            return BadRequest(new { message = "Cấu hình không đúng định dạng." });
        string Field(string key) => data.GetProperty(key).GetString()!.Trim();
        if (section == "branding" && Field("logo").Length > 0 &&
            (!Uri.TryCreate(Field("logo"), UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps || uri.UserInfo.Length > 0))
            return BadRequest(new { message = "Logo cần dùng liên kết HTTPS hợp lệ." });
        if (section == "communication" && Field("email").Length > 0 && !System.Net.Mail.MailAddress.TryCreate(Field("email"), out _))
            return BadRequest(new { message = "Email liên hệ không hợp lệ." });
        if (section is "templates" or "catalog" &&
            (Field("status") is not ("Hoạt động" or "Tạm dừng") || Field("name").Length == 0 || Field("content").Length == 0))
            return BadRequest(new { message = "Kiểm tra tên, nội dung và trạng thái." });
        if (section == "education" && (Field("goals").Length == 0 || Field("content").Length == 0))
            return BadRequest(new { message = "Cần nhập mục tiêu và nội dung kế hoạch." });
        if (section is "branding" or "communication") id = SchoolId;
        if (section == "education" && !await Db.AcademicYears.AnyAsync(y => y.SchoolId == SchoolId && y.Id == id, ct))
            return NotFound();
        await Db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.tv1_settings(school_id,section,entry_id,data,updated_by)
            VALUES({SchoolId},{section},{id},{data.GetRawText()}::jsonb,{ActorId})
            ON CONFLICT(school_id,section,entry_id) DO UPDATE
            SET data=excluded.data, updated_by=excluded.updated_by, updated_at=now()
            """,ct);
        return Ok(new { id });
    }

    [HttpPost("backups")]
    [RequirePermission(PermissionCodes.SchoolConfigure)]
    public async Task<IActionResult> Backup(CancellationToken ct)
    {
        var id = Guid.NewGuid();
        await Db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.tv1_settings(school_id,section,entry_id,data,updated_by)
            SELECT {SchoolId},'backup',{id},jsonb_build_object('name',name,'level',level,'address',address,
                'phone',phone,'email',email),{ActorId} FROM public.schools WHERE id={SchoolId}
            """,ct);
        return Ok(new { id });
    }

    [HttpPost("backups/{id:guid}/restore")]
    [RequirePermission(PermissionCodes.SchoolConfigure)]
    public async Task<IActionResult> Restore(Guid id, CancellationToken ct)
    {
        var rows = await Db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE public.schools s SET name=b.data->>'name',level=b.data->>'level',address=b.data->>'address',
                phone=b.data->>'phone',email=b.data->>'email'
            FROM public.tv1_settings b WHERE s.id={SchoolId} AND b.school_id=s.id AND b.entry_id={id} AND b.section='backup'
            """,ct);
        return rows == 1 ? Ok(new { id }) : NotFound();
    }

    [HttpPost("years/{id:guid}/close")]
    [RequirePermission(PermissionCodes.SchoolConfigure)]
    public async Task<IActionResult> Close(Guid id, CancellationToken ct)
    {
        var changed = await Db.AcademicYears.Where(y => y.Id == id && y.SchoolId == SchoolId)
            .ExecuteUpdateAsync(set => set.SetProperty(y => y.Status, "closed"), ct);
        if (changed == 0) return NotFound();
        await Db.Semesters.Where(s => s.AcademicYearId == id && s.Status == "active")
            .ExecuteUpdateAsync(set => set.SetProperty(s => s.Status,"closed"),ct);
        return Ok(new { id });
    }

    [HttpPost("years/{year:guid}/semesters/{id:guid}")]
    [RequirePermission(PermissionCodes.SchoolConfigure)]
    public async Task<IActionResult> Activate(Guid year, Guid id, CancellationToken ct)
    {
        var owned = await Db.Database.SqlQuery<Guid>($"""
            SELECT id AS "Value" FROM public.academic_years WHERE id={year} AND school_id={SchoolId} AND status='active' FOR UPDATE
            """).ToListAsync(ct);
        if (owned.Count == 0) return BadRequest(new { message = "Hãy kích hoạt năm học trước." });
        var terms = Db.Semesters.Where(s => s.AcademicYearId == year);
        if (!await terms.AnyAsync(s => s.Id == id, ct)) return NotFound();
        await terms.Where(s => s.Status == "active").ExecuteUpdateAsync(set => set.SetProperty(s => s.Status,"closed"),ct);
        await terms.Where(s => s.Id == id).ExecuteUpdateAsync(set => set.SetProperty(s => s.Status,"active"),ct);
        return Ok(new { id });
    }

    public record Plan(Guid Id, string Title, string Department, string? Description, DateOnly Start, DateOnly End,
        string? Decision, string? Note);

    [HttpGet("plans")]
    [RequirePermission(PermissionCodes.AcademicPlansReview)]
    public async Task<IActionResult> Plans(CancellationToken ct)
    {
        var departments = await Db.Database.SqlQuery<Plan>($"""
            SELECT p.id AS "Id",p.title AS "Title",d.name AS "Department",p.description AS "Description",
                p.starts_on AS "Start",p.ends_on AS "End", r.decision AS "Decision",r.note AS "Note"
            FROM public.tv3_department_plans p JOIN public.departments d ON d.id=p.department_id
            LEFT JOIN public.tv1_department_reviews r ON r.plan_id=p.id AND r.reviewed_at>=p.updated_at
            WHERE d.school_id={SchoolId} AND p.status='active' ORDER BY p.starts_on DESC
            """).ToListAsync(ct);
        var years = await Db.AcademicYears.Where(y => y.SchoolId == SchoolId).OrderByDescending(y => y.StartDate)
            .Select(y => new { y.Id, y.Name }).ToListAsync(ct);
        var teachers = await Db.Set<SOMS.Domain.Entities.AcademicStaff>()
            .Where(t => t.SchoolId == SchoolId && t.EmploymentStatus == "active" && t.Kind == "teacher")
            .OrderBy(t => t.FullName).Select(t => new { t.Id, t.FullName }).ToListAsync(ct);
        var classes = await (from room in Db.Set<SOMS.Domain.Entities.SchoolClass>()
            join staff in Db.Set<SOMS.Domain.Entities.AcademicStaff>() on room.HomeroomStaffId equals staff.Id into heads
            from head in heads.DefaultIfEmpty()
            where room.SchoolId == SchoolId
            select new { room.Id, room.Name, room.AcademicYearId, room.HomeroomStaffId, room.Revision, teacher = head != null && head.SchoolId == SchoolId ? head.FullName : null }).ToListAsync(ct);
        var assignments = await (from assignment in Db.Set<SOMS.Domain.Entities.TeachingAssignment>()
            join room in Db.Set<SOMS.Domain.Entities.SchoolClass>() on assignment.ClassId equals room.Id
            join staff in Db.Set<SOMS.Domain.Entities.AcademicStaff>() on assignment.StaffId equals staff.Id
            join subject in Db.Subjects on assignment.SubjectId equals subject.Id
            join term in Db.Semesters on assignment.SemesterId equals term.Id
            where room.SchoolId == SchoolId && staff.SchoolId == SchoolId && term.AcademicYearId == room.AcademicYearId
            select new { assignment.Id, assignment.Revision, assignment.ClassId, assignment.SubjectId, assignment.SemesterId, assignment.Status, assignment.StaffId, room.AcademicYearId, room.Name, staff.FullName, subject.SubjectName,
                assignment.WeeklyPeriods, semester = term.Name }).ToListAsync(ct);
        return Ok(new { departments, years, classes, assignments, teachers });
    }

    [HttpPut("plans/{id:guid}")]
    [RequirePermission(PermissionCodes.AcademicPlansReview)]
    public async Task<IActionResult> ReviewPlan(Guid id, Review input, CancellationToken ct)
    {
        if (input.Decision is not ("approved" or "rejected") || string.IsNullOrWhiteSpace(input.Note)) return BadRequest();
        var rows = await Db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO public.tv1_department_reviews(plan_id, reviewer, decision, note)
            SELECT p.id,{ActorId},{input.Decision},{input.Note} FROM public.tv3_department_plans p
            JOIN public.departments d ON d.id=p.department_id WHERE p.id={id} AND d.school_id={SchoolId} AND p.status='active'
            ON CONFLICT(plan_id) DO UPDATE SET decision=excluded.decision, note=excluded.note,
                reviewer=excluded.reviewer, reviewed_at=now()
            """,ct);
        return rows == 1 ? Ok(new { id }) : NotFound();
    }

    public record Attendance(DateOnly Day, int Total, int Present, int Late, int Excused, int Absent);
    public record Grades(string Subject, int Assessed, int Scores, decimal? Average);
    public record Finance(string Name, decimal Expected, decimal Collected);

    [HttpGet("reports")]
    [RequirePermission(PermissionCodes.AnalyticsView)]
    public async Task<IActionResult> Reports(CancellationToken ct)
    {
        var attendance = await Db.Database.SqlQuery<Attendance>($"""
            SELECT ses.session_date AS "Day",count(*)::int AS "Total",
              count(*) FILTER(WHERE ar.status='present')::int AS "Present",
              count(*) FILTER(WHERE ar.status='late')::int AS "Late",
              count(*) FILTER(WHERE ar.status='absent_excused')::int AS "Excused",
              count(*) FILTER(WHERE ar.status='absent_unexcused')::int AS "Absent"
            FROM public.attendance_records ar JOIN public.attendance_sessions ses ON ses.id=ar.session_id
            JOIN public.students st ON st.id=ar.student_id JOIN public.teaching_assignments ta ON ta.id=ses.teaching_assignment_id
            JOIN public.classes c ON c.id=ta.class_id
            WHERE ses.status='finalized' AND st.school_id={SchoolId} AND c.school_id={SchoolId}
            GROUP BY ses.session_date ORDER BY ses.session_date DESC
            """).ToListAsync(ct);
        var finance = Grants.Contains(PermissionCodes.FinanceSummaryView) ? await Db.Database.SqlQuery<Finance>($"""
            SELECT f.name AS "Name", sum(ch.amount-ch.discount) AS "Expected",sum(coalesce(a.paid,0)) AS "Collected"
            FROM public.fee_campaigns f JOIN public.student_charges ch ON ch.campaign_id=f.id
            LEFT JOIN LATERAL (SELECT sum(pa.amount) paid FROM public.payment_allocations pa
                JOIN public.payments p ON p.id=pa.payment_id AND p.school_id=f.school_id
                WHERE pa.charge_id=ch.id AND p.status IN ('verified','refunded')) a ON true
            WHERE f.school_id={SchoolId} GROUP BY f.id,f.name ORDER BY f.name
            """).ToListAsync(ct) : null;
        var grades = await Db.Database.SqlQuery<Grades>($"""
            SELECT sub.subject_name AS "Subject", count(distinct a.id)::int AS "Assessed",
                count(g.score)::int AS "Scores", round(avg(10.0*g.score/nullif(a.max_score,0)),2) AS "Average"
            FROM public.assessments a JOIN public.teaching_assignments ta ON ta.id=a.teaching_assignment_id
            JOIN public.classes c ON c.id=ta.class_id JOIN public.subjects sub ON sub.id=ta.subject_id
            LEFT JOIN public.grades g ON g.assessment_id=a.id AND EXISTS (
                SELECT 1 FROM public.students st WHERE st.id=g.student_id AND st.school_id=c.school_id)
            WHERE c.school_id={SchoolId} AND a.status='locked'
            GROUP BY sub.id,sub.subject_name ORDER BY sub.subject_name
            """).ToListAsync(ct);
        return Ok(new { attendance, finance, grades });
    }
}
