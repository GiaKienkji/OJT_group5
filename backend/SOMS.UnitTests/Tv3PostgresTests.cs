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
    private static readonly Guid Assignment = Guid.NewGuid();
    private static readonly Guid Slot = Guid.NewGuid();
    private static readonly Guid Substitute = Guid.NewGuid();
    private static readonly Guid Department = Guid.NewGuid();

    [Tv3PostgresFact]
    public async Task TeacherAndParent_UseScopedPostgresWorkflows()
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
            using var teacher = Actor(factory, Teacher);
            using var parent = Actor(factory, Parent);
            using var other = Actor(factory, Other);

            var assignmentPath = $"/api/teacher/assignments/{Assignment}";
            var initial = await teacher.GetAsync(assignmentPath + "/gradebook");
            Assert.Equal(HttpStatusCode.OK, initial.StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync(assignmentPath + "/gradebook")).StatusCode);
            var created = await teacher.PostAsJsonAsync(assignmentPath + "/assessments",
                new { name = "Fixture assessment", kind = "regular", maxScore = 10, weight = 1 });
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
            var assessment = (await created.Content.ReadFromJsonAsync<Identifier>())!.Id;
            var gradePath = assignmentPath + $"/assessments/{assessment}/grades/{Student}";
            Assert.Equal(HttpStatusCode.BadRequest, (await teacher.PutAsJsonAsync(gradePath, new { score = 11 })).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await teacher.PutAsJsonAsync(gradePath, new { score = 8 })).StatusCode);
            await Execute(postgres, $"UPDATE public.assessments SET status='locked' WHERE id='{assessment}'");
            Assert.Equal(HttpStatusCode.Conflict, (await teacher.PutAsJsonAsync(gradePath, new { score = 7 })).StatusCode);

            var attendancePath = assignmentPath + $"/attendance/{Slot}/{day}";
            var attendance = new { finalize = true, marks = new[] { new { studentId = Student, status = "present" } } };
            Assert.Equal(HttpStatusCode.OK, (await teacher.PutAsJsonAsync(attendancePath, attendance)).StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, (await teacher.PutAsJsonAsync(attendancePath, attendance)).StatusCode);

            var acknowledgement = $"/api/teacher/schools/{School}/substitutions/{Substitute}/acknowledge";
            Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsync(acknowledgement, null)).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await teacher.PutAsync(acknowledgement, null)).StatusCode);
            Assert.True(await IsAcknowledged(postgres));
            await Execute(postgres, $"UPDATE public.substitutions SET status='cancelled' WHERE id='{Substitute}'");
            Assert.False(await IsAcknowledged(postgres));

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
            Assert.Equal(HttpStatusCode.NotFound, (await parent.GetAsync(thread + Teacher + "/messages")).StatusCode);

            var departmentPath = $"/api/department/{Department}";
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
        }
        finally
        {
            await Execute(admin, $"""DROP DATABASE "{database}" WITH (FORCE)""");
        }
    }

    private static Task Seed(NpgsqlConnection connection, string day, int weekday)
    {
        var year = Guid.NewGuid();
        var term = Guid.NewGuid();
        var subject = Guid.NewGuid();
        var version = Guid.NewGuid();
        var period = Guid.NewGuid();
        var guardian = Guid.NewGuid();
        return Execute(connection, $"""
            INSERT INTO profiles VALUES ('{Teacher}'), ('{Parent}'), ('{Other}');
            INSERT INTO schools VALUES ('{School}', 'Fixture school', 'UTC', 'active');
            INSERT INTO school_memberships VALUES ('{Teacher}', '{School}', 'teacher', 'active', NULL, NULL),
                ('{Teacher}', '{School}', 'head_of_department', 'active', NULL, NULL),
                ('{Parent}', '{School}', 'parent', 'active', NULL, NULL);
            INSERT INTO departments VALUES ('{Department}', '{School}', '{Staff}');
            INSERT INTO staff VALUES ('{Staff}', '{School}', '{Teacher}', 'Fixture teacher', 'teacher', 'active', '{Department}');
            INSERT INTO academic_years VALUES ('{year}', '{School}', 'active');
            INSERT INTO semesters VALUES ('{term}', '{year}', DATE '{day}' - 10, DATE '{day}' + 10);
            INSERT INTO classes VALUES ('{Class}', '{School}', '{year}', 'Fixture class', '{Staff}');
            INSERT INTO students VALUES ('{Student}', '{School}', 'Fixture student');
            INSERT INTO class_enrollments VALUES ('{Class}', '{Student}', 'active', DATE '{day}' - 1, NULL);
            INSERT INTO subjects VALUES ('{subject}', 'Fixture subject');
            INSERT INTO teaching_assignments VALUES ('{Assignment}', '{Class}', '{subject}', '{term}', '{Staff}', 'active', 2);
            INSERT INTO timetable_versions VALUES ('{version}', '{term}', 'published');
            INSERT INTO period_definitions VALUES ('{period}', 1, 'morning');
            INSERT INTO timetable_slots VALUES ('{Slot}', '{period}', gen_random_uuid(), '{version}', '{Assignment}', {weekday});
            INSERT INTO substitutions VALUES ('{Substitute}', '{Slot}', DATE '{day}', '{Staff}', '{Other}', 'confirmed', NULL);
            INSERT INTO guardians VALUES ('{guardian}', '{School}', '{Parent}', 'Fixture parent');
            INSERT INTO student_guardians VALUES ('{Student}', '{guardian}', now());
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
            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName)));
        }
    }
}
