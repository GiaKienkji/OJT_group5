using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Npgsql;
using SOMS.Application.Modules.ParentPortal.Interfaces;
using SOMS.Application.Modules.StudentPortal.Interfaces;
using SOMS.Infrastructure.Data;

namespace SOMS.UnitTests;

public sealed class Tv3PostgresTests
{
    private static readonly Guid School = Guid.NewGuid();
    private static readonly Guid Staff = Guid.NewGuid();
    private static readonly Guid Teacher = Guid.NewGuid();
    private static readonly Guid Parent = Guid.NewGuid();
    private static readonly Guid Other = Guid.NewGuid();
    private static readonly Guid Class = Guid.NewGuid();
    private static readonly Guid Student = Guid.NewGuid();
    private static readonly Guid StudentUser = Guid.NewGuid();
    private static readonly Guid Assignment = Guid.NewGuid();
    private static readonly Guid Slot = Guid.NewGuid();
    private static readonly Guid Substitute = Guid.NewGuid();
    private static readonly Guid Department = Guid.NewGuid();
    private static readonly Guid OtherSchool = Guid.NewGuid();
    private static readonly Guid Asset = Guid.NewGuid();
    private static readonly Guid OtherAsset = Guid.NewGuid();
    private static readonly Guid Semester = Guid.NewGuid();
    private static readonly Guid EmptySemester = Guid.NewGuid();
    private static readonly Guid OtherTeacher = Guid.NewGuid();
    private static readonly Guid OtherStaff = Guid.NewGuid();
    private static readonly Guid PublishedExam = Guid.NewGuid();
    private static readonly Guid OtherDepartment = Guid.NewGuid();

    [Tv3PostgresFact]
    public Task TeacherNotifications_RequireLinkedStaffButNotTeachingAssignments() =>
        WithFixture(async (factory, postgres, _) =>
        {
            using var head = Actor(factory, Teacher);
            using var recipient = Actor(factory, OtherTeacher);
            const string inbox = "/api/teacher/notifications";
            await Execute(postgres, $"UPDATE staff SET department_id = '{Department}' WHERE id = '{OtherStaff}'");
            Assert.Empty((await recipient.GetFromJsonAsync<Identifier[]>("/api/teacher/assignments"))!);
            var notice = new { title = "Thông báo khi chưa phân công", message = "Họp tổ" };
            var sent = await head.PostAsJsonAsync($"/api/department/{Department}/notifications", notice);
            Assert.Equal(HttpStatusCode.OK, sent.StatusCode);
            Assert.Equal(1, (await sent.Content.ReadFromJsonAsync<NoticeRecipients>())!.Recipients);
            var item = Assert.Single((await recipient.GetFromJsonAsync<TeacherNotification[]>(inbox))!);
            Assert.Equal(notice.title, item.Title);
            var read = $"{inbox}/{item.Id}/read";

            // Keep the same teacher membership and session, varying only the staff link.
            await Execute(postgres, $"UPDATE staff SET user_id = NULL WHERE id = '{OtherStaff}'");
            Assert.Empty((await recipient.GetFromJsonAsync<Identifier[]>("/api/teacher/schools"))!);
            Assert.Equal(HttpStatusCode.Forbidden, (await recipient.GetAsync(inbox)).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await recipient.PutAsync(read, null)).StatusCode);

            await Execute(postgres, $"UPDATE staff SET user_id = '{OtherTeacher}' WHERE id = '{OtherStaff}'");
            Assert.Null(Assert.Single((await recipient.GetFromJsonAsync<TeacherNotification[]>(inbox))!).ReadAt);
            Assert.Equal(HttpStatusCode.NoContent, (await recipient.PutAsync(read, null)).StatusCode);
            Assert.NotNull(Assert.Single((await recipient.GetFromJsonAsync<TeacherNotification[]>(inbox))!).ReadAt);
        });

    [Tv3PostgresFact]
    public Task ParentMeeting_RevokedGuardianCannotReadOrChangeRsvp() =>
        WithFixture(async (factory, postgres, _) =>
        {
            using var teacher = Actor(factory, Teacher);
            using var parent = Actor(factory, Parent);
            var meetings = $"/api/teacher/schools/{School}/homeroom/{Class}/meetings";
            var startsAt = DateTimeOffset.UtcNow.AddDays(1);
            var created = await teacher.PostAsJsonAsync(meetings, new
            {
                title = "Revocation test", startsAt, endsAt = startsAt.AddHours(1)
            });
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
            var id = (await created.Content.ReadFromJsonAsync<Identifier>())!.Id;
            const string invitations = "/api/homeroom-chat/parent-meetings";
            var path = $"{invitations}/{id}/rsvp";
            Assert.Equal(HttpStatusCode.NoContent, (await parent.PutAsJsonAsync(path, new { response = "yes" })).StatusCode);
            await Execute(postgres, $"UPDATE student_guardians SET verified_at = NULL WHERE student_id = '{Student}'");
            var visible = (await parent.GetFromJsonAsync<Identifier[]>(invitations))!.Any(row => row.Id == id);
            var result = await parent.PutAsJsonAsync(path, new { response = "no" });
            await using var saved = new NpgsqlCommand(
                $"SELECT response FROM meeting_rsvps WHERE meeting_id = '{id}' AND user_id = '{Parent}'", postgres);
            var response = (string?)await saved.ExecuteScalarAsync();
            Assert.True(!visible && result.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Forbidden && response == "yes",
                $"Visible={visible}, HTTP={(int)result.StatusCode}, saved={response}");
        });

    [Tv3PostgresFact]
    public Task TeacherAndParent_UseScopedPostgresWorkflows() => WithFixture(VerifyWorkflows);

    private static async Task WithFixture(Func<WebApplicationFactory<Program>, NpgsqlConnection, DateOnly, Task> verify)
    {
        var settings = new NpgsqlConnectionStringBuilder(Environment.GetEnvironmentVariable("SOMS_TV3_TEST_POSTGRES"));
        Assert.Contains(settings.Host, new[] { "localhost", "127.0.0.1" });
        var database = "soms_tv3_" + Guid.NewGuid().ToString("N");
        await using var admin = new NpgsqlConnection(settings.ConnectionString);
        await admin.OpenAsync();
        await Execute(admin, $"""CREATE DATABASE "{database}" """);
        try
        {
            settings.Database = database;
            settings.Pooling = false;
            await using var postgres = new NpgsqlConnection(settings.ConnectionString);
            await postgres.OpenAsync();
            await Execute(postgres, await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "Fixtures", "tv3_schema.sql")));
            await Execute(postgres, await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "Fixtures", "tv3_substitution_acknowledgement.sql")));
            await Execute(postgres, await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "Fixtures", "tv3_department_plans.sql")));
            var date = DateOnly.FromDateTime(DateTime.UtcNow);
            var day = date.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture);
            var weekday = (int)date.DayOfWeek == 0 ? 7 : (int)date.DayOfWeek;
            await Seed(postgres, day, weekday);

            await using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            {
                builder.UseEnvironment("Testing");
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll<DbContextOptions<SomsDbContext>>();
                    services.AddScoped(_ => new DbContextOptionsBuilder<SomsDbContext>()
                        .UseNpgsql(settings.ConnectionString).Options);
                    services.AddAuthentication(options =>
                    {
                        options.DefaultAuthenticateScheme = FixtureAuth.SchemeName;
                        options.DefaultChallengeScheme = FixtureAuth.SchemeName;
                    })
                    .AddScheme<AuthenticationSchemeOptions, FixtureAuth>(FixtureAuth.SchemeName, _ => { });
                });
            });
            await verify(factory, postgres, date);
        }
        finally
        {
            await Execute(admin, $"""DROP DATABASE "{database}" WITH (FORCE)""");
        }
    }

    private static async Task VerifyWorkflows(WebApplicationFactory<Program> factory, NpgsqlConnection postgres, DateOnly date)
    {
            var day = date.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture);
            using var teacher = Actor(factory, Teacher);
            using var parent = Actor(factory, Parent);
            using var other = Actor(factory, Other);
            using var otherTeacher = Actor(factory, OtherTeacher);

            var assignmentPath = $"/api/teacher/assignments/{Assignment}";
            var assigned = Assert.Single((await teacher.GetFromJsonAsync<Identifier[]>("/api/teacher/assignments"))!);
            Assert.Equal(Assignment, assigned.Id);
            Assert.Empty((await otherTeacher.GetFromJsonAsync<Identifier[]>("/api/teacher/assignments"))!);
            var exams = Assert.Single((await teacher.GetFromJsonAsync<Identifier[]>(assignmentPath + "/exams"))!);
            Assert.Equal(PublishedExam, exams.Id);
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.GetAsync(assignmentPath + "/exams")).StatusCode);
            var initial = await teacher.GetAsync(assignmentPath + "/gradebook");
            Assert.Equal(HttpStatusCode.OK, initial.StatusCode);
            var gradebookRoster = (await initial.Content.ReadFromJsonAsync<GradebookRoster>())!;
            Assert.Equal(Student, Assert.Single(gradebookRoster.Roster).Id);
            Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync(assignmentPath + "/gradebook")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.GetAsync(assignmentPath + "/gradebook")).StatusCode);
            var created = await teacher.PostAsJsonAsync(assignmentPath + "/assessments",
                new { name = "Fixture assessment", kind = "regular", maxScore = 10, weight = 1 });
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
            var assessment = (await created.Content.ReadFromJsonAsync<Identifier>())!.Id;
            var gradePath = assignmentPath + $"/assessments/{assessment}/grades/{Student}";
            var changePath = $"/api/teacher/schools/{School}/requests/grade-change";
            var change = new { assessmentId = assessment, studentId = Student, proposedScore = 8.5m, reason = "Đối chiếu bài thi" };
            Assert.Equal(HttpStatusCode.NotFound, (await teacher.PutAsJsonAsync(
                assignmentPath + $"/assessments/{assessment}/grades/{Guid.NewGuid()}", new { score = 7 })).StatusCode);
            foreach (var score in new[] { 0m, 10m, 8.5m })
                Assert.Equal(HttpStatusCode.NoContent, (await teacher.PutAsJsonAsync(gradePath, new { score })).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PutAsJsonAsync(gradePath, new { score = -1 })).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PutAsJsonAsync(gradePath, new { score = "abc" })).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PostAsJsonAsync(changePath, change)).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.PutAsJsonAsync(gradePath, new { score = 8 })).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PutAsJsonAsync(gradePath, new { score = 11 })).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await teacher.PutAsJsonAsync(gradePath, new { score = 8 })).StatusCode);
            await Execute(postgres, $"UPDATE public.assessments SET status='locked' WHERE id='{assessment}'");
            Assert.Equal(HttpStatusCode.Conflict, (await teacher.PutAsJsonAsync(gradePath, new { score = 7 })).StatusCode);

            var attendancePath = assignmentPath + $"/attendance/{Slot}/{day}";
            var attendance = new { finalize = true, marks = new[] { new { studentId = Student, status = "present" } } };
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PutAsJsonAsync(
                assignmentPath + $"/attendance/{Guid.NewGuid()}/{day}", attendance)).StatusCode);
            foreach (var status in new[] { "late", "absent_excused", "absent_unexcused" })
            {
                var draft = new { finalize = false, marks = new[] { new { studentId = Student, status } } };
                Assert.Equal(HttpStatusCode.OK, (await teacher.PutAsJsonAsync(attendancePath, draft)).StatusCode);
                await using var mark = new NpgsqlCommand(
                    $"SELECT status FROM attendance_records WHERE student_id = '{Student}'", postgres);
                Assert.Equal(status, (string?)await mark.ExecuteScalarAsync());
            }
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.PutAsJsonAsync(attendancePath, attendance)).StatusCode);
            await using var parentScope = factory.Services.CreateAsyncScope();
            var parentPortal = parentScope.ServiceProvider.GetRequiredService<IParentPortalService>();
            var studentPortal = parentScope.ServiceProvider.GetRequiredService<IStudentPortalService>();
            Assert.Equal(HttpStatusCode.OK, (await teacher.PutAsJsonAsync(attendancePath,
                attendance with { finalize = false })).StatusCode);
            Assert.Equal(0, (await parentPortal.GetChildAttendanceAsync(Parent, Student)).TotalSessions);
            Assert.Equal(0, (await studentPortal.GetAttendanceAsync(StudentUser)).TotalSessions);
            using var secondSession = Actor(factory, Teacher);
            var results = await Task.WhenAll(teacher.PutAsJsonAsync(attendancePath, attendance),
                secondSession.PutAsJsonAsync(attendancePath, attendance));
            Assert.Single(results, result => result.StatusCode == HttpStatusCode.OK);
            Assert.Single(results, result => result.StatusCode == HttpStatusCode.Conflict);
            Assert.Equal(HttpStatusCode.Conflict, (await teacher.PutAsJsonAsync(attendancePath, attendance)).StatusCode);
            var publishedAttendance = await parentPortal.GetChildAttendanceAsync(Parent, Student);
            Assert.Equal(1, publishedAttendance.TotalSessions);
            Assert.Equal(1, publishedAttendance.PresentCount);
            Assert.Equal("present", Assert.Single(publishedAttendance.RecentRecords).Status);
            var studentAttendance = await studentPortal.GetAttendanceAsync(StudentUser, month: day[..7]);
            Assert.Equal(1, studentAttendance.PresentCount);
            Assert.Equal("Fixture subject", Assert.Single(studentAttendance.DailyDetails).SubjectList);
            Assert.Equal(0, (await studentPortal.GetAttendanceAsync(StudentUser, semester: "hk2")).TotalSessions);
            Assert.Equal(0, (await studentPortal.GetAttendanceAsync(Other)).TotalSessions);
            Assert.Equal(0, (await parentPortal.GetChildAttendanceAsync(Parent, Student, "Học kỳ II")).TotalSessions);
            Assert.Equal(0, (await parentPortal.GetChildAttendanceAsync(Other, Student)).TotalSessions);

            var homeroomPath = $"/api/teacher/schools/{School}/homeroom/{Class}";
            var homeroomRoster = await teacher.GetFromJsonAsync<HomeroomProfile[]>(homeroomPath + "/students");
            Assert.Equal(new HomeroomProfile(Student, "TV3-001", "enrolled"), Assert.Single(homeroomRoster!));
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.GetAsync(homeroomPath + "/students")).StatusCode);
            var summaryPath = homeroomPath + "/summary";
            var summary = (await teacher.GetFromJsonAsync<HomeroomSummary>(summaryPath))!;
            Assert.Equal(2, summary.Semesters.Length);
            Assert.Equal(1, Assert.Single(summary.Attendance).Present);
            Assert.Equal(8m, Assert.Single(summary.Grades).MeanOutOfTen);
            var selected = (await teacher.GetFromJsonAsync<HomeroomSummary>($"{summaryPath}?semesterId={Semester}"))!;
            Assert.Equal(1, Assert.Single(selected.Attendance).Present);
            Assert.Equal(8m, Assert.Single(selected.Grades).MeanOutOfTen);
            var empty = (await teacher.GetFromJsonAsync<HomeroomSummary>($"{summaryPath}?semesterId={EmptySemester}"))!;
            Assert.Equal(0, Assert.Single(empty.Attendance).Present);
            Assert.Empty(empty.Grades);
            Assert.Equal(HttpStatusCode.NotFound, (await teacher.GetAsync($"{summaryPath}?semesterId={Guid.NewGuid()}")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync(summaryPath)).StatusCode);

            var incidents = $"/api/teacher/schools/{School}/asset-incidents";
            var loans = $"/api/teacher/schools/{School}/asset-loans";
            var borrow = $"/api/teacher/schools/{School}/assets/{Asset}/loans";
            var loan = new { dueAt = DateTimeOffset.UtcNow.AddDays(1), notes = "Máy chiếu" };
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PostAsJsonAsync(borrow,
                loan with { dueAt = DateTimeOffset.UtcNow.AddDays(-1) })).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await teacher.PostAsJsonAsync(
                $"/api/teacher/schools/{School}/assets/{OtherAsset}/loans", loan)).StatusCode);
            var requested = await teacher.PostAsJsonAsync(borrow, loan);
            Assert.Equal(HttpStatusCode.Created, requested.StatusCode);
            var loanId = (await requested.Content.ReadFromJsonAsync<Identifier>())!.Id;
            Assert.Equal(loanId, Assert.Single((await teacher.GetFromJsonAsync<Identifier[]>(loans))!).Id);
            Assert.Empty((await otherTeacher.GetFromJsonAsync<Identifier[]>(loans))!);
            var incidentInput = new { priority = "medium", description = "Fixture incident" };
            Assert.Equal(HttpStatusCode.NotFound, (await parent.GetAsync(incidents)).StatusCode);
            Assert.Empty((await otherTeacher.GetFromJsonAsync<Incident[]>(incidents))!);
            Assert.Equal(HttpStatusCode.NotFound, (await teacher.GetAsync($"/api/teacher/schools/{OtherSchool}/asset-incidents")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await teacher.PostAsJsonAsync(
                $"/api/teacher/schools/{School}/assets/{OtherAsset}/incidents", incidentInput)).StatusCode);
            var incidentPath = $"/api/teacher/schools/{School}/assets/{Asset}/incidents";
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PostAsJsonAsync(
                incidentPath, new { priority = "invalid", description = "Fixture incident" })).StatusCode);
            var report = await teacher.PostAsJsonAsync(incidentPath, incidentInput);
            Assert.Equal(HttpStatusCode.Created, report.StatusCode);
            var incidentId = (await report.Content.ReadFromJsonAsync<Identifier>())!.Id;
            Assert.Equal("open", Assert.Single((await teacher.GetFromJsonAsync<Incident[]>(incidents))!).Status);
            await Execute(postgres, $"UPDATE public.asset_incidents SET status='closed' WHERE id='{incidentId}'");
            var closedIncident = Assert.Single((await teacher.GetFromJsonAsync<Incident[]>(incidents))!);
            Assert.Equal(incidentId, closedIncident.Id);
            Assert.Equal("closed", closedIncident.Status);

            var acknowledgement = $"/api/teacher/schools/{School}/substitutions/{Substitute}/acknowledge";
            Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsync(acknowledgement, null)).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await teacher.PutAsync(acknowledgement, null)).StatusCode);
            Assert.True(await IsAcknowledged(postgres));
            await Execute(postgres, $"UPDATE public.substitutions SET status='cancelled' WHERE id='{Substitute}'");
            Assert.False(await IsAcknowledged(postgres));
            Assert.Equal(HttpStatusCode.NotFound, (await teacher.PutAsync(acknowledgement, null)).StatusCode);
            Assert.False(await IsAcknowledged(postgres));

            var notePath = homeroomPath + "/notes";
            var support = new { studentId = Student, kind = "support", body = "Fixture support note" };
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.PostAsJsonAsync(notePath, support)).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await teacher.PostAsJsonAsync(notePath,
                support with { studentId = Guid.NewGuid() })).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PostAsJsonAsync(notePath,
                support with { kind = "invalid" })).StatusCode);
            Assert.Equal(HttpStatusCode.Created, (await teacher.PostAsJsonAsync(notePath, support)).StatusCode);
            Assert.Equal(HttpStatusCode.Created, (await teacher.PostAsJsonAsync(notePath,
                support with { kind = "behavior", body = "Fixture behavior note" })).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await parent.GetAsync(notePath)).StatusCode);
            var classNotes = (await teacher.GetFromJsonAsync<ClassNote[]>(notePath))!;
            Assert.Contains(new ClassNote(Student, "support", "Fixture support note"), classNotes);
            Assert.Contains(new ClassNote(Student, "behavior", "Fixture behavior note"), classNotes);

            var leaveRequestId = Guid.NewGuid();
            await Execute(postgres, $"""
                INSERT INTO public.workflow_requests
                    (id, school_id, requester_id, request_type, subject, student_id, status, submitted_at)
                VALUES ('{leaveRequestId}', '{School}', '{Parent}', 'student_leave', 'Fixture student leave', '{Student}', 'submitted', now());
                INSERT INTO public.approval_steps (request_id, step_no, assigned_role_code, assigned_user_id, status)
                VALUES ('{leaveRequestId}', 1, 'teacher', '{Teacher}', 'pending');
                """);
            var homeroomLeaves = homeroomPath + "/leave-requests";
            var leaveDecision = homeroomLeaves + $"/{leaveRequestId}/decision";
            Assert.Equal(leaveRequestId, Assert.Single((await teacher.GetFromJsonAsync<Identifier[]>(homeroomLeaves))!).Id);
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.PutAsJsonAsync(leaveDecision, new { decision = "approved" })).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PutAsJsonAsync(leaveDecision, new { decision = "pending" })).StatusCode);
            var acceptedLeave = await teacher.PutAsJsonAsync(leaveDecision, new { decision = "approved", comment = "Fixture evidence reviewed" });
            Assert.Equal(HttpStatusCode.OK, acceptedLeave.StatusCode);
            Assert.Equal("approved", (await acceptedLeave.Content.ReadFromJsonAsync<LeaveDecisionResult>())!.Status);
            Assert.Equal(HttpStatusCode.Conflict, (await teacher.PutAsJsonAsync(leaveDecision, new { decision = "rejected" })).StatusCode);
            await using var auditedLeave = new NpgsqlCommand("""
                SELECT actor_id FROM public.workflow_events
                WHERE request_id = @request AND old_status = 'submitted' AND new_status = 'approved'
                  AND note = 'Fixture evidence reviewed'
                """, postgres);
            auditedLeave.Parameters.AddWithValue("request", leaveRequestId);
            Assert.Equal(Teacher, (Guid)(await auditedLeave.ExecuteScalarAsync())!);

            const string submitLeave = "/api/parent/leave-requests";
            var leaveInput = new { studentId = Student, startDate = day, endDate = day, reason = "Fixture family leave" };
            Assert.Equal(HttpStatusCode.Forbidden, (await other.PostAsJsonAsync(submitLeave, leaveInput)).StatusCode);
            var submittedFamilyLeave = await parent.PostAsJsonAsync(submitLeave, leaveInput);
            Assert.Equal(HttpStatusCode.Created, submittedFamilyLeave.StatusCode);
            var familyLeaveId = (await submittedFamilyLeave.Content.ReadFromJsonAsync<Identifier>())!.Id;
            Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsync(submitLeave + $"/{familyLeaveId}/cancel", null)).StatusCode);
            var rejectedLeave = await teacher.PutAsJsonAsync(homeroomLeaves + $"/{familyLeaveId}/decision",
                new { decision = "rejected", comment = "Fixture rejection" });
            Assert.Equal(HttpStatusCode.OK, rejectedLeave.StatusCode);
            Assert.Equal("rejected", (await rejectedLeave.Content.ReadFromJsonAsync<LeaveDecisionResult>())!.Status);

            var noticePath = homeroomPath + "/notifications";
            var familyNotice = new { title = "Fixture homeroom notice", message = "Notice for verified guardian" };
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.PostAsJsonAsync(noticePath, familyNotice)).StatusCode);
            var familyNoticeResponse = await teacher.PostAsJsonAsync(noticePath, familyNotice);
            Assert.Equal(HttpStatusCode.OK, familyNoticeResponse.StatusCode);
            Assert.Equal(1, (await familyNoticeResponse.Content.ReadFromJsonAsync<NoticeRecipients>())!.Recipients);
            await using var familyRecipient = new NpgsqlCommand("""
                SELECT user_id FROM public.notifications WHERE title = 'Fixture homeroom notice'
                """, postgres);
            Assert.Equal(Parent, (Guid)(await familyRecipient.ExecuteScalarAsync())!);
            const string parentNoticePath = "/api/parent/homeroom-notices";
            var deliveredNotice = Assert.Single((await parent.GetFromJsonAsync<FamilyNotice[]>(parentNoticePath))!);
            Assert.Equal(familyNotice.title, deliveredNotice.Title);
            Assert.Null(deliveredNotice.ReadAt);
            Assert.Empty((await other.GetFromJsonAsync<FamilyNotice[]>(parentNoticePath))!);
            var markFamilyNoticeRead = parentNoticePath + $"/{deliveredNotice.Id}/read";
            Assert.Equal(HttpStatusCode.Forbidden, (await teacher.PutAsync(markFamilyNoticeRead, null)).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsync(markFamilyNoticeRead, null)).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await parent.PutAsync(markFamilyNoticeRead, null)).StatusCode);
            var readNotice = Assert.Single((await parent.GetFromJsonAsync<FamilyNotice[]>(parentNoticePath))!);
            Assert.NotNull(readNotice.ReadAt);
            Assert.Equal(HttpStatusCode.NoContent, (await parent.PutAsync(markFamilyNoticeRead, null)).StatusCode);
            Assert.Equal(readNotice, Assert.Single((await parent.GetFromJsonAsync<FamilyNotice[]>(parentNoticePath))!));

            var thread = $"/api/homeroom-chat/students/{Student}/contacts/";
            Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync(thread + Teacher + "/messages")).StatusCode);
            Assert.Equal(HttpStatusCode.Created, (await teacher.PostAsJsonAsync(thread + Parent + "/messages", new { body = "Fixture message" })).StatusCode);
            Assert.Equal(HttpStatusCode.Created, (await parent.PostAsJsonAsync(thread + Teacher + "/messages", new { body = "Fixture reply" })).StatusCode);
            var messages = await teacher.GetFromJsonAsync<ChatEntry[]>(thread + Parent + "/messages");
            Assert.Collection(messages!, item => Assert.True(item.IsMine), item => Assert.False(item.IsMine));
            var meetings = $"/api/teacher/schools/{School}/homeroom/{Class}/meetings";
            var startsAt = DateTimeOffset.UtcNow.AddDays(1);
            var invitation = await teacher.PostAsJsonAsync(meetings, new
            {
                title = "Fixture parent meeting", startsAt, endsAt = startsAt.AddHours(1)
            });
            Assert.Equal(HttpStatusCode.Created, invitation.StatusCode);
            var meetingId = (await invitation.Content.ReadFromJsonAsync<Identifier>())!.Id;
            var parentMeetings = "/api/homeroom-chat/parent-meetings";
            var rsvp = parentMeetings + $"/{meetingId}/rsvp";
            Assert.Single((await parent.GetFromJsonAsync<Identifier[]>(parentMeetings))!);
            Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsJsonAsync(rsvp, new { response = "yes" })).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await parent.PutAsJsonAsync(rsvp, new { response = "yes" })).StatusCode);
            var meetingResults = await teacher.GetFromJsonAsync<MeetingSummary[]>(meetings);
            Assert.Equal(1, Assert.Single(meetingResults!).Accepted);

            await Execute(postgres, "UPDATE public.student_guardians SET verified_at = NULL");
            var afterUnlink = await teacher.PostAsJsonAsync(noticePath, familyNotice);
            Assert.Equal(0, (await afterUnlink.Content.ReadFromJsonAsync<NoticeRecipients>())!.Recipients);
            Assert.Empty((await parent.GetFromJsonAsync<FamilyNotice[]>(parentNoticePath))!);
            Assert.Equal(HttpStatusCode.NotFound, (await parent.PutAsync(markFamilyNoticeRead, null)).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await parent.GetAsync(thread + Teacher + "/messages")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await parent.PostAsJsonAsync(thread + Teacher + "/messages",
                new { body = "After unlink" })).StatusCode);

            var departmentPath = $"/api/department/{Department}";
            var departments = (await teacher.GetFromJsonAsync<DepartmentTeacher[]>("/api/department/teaching"))!;
            var departmentTeacher = Assert.Single(departments);
            Assert.Equal(Department, departmentTeacher.DepartmentId);
            Assert.Equal(2, departmentTeacher.WeeklyPeriods);
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.GetAsync(departmentPath + "/plans")).StatusCode);

            var departmentTasks = departmentPath + "/tasks";
            var dueAt = DateTimeOffset.UtcNow.AddDays(1).ToOffset(TimeSpan.FromHours(7));
            var createdTask = await teacher.PostAsJsonAsync(departmentTasks, new
            {
                staffId = Staff, title = "Fixture assignment", priority = "medium", dueAt
            });
            Assert.Equal(HttpStatusCode.Created, createdTask.StatusCode);
            var taskId = (await createdTask.Content.ReadFromJsonAsync<Identifier>())!.Id;
            var taskProgress = $"/api/teacher/schools/{School}/tasks/{taskId}/progress";
            var feedback = new { status = "blocked", note = "  Fixture feedback  " };
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.PutAsJsonAsync(taskProgress, feedback)).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PutAsJsonAsync(
                taskProgress, new { status = "invalid", note = "Invalid state" })).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await teacher.PutAsJsonAsync(taskProgress, feedback)).StatusCode);
            var task = Assert.Single((await teacher.GetFromJsonAsync<DepartmentTask[]>(departmentTasks))!);
            Assert.Equal(taskId, task.Id);
            Assert.Equal("blocked", task.Status);
            Assert.Equal("Fixture feedback", task.LatestFeedback);
            Assert.Equal(dueAt.ToUnixTimeSeconds(), task.DueAt!.Value.ToUnixTimeSeconds());
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.GetAsync(departmentTasks)).StatusCode);
            var completion = new { status = "done", note = "Finished" };
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.PutAsJsonAsync(taskProgress, completion)).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await teacher.PutAsJsonAsync(taskProgress, completion)).StatusCode);
            Assert.Equal("done", Assert.Single((await teacher.GetFromJsonAsync<DepartmentTask[]>(departmentTasks))!).Status);
            Assert.Equal(HttpStatusCode.NoContent, (await teacher.PutAsync(departmentTasks + $"/{taskId}/complete", null)).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await teacher.PutAsJsonAsync(taskProgress, feedback)).StatusCode);
            Assert.Equal("done", Assert.Single((await teacher.GetFromJsonAsync<DepartmentTask[]>(departmentTasks))!).Status);

            var gradeProgress = await teacher.GetFromJsonAsync<DepartmentGradeProgress[]>(departmentPath + "/grade-progress");
            var progress = Assert.Single(gradeProgress!);
            Assert.Equal(Assignment, progress.AssignmentId);
            Assert.Equal(1, progress.EnteredScores);
            Assert.Equal(8m, progress.MeanOutOfTen);
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.GetAsync(departmentPath + "/grade-progress?csv=true")).StatusCode);
            var reportCsv = await teacher.GetAsync(departmentPath + "/grade-progress?csv=true");
            Assert.Equal(HttpStatusCode.OK, reportCsv.StatusCode);
            Assert.Equal("text/csv", reportCsv.Content.Headers.ContentType!.MediaType);
            Assert.Contains("\"Fixture teacher\",\"Fixture class\",\"Fixture subject\",1,1,8", await reportCsv.Content.ReadAsStringAsync());

            var teacherRequests = $"/api/teacher/schools/{School}/requests";
            var leaveApplication = new { subject = "Fixture leave", reason = "Fixture reason", startsOn = date, endsOn = date };
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PostAsJsonAsync(teacherRequests + "/leave",
                leaveApplication with { endsOn = date.AddDays(-1) })).StatusCode);
            var submittedLeave = await teacher.PostAsJsonAsync(teacherRequests + "/leave", leaveApplication);
            Assert.Equal(HttpStatusCode.Created, submittedLeave.StatusCode);
            var leaveId = (await submittedLeave.Content.ReadFromJsonAsync<Identifier>())!.Id;
            var teacherLeave = Assert.Single((await teacher.GetFromJsonAsync<TeacherLeave[]>(teacherRequests))!);
            Assert.Equal(leaveId, teacherLeave.Id);
            Assert.Equal("submitted", teacherLeave.Status);
            Assert.Empty((await otherTeacher.GetFromJsonAsync<TeacherLeave[]>(teacherRequests))!);
            var leaveComment = departmentPath + $"/requests/{leaveId}/comments";
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.PostAsJsonAsync(leaveComment,
                new { comment = "Outside department" })).StatusCode);
            Assert.Equal(HttpStatusCode.Created, (await teacher.PostAsJsonAsync(leaveComment,
                new { comment = "Department review note" })).StatusCode);
            await using var recordedComment = new NpgsqlCommand("""
                SELECT note FROM public.workflow_events WHERE request_id = @id AND event_type = 'department_comment'
                """, postgres);
            recordedComment.Parameters.AddWithValue("id", leaveId);
            Assert.Equal("Department review note", (string?)await recordedComment.ExecuteScalarAsync());

            var swaps = $"/api/teacher/schools/{School}/schedule-changes";
            var swap = new { slotId = Slot, proposedDate = date.AddDays(1), reason = "Fixture timetable change" };
            Assert.Equal(HttpStatusCode.BadRequest, (await otherTeacher.PostAsJsonAsync(swaps, swap)).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PostAsJsonAsync(swaps,
                swap with { proposedDate = date.AddDays(30) })).StatusCode);
            var submittedSwap = await teacher.PostAsJsonAsync(swaps, swap);
            Assert.Equal(HttpStatusCode.Created, submittedSwap.StatusCode);
            var swapId = (await submittedSwap.Content.ReadFromJsonAsync<Identifier>())!.Id;
            Assert.Equal(swapId, Assert.Single((await teacher.GetFromJsonAsync<Identifier[]>(swaps))!).Id);
            Assert.Empty((await otherTeacher.GetFromJsonAsync<Identifier[]>(swaps))!);
            var departmentRequests = (await teacher.GetFromJsonAsync<DepartmentRequest[]>(departmentPath + "/requests"))!;
            Assert.Contains(departmentRequests, row => row.Id == swapId && row.Type == "schedule_change" && row.Status == "submitted");
            Assert.Contains(departmentRequests, row => row.Id == leaveId && row.Type == "teacher_leave" && row.Status == "submitted");
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.GetAsync(departmentPath + "/requests")).StatusCode);
            var plan = new { title = "Fixture plan", startsOn = day, endsOn = day };
            Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsJsonAsync(departmentPath + "/plans", plan)).StatusCode);
            var planResponse = await teacher.PostAsJsonAsync(departmentPath + "/plans", plan);
            Assert.Equal(HttpStatusCode.Created, planResponse.StatusCode);
            var planId = (await planResponse.Content.ReadFromJsonAsync<Identifier>())!.Id;
            var planStatus = departmentPath + $"/plans/{planId}/status";
            Assert.Equal(HttpStatusCode.Conflict, (await teacher.PutAsJsonAsync(planStatus, new { status = "completed" })).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await teacher.PutAsJsonAsync(planStatus, new { status = "active" })).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await teacher.PutAsJsonAsync(planStatus, new { status = "completed" })).StatusCode);

            var proposal = new { assignmentId = Assignment, staffId = Staff, weeklyPeriods = 3, reason = "Fixture proposal" };
            Assert.Equal(HttpStatusCode.Created, (await teacher.PostAsJsonAsync(departmentPath + "/assignment-proposals", proposal)).StatusCode);
            var listed = await teacher.GetFromJsonAsync<Identifier[]>(departmentPath + "/assignment-proposals");
            Assert.Single(listed!);
            await using var workflow = new NpgsqlCommand("""
                SELECT count(*)::int FROM public.approval_steps WHERE assigned_role_code='academic_affairs' AND status='pending'
                """, postgres);
            Assert.Equal(1, (int)(await workflow.ExecuteScalarAsync())!);

            // Reassign the other teacher only after the cross-department checks above.
            await Execute(postgres, $"UPDATE public.staff SET department_id = '{Department}' WHERE id = '{OtherStaff}'");
            var noticesPath = departmentPath + "/notifications";
            var notice = new { title = "Fixture department notice", message = "Check the department meeting." };
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.PostAsJsonAsync(noticesPath, notice)).StatusCode);
            var announcement = await teacher.PostAsJsonAsync(noticesPath, notice);
            Assert.Equal(HttpStatusCode.OK, announcement.StatusCode);
            Assert.Equal(1, (await announcement.Content.ReadFromJsonAsync<NoticeRecipients>())!.Recipients);

            var meetingPath = departmentPath + "/meetings";
            var start = DateTimeOffset.UtcNow.AddDays(2);
            var meeting = new { title = "Fixture department meeting", startsAt = start, endsAt = start.AddHours(1) };
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PostAsJsonAsync(meetingPath,
                meeting with { endsAt = start.AddMinutes(-1) })).StatusCode);
            Assert.Equal(HttpStatusCode.Created, (await teacher.PostAsJsonAsync(meetingPath, meeting)).StatusCode);
            Assert.Equal(1, Assert.Single((await teacher.GetFromJsonAsync<DepartmentMeeting[]>(meetingPath))!).Invited);
            Assert.Equal(HttpStatusCode.NotFound, (await otherTeacher.GetAsync(meetingPath)).StatusCode);

            const string teacherNotices = "/api/teacher/notifications";
            var received = (await otherTeacher.GetFromJsonAsync<TeacherNotification[]>(teacherNotices))!;
            Assert.Contains(received, row => row.Title == meeting.title);
            var unread = Assert.Single(received, row => row.Title == notice.title);
            Assert.Null(unread.ReadAt);
            var markRead = teacherNotices + $"/{unread.Id}/read";
            Assert.Equal(HttpStatusCode.NotFound, (await teacher.PutAsync(markRead, null)).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await otherTeacher.PutAsync(markRead, null)).StatusCode);
            var read = Assert.Single((await otherTeacher.GetFromJsonAsync<TeacherNotification[]>(teacherNotices))!,
                row => row.Id == unread.Id);
            Assert.NotNull(read.ReadAt);
            Assert.Equal(HttpStatusCode.NoContent, (await otherTeacher.PutAsync(markRead, null)).StatusCode);
            var reread = Assert.Single((await otherTeacher.GetFromJsonAsync<TeacherNotification[]>(teacherNotices))!,
                row => row.Id == unread.Id);
            Assert.Equal(read.ReadAt, reread.ReadAt);

            // Submit after the leave-only request list has been verified.
            Assert.Equal(HttpStatusCode.BadRequest, (await otherTeacher.PostAsJsonAsync(changePath, change)).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PostAsJsonAsync(changePath,
                change with { proposedScore = 11 })).StatusCode);
            var submission = await teacher.PostAsJsonAsync(changePath, change);
            Assert.Equal(HttpStatusCode.Created, submission.StatusCode);
            var changeId = (await submission.Content.ReadFromJsonAsync<Identifier>())!.Id;
            Assert.Contains((await teacher.GetFromJsonAsync<Identifier[]>(teacherRequests))!, row => row.Id == changeId);
            await using var checkChange = new NpgsqlCommand($"""
                SELECT count(*) = 1 AND bool_and(id = '{changeId}' AND status = 'submitted'
                    AND student_id = '{Student}' AND requester_id = '{Teacher}'
                    AND description::jsonb->>'assessmentId' = '{assessment}'
                    AND (description::jsonb->>'proposedScore')::numeric = 8.5)
                    AND (SELECT score FROM grades WHERE assessment_id = '{assessment}' AND student_id = '{Student}') = 8
                FROM workflow_requests WHERE request_type = 'grade_change'
                """, postgres);
            Assert.True((bool)(await checkChange.ExecuteScalarAsync())!);

            var substitutePath = departmentPath + "/substitutions";
            var nextWeek = new { slotId = Slot, date = date.AddDays(7), staffId = OtherStaff };
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PostAsJsonAsync(substitutePath,
                nextWeek with { staffId = Staff })).StatusCode);
            Assert.Equal(HttpStatusCode.Created, (await teacher.PostAsJsonAsync(substitutePath, nextWeek)).StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, (await teacher.PostAsJsonAsync(substitutePath, nextWeek)).StatusCode);
    }

    private static Task Seed(NpgsqlConnection connection, string day, int weekday)
    {
        var year = Guid.NewGuid();
        var subject = Guid.NewGuid();
        var version = Guid.NewGuid();
        var period = Guid.NewGuid();
        var guardian = Guid.NewGuid();
        return Execute(connection, $"""
            INSERT INTO profiles VALUES ('{Teacher}'), ('{Parent}'), ('{Other}'), ('{OtherTeacher}');
            INSERT INTO schools VALUES ('{School}', 'Fixture school', 'UTC', 'active');
            INSERT INTO schools VALUES ('{OtherSchool}', 'Other fixture school', 'UTC', 'active');
            INSERT INTO assets VALUES ('{Asset}', '{School}', 'Fixture asset', 'working'),
                ('{OtherAsset}', '{OtherSchool}', 'Other fixture asset', 'working');
            INSERT INTO asset_incidents (id, asset_id, reported_by, priority, description, status)
                VALUES (gen_random_uuid(), '{Asset}', '{Other}', 'medium', 'Another report', 'open'),
                       (gen_random_uuid(), '{OtherAsset}', '{Teacher}', 'medium', 'Report from another school', 'open');
            INSERT INTO school_memberships VALUES ('{Teacher}', '{School}', 'teacher', 'active', NULL, NULL),
                ('{Teacher}', '{School}', 'head_of_department', 'active', NULL, NULL),
                ('{Parent}', '{School}', 'parent', 'active', NULL, NULL),
                ('{OtherTeacher}', '{School}', 'teacher', 'active', NULL, NULL),
                ('{OtherTeacher}', '{School}', 'head_of_department', 'active', NULL, NULL);
            INSERT INTO departments VALUES ('{Department}', '{School}', '{Staff}', 'Fixture department'),
                ('{OtherDepartment}', '{School}', '{OtherStaff}', 'Other department');
            INSERT INTO staff VALUES ('{Staff}', '{School}', '{Teacher}', 'Fixture teacher', 'teacher', 'active', '{Department}'),
                ('{OtherStaff}', '{School}', '{OtherTeacher}', 'Other teacher', 'teacher', 'active', '{OtherDepartment}');
            INSERT INTO academic_years VALUES ('{year}', '{School}', 'active', 'Fixture academic year');
            INSERT INTO semesters VALUES ('{Semester}', '{year}', DATE '{day}' - 10, DATE '{day}' + 10, 'Current term', 1),
                ('{EmptySemester}', '{year}', DATE '{day}' + 11, DATE '{day}' + 21, 'Next term', 2);
            INSERT INTO classes VALUES ('{Class}', '{School}', '{year}', 'Fixture class', '{Staff}');
            INSERT INTO students (id, school_id, full_name, student_code, user_id)
            VALUES ('{Student}', '{School}', 'Fixture student', 'TV3-001', '{StudentUser}');
            INSERT INTO class_enrollments VALUES ('{Class}', '{Student}', 'active', DATE '{day}' - 1, NULL);
            INSERT INTO subjects VALUES ('{subject}', 'Fixture subject');
            INSERT INTO exam_schedules (id, class_id, subject_id, semester_id, starts_at, ends_at, status) VALUES
                ('{PublishedExam}', '{Class}', '{subject}', '{Semester}', now(), now() + interval '1 hour', 'published'),
                (gen_random_uuid(), '{Class}', '{subject}', '{Semester}', now(), now() + interval '2 hours', 'draft'),
                (gen_random_uuid(), '{Class}', '{subject}', '{EmptySemester}', now(), now() + interval '3 hours', 'published');
            INSERT INTO teaching_assignments VALUES ('{Assignment}', '{Class}', '{subject}', '{Semester}', '{Staff}', 'active', 2);
            INSERT INTO timetable_versions VALUES ('{version}', '{Semester}', 'published');
            INSERT INTO period_definitions VALUES ('{period}', 1, 'morning', '{School}', '08:00');
            INSERT INTO timetable_slots VALUES ('{Slot}', '{period}', gen_random_uuid(), '{version}', '{Assignment}', {weekday});
            INSERT INTO substitutions VALUES ('{Substitute}', '{Slot}', DATE '{day}', '{Staff}', '{Other}', 'confirmed', NULL);
            INSERT INTO guardians VALUES ('{guardian}', '{School}', '{Parent}', 'Fixture parent');
            INSERT INTO student_guardians (student_id, guardian_id, verified_at) VALUES ('{Student}', '{guardian}', now());
            """);
    }

    private static HttpClient Actor(WebApplicationFactory<Program> factory, Guid user)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-TV3-Fixture-Actor", user.ToString());
        return client;
    }

    private static async Task Execute(NpgsqlConnection connection, string sql)
    {
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }

    private static async Task<bool> IsAcknowledged(NpgsqlConnection connection)
    {
        await using var command = new NpgsqlCommand(
            "SELECT tv3_acknowledged_at IS NOT NULL FROM public.substitutions WHERE id = @id", connection);
        command.Parameters.AddWithValue("id", Substitute);
        return (bool)(await command.ExecuteScalarAsync())!;
    }

    public sealed record Identifier(Guid Id);
    public sealed record Incident(Guid Id, string Status);
    public sealed record HomeroomSummary(Identifier[] Semesters, AttendanceCount[] Attendance, GradeMean[] Grades);
    public sealed record AttendanceCount(int Present);
    public sealed record GradeMean(decimal MeanOutOfTen);
    public sealed record DepartmentTeacher(Guid DepartmentId, int? WeeklyPeriods);
    public sealed record DepartmentTask(Guid Id, string Status, DateTimeOffset? DueAt, string? LatestFeedback);
    public sealed record DepartmentGradeProgress(Guid AssignmentId, int EnteredScores, decimal MeanOutOfTen);
    public sealed record TeacherLeave(Guid Id, string Status);
    public sealed record DepartmentRequest(Guid Id, string Type, string Status);
    public sealed record GradebookRoster(Identifier[] Roster);
    public sealed record HomeroomProfile(Guid Id, string Code, string Status);
    public sealed record NoticeRecipients(int Recipients);
    public sealed record LeaveDecisionResult(string Status);
    public sealed record FamilyNotice(Guid Id, string Title, DateTimeOffset? ReadAt);
    public sealed record ClassNote(Guid StudentId, string Kind, string Body);
    public sealed record DepartmentMeeting(int Invited);
    public sealed record TeacherNotification(Guid Id, string Title, DateTimeOffset? ReadAt);
    public sealed record ChatEntry(bool IsMine);
    public sealed record MeetingSummary(int Accepted);

    public sealed class Tv3PostgresFactAttribute : FactAttribute
    {
        public Tv3PostgresFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("SOMS_TV3_TEST_POSTGRES")))
                Skip = "Set SOMS_TV3_TEST_POSTGRES to an isolated local PostgreSQL instance that permits creating a test database.";
        }
    }

    private sealed class FixtureAuth(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        public const string SchemeName = "TV3Fixture";
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            if (!Guid.TryParse(Request.Headers["X-TV3-Fixture-Actor"], out var actor))
                return Task.FromResult(AuthenticateResult.NoResult());

            var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, actor.ToString())], SchemeName);
            if (actor == Parent || actor == Other)
                identity.AddClaim(new Claim(ClaimTypes.Role, "parent"));
            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName)));
        }
    }
}
