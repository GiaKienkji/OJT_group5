using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text.Json;
using SOMS.Application.Modules.StudentPortal.DTOs;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Npgsql;
using SOMS.Application.Modules.Academic;
using SOMS.Infrastructure.Data;
using Xunit;

namespace SOMS.UnitTests;

public sealed class AcademicPostgresTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    [AcademicPostgresFact]
    public async Task SchoolScopeAndConcurrentEnrollmentPreserveCapacityAndHistory()
    {
        var connection = new NpgsqlConnectionStringBuilder(Environment.GetEnvironmentVariable("SOMS_ACADEMIC_TEST_DB"));
        Assert.Equal("127.0.0.1", connection.Host);
        Assert.Contains(connection.Database, new[] { "academic_m0_test", "academic_baseline_test" });
        await using var database = new NpgsqlConnection(connection.ConnectionString);
        await database.OpenAsync();

        var school = Guid.NewGuid();
        var otherSchool = Guid.NewGuid();
        var actor = Guid.NewGuid();
        var role = $"fixture_{school:N}";
        var year = Guid.NewGuid();
        var grade = Guid.NewGuid();
        var origin = Guid.NewGuid();
        var target = Guid.NewGuid();
        var foreignClass = Guid.NewGuid();
        var otherYear = Guid.NewGuid();
        var otherGrade = Guid.NewGuid();
        var firstStudent = Guid.NewGuid();
        var secondStudent = Guid.NewGuid();
        var studentAccount = Guid.NewGuid();
        var otherAccount = Guid.NewGuid();
        var semester = Guid.NewGuid();
        var teacher = Guid.NewGuid();
        var secondTeacher = Guid.NewGuid();
        var foreignTeacher = Guid.NewGuid();
        var reviewer = Guid.NewGuid();
        var reviewerRole = $"review_{school:N}";
        var room = Guid.NewGuid();
        var firstPeriod = Guid.NewGuid();
        var overlapPeriod = Guid.NewGuid();

        await Execute(database, $"""
            INSERT INTO public.schools (id, code, name, timezone)
            VALUES ('{school}', '{school}', 'School A', 'Asia/Ho_Chi_Minh'),
                   ('{otherSchool}', '{otherSchool}', 'School B', 'America/Los_Angeles');
            INSERT INTO auth.users (id) VALUES ('{actor}'), ('{studentAccount}'), ('{otherAccount}'), ('{reviewer}');
            INSERT INTO public.profiles (id, full_name)
            VALUES ('{actor}', 'Academic staff'), ('{studentAccount}', 'Học Sinh Kiểm Thử'), ('{otherAccount}', 'Học Sinh Kiểm Thử'),
                   ('{reviewer}', 'Reviewer');
            INSERT INTO public.roles (code, name_vi) VALUES ('{role}', 'Academic test'), ('student', 'Student'), ('{reviewerRole}', 'Reviewer'), ('school_management', 'Ban giám hiệu')
            ON CONFLICT (code) DO NOTHING;
            INSERT INTO public.permissions (code, description)
            VALUES ('academic.manage', 'Context'), ('classes.manage', 'Classes'), ('students.manage', 'Students'),
                   ('subjects.manage', 'Subjects'), ('teaching_assignments.manage', 'Teaching'), ('homeroom.assign', 'Homeroom'),
                   ('timetables.draft', 'Draft'), ('timetables.approve', 'Approve'), ('timetables.publish', 'Publish'),
                   ('exams.manage', 'Exams'), ('scheduling.manage', 'Substitutions'), ('scheduling.approve', 'Approve Scheduling'),
                   ('student_timetable.view', 'View Calendar'), ('workflow.approve', 'Review requests')
            ON CONFLICT (code) DO NOTHING;
            INSERT INTO public.role_permissions (role_code, permission_code)
            VALUES ('{role}', 'academic.manage'), ('{role}', 'classes.manage'), ('{role}', 'students.manage'),
                   ('{role}', 'subjects.manage'), ('{role}', 'teaching_assignments.manage'), ('{role}', 'homeroom.assign'),
                   ('{role}', 'timetables.draft'), ('{role}', 'timetables.publish'), ('{role}', 'timetables.approve'),
                   ('{reviewerRole}', 'timetables.approve'), ('{role}', 'exams.manage'), ('{role}', 'scheduling.manage'),
                   ('{reviewerRole}', 'scheduling.approve'), ('{role}', 'scheduling.approve'), ('{reviewerRole}', 'workflow.approve'),
                   ('student', 'student_timetable.view') ON CONFLICT DO NOTHING;
            INSERT INTO public.school_memberships (school_id, user_id, role_code, valid_from, valid_to)
            VALUES ('{school}', '{actor}', '{role}', DATE '2026-11-19', DATE '2026-11-19'),
                   ('{otherSchool}', '{actor}', '{role}', DATE '2026-11-19', NULL),
                   ('{school}', '{studentAccount}', 'student', NULL, NULL),
                   ('{otherSchool}', '{otherAccount}', 'student', NULL, NULL),
                   ('{school}', '{reviewer}', '{reviewerRole}', NULL, NULL);
            INSERT INTO public.academic_years (id, school_id, name, start_date, end_date, status)
            VALUES ('{year}', '{school}', '2026–2027', DATE '2026-09-01', DATE '2027-05-31', 'active'),
                   ('{otherYear}', '{otherSchool}', '2026–2027', DATE '2026-09-01', DATE '2027-05-31', 'active');
            INSERT INTO public.semesters (id, academic_year_id, name, ordinal, start_date, end_date, status)
            VALUES ('{semester}', '{year}', 'Semester I', 1, DATE '2026-09-01', DATE '2026-12-31', 'active');
            INSERT INTO public.staff (id, school_id, employee_code, full_name, kind)
            VALUES ('{teacher}', '{school}', 'GV01', 'Teacher One', 'teacher'),
                   ('{secondTeacher}', '{school}', 'GV02', 'Teacher Two', 'teacher'),
                   ('{foreignTeacher}', '{otherSchool}', 'GV03', 'Foreign Teacher', 'teacher');
            INSERT INTO public.rooms (id, school_id, code, capacity) VALUES ('{room}', '{school}', 'P101', 20);
            INSERT INTO public.period_definitions (id, school_id, period_no, starts_at, ends_at)
            VALUES ('{firstPeriod}', '{school}', 1, TIME '07:00', TIME '08:00'),
                   ('{overlapPeriod}', '{school}', 2, TIME '07:30', TIME '08:30');
            INSERT INTO public.grade_levels (id, school_id, grade_number)
            VALUES ('{grade}', '{school}', 6), ('{otherGrade}', '{otherSchool}', 6);
            INSERT INTO public.classes (id, school_id, academic_year_id, grade_level_id, code, name, capacity)
            VALUES ('{origin}', '{school}', '{year}', '{grade}', '6A', '6A', 1),
                   ('{target}', '{school}', '{year}', '{grade}', '6B', '6B', 1),
                   ('{foreignClass}', '{otherSchool}', '{otherYear}', '{otherGrade}', '6A', '6A', 1);
            INSERT INTO public.students (id, school_id, student_code, full_name)
            VALUES ('{firstStudent}', '{school}', 'HS01', 'First Student'),
                   ('{secondStudent}', '{school}', 'HS02', 'Second Student');
            """);

        var key = new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(32));
        var clock = new SchoolClock();
        using var host = factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureTestServices(services =>
            {
                services.AddScoped(_ => new SomsDbContext(new DbContextOptionsBuilder<SomsDbContext>()
                    .UseNpgsql(connection.ConnectionString, options => options.EnableRetryOnFailure()).Options));
                services.AddSingleton<TimeProvider>(clock);
                services.PostConfigure<JwtBearerOptions>("Bearer", options =>
                {
                    options.TokenValidationParameters.IssuerSigningKey = key;
                    options.TokenValidationParameters.ValidIssuer = "fixture";
                    options.TokenValidationParameters.ValidAudience = "fixture";
                });
            });
        });
        using var api = host.CreateClient();
        SignIn(api, actor, key);
        using var reviewApi = host.CreateClient();
        SignIn(reviewApi, reviewer, key);

        var context = Assert.Single((await api.GetFromJsonAsync<AcademicSchool[]>("/api/academic/context"))!);
        Assert.Equal(school, context.Id);
        Assert.Equal(HttpStatusCode.Forbidden, (await api.GetAsync($"/api/academic/classes?schoolId={otherSchool}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await api.GetAsync($"/api/academic/classes/{foreignClass}?schoolId={school}")).StatusCode);
        var empty = await api.GetFromJsonAsync<ClassRoster>($"/api/academic/classes/{origin}/enrollments");
        Assert.Empty(empty!.Items);

        var duplicate = await api.PostAsJsonAsync("/api/academic/classes", new ClassInput("6a", "Duplicate", year, grade, 1, null));
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
        var badGrade = await api.PostAsJsonAsync("/api/academic/classes", new ClassInput("6c", "Wrong grade", year, otherGrade, null, null));
        Assert.Equal(HttpStatusCode.BadRequest, badGrade.StatusCode);
        var created = await api.PostAsJsonAsync("/api/academic/classes", new ClassInput("6c", "New class", year, grade, null, null));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var newClass = (await created.Content.ReadFromJsonAsync<ClassRow>())!;
        var list = (await api.GetFromJsonAsync<ClassPage>($"/api/academic/classes?academicYearId={year}&search=6C"))!;
        Assert.Equal(newClass.Id, Assert.Single(list.Items).Id);
        var stale = await api.PutAsJsonAsync($"/api/academic/classes/{newClass.Id}",
            new ClassInput("6c", "Stale update", year, grade, null, 0));
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
        var classUpdate = await api.PutAsJsonAsync($"/api/academic/classes/{newClass.Id}",
            new ClassInput("6c", "Updated class", year, grade, 30, newClass.Revision));
        Assert.Equal(HttpStatusCode.OK, classUpdate.StatusCode);
        var updatedClass = (await classUpdate.Content.ReadFromJsonAsync<ClassRow>())!;
        Assert.Equal("Updated class", updatedClass.Name);
        Assert.Equal(HttpStatusCode.OK, (await api.PostAsJsonAsync($"/api/academic/classes/{newClass.Id}/archive",
            new RevisionInput(updatedClass.Revision))).StatusCode);

        var studentInput = new StudentInput("HS-UPDATE", "Học sinh mới", null, null, null);
        var studentCreate = await api.PostAsJsonAsync("/api/academic/students", studentInput);
        Assert.Equal(HttpStatusCode.Created, studentCreate.StatusCode);
        var newStudent = (await studentCreate.Content.ReadFromJsonAsync<StudentRow>())!;
        var studentPath = $"/api/academic/students/{newStudent.Id}";
        var studentUpdate = await api.PutAsJsonAsync(studentPath, studentInput with
        {
            FullName = "Học sinh đã sửa",
            Revision = newStudent.Revision
        });
        Assert.Equal(HttpStatusCode.OK, studentUpdate.StatusCode);
        var updatedStudent = (await studentUpdate.Content.ReadFromJsonAsync<StudentRow>())!;
        Assert.Equal("Học sinh đã sửa", updatedStudent.FullName);
        var studentArchive = await api.PostAsJsonAsync($"{studentPath}/archive", new RevisionInput(updatedStudent.Revision));
        Assert.Equal(HttpStatusCode.OK, studentArchive.StatusCode);
        Assert.Equal("withdrawn", (await studentArchive.Content.ReadFromJsonAsync<StudentRow>())!.Status);

        var subjectResponse = await api.PostAsJsonAsync("/api/academic/subjects", new SubjectInput(" mth ", "Math"));
        Assert.Equal(HttpStatusCode.Created, subjectResponse.StatusCode);
        var subject = (await subjectResponse.Content.ReadFromJsonAsync<SubjectRow>())!;
        Assert.Equal("MTH", subject.Code);
        Assert.Equal(HttpStatusCode.Conflict, (await api.PostAsJsonAsync("/api/academic/subjects",
            new SubjectInput("mth", "Duplicate"))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await api.PutAsJsonAsync($"/api/academic/subjects/{subject.Id}",
            new SubjectInput("MTH", "Math", false, subject.Revision))).StatusCode);
        var inactive = (await api.GetFromJsonAsync<SubjectPage>("/api/academic/subjects?isActive=false"))!;
        Assert.Equal(subject.Id, Assert.Single(inactive.Items).Id);

        var curriculumSubject = (await (await api.PostAsJsonAsync("/api/academic/subjects",
            new SubjectInput("SCI", "Science"))).Content.ReadFromJsonAsync<SubjectRow>())!;
        var curriculumPath = $"/api/academic/classes/{origin}/subjects";
        var setup = await api.PutAsJsonAsync(curriculumPath,
            new CurriculumInput(semester, [new ClassSubjectInput(curriculumSubject.Id, 2)]));
        Assert.Equal(HttpStatusCode.OK, setup.StatusCode);
        Assert.Equal(2, Assert.Single((await api.GetFromJsonAsync<ClassSubjectRow[]>($"{curriculumPath}?semesterId={semester}"))!).WeeklyPeriods);
        var teachers = (await api.GetFromJsonAsync<TeacherOption[]>($"/api/academic/teachers?semesterId={semester}"))!;
        Assert.Equal(2, teachers.Length);
        Assert.DoesNotContain(teachers, item => item.Id == foreignTeacher);

        var assignment = new TeachingAssignmentInput(origin, curriculumSubject.Id, teacher, semester, 2, "active", null);
        Assert.Equal(HttpStatusCode.BadRequest, (await api.PostAsJsonAsync("/api/academic/teaching-assignments",
            assignment with { StaffId = foreignTeacher })).StatusCode);
        var assignmentResponse = await api.PostAsJsonAsync("/api/academic/teaching-assignments", assignment);
        var savedAssignment = await ReviewTeachingAssignment(api, reviewApi, assignmentResponse, school);
        Assert.Equal(HttpStatusCode.Conflict, (await api.PostAsJsonAsync("/api/academic/teaching-assignments",
            assignment with { StaffId = secondTeacher })).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await api.PutAsJsonAsync(curriculumPath,
            new CurriculumInput(semester, []))).StatusCode);
        var department = Guid.NewGuid();
        var departmentHead = Guid.NewGuid();
        await Execute(database, $"""
            INSERT INTO auth.users (id) VALUES ('{departmentHead}');
            INSERT INTO public.profiles (id, full_name) VALUES ('{departmentHead}', 'Tổ trưởng thử');
            INSERT INTO public.roles (code, name_vi) VALUES ('head_of_department', 'Tổ trưởng') ON CONFLICT DO NOTHING;
            INSERT INTO public.school_memberships (school_id, user_id, role_code) VALUES ('{school}', '{departmentHead}', 'head_of_department');
            INSERT INTO public.departments (id, school_id, code, name, head_teacher_id) VALUES ('{department}', '{school}', 'TO', 'Tổ thử', '{teacher}');
            UPDATE public.staff SET department_id = '{department}' WHERE id IN ('{teacher}', '{secondTeacher}');
            UPDATE public.staff SET user_id = '{departmentHead}' WHERE id = '{teacher}';
            """);
        using var departmentApi = host.CreateClient();
        SignIn(departmentApi, departmentHead, key);
        var proposalPath = $"/api/department/{department}/assignment-proposals";
        var proposals = $"/api/academic/teaching-assignments/review-queue";
        var rejectable = await departmentApi.PostAsJsonAsync(proposalPath,
            new { assignmentId = savedAssignment.Id, staffId = secondTeacher, weeklyPeriods = 2, reason = "Đề xuất điều chuyển" });
        Assert.Equal(HttpStatusCode.Created, rejectable.StatusCode);
        var rejectedId = (await rejectable.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        Assert.Equal(HttpStatusCode.Forbidden,
            (await reviewApi.PostAsJsonAsync($"{proposals}/{rejectedId}/decision?schoolId={school}", new { decision = "approved" })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await api.PostAsJsonAsync($"{proposals}/{rejectedId}/decision?schoolId={school}",
            new { decision = "rejected", reason = "Giữ nguyên phân công" })).StatusCode);
        var assignmentList = $"/api/academic/teaching-assignments?classId={origin}&semesterId={semester}";
        Assert.Equal(teacher, Assert.Single((await api.GetFromJsonAsync<TeachingAssignmentRow[]>(assignmentList))!).StaffId);
        var submittedDepartmentProposal = await departmentApi.PostAsJsonAsync(proposalPath,
            new { assignmentId = savedAssignment.Id, staffId = teacher, weeklyPeriods = 1, reason = "Điều chỉnh số tiết" });
        Assert.Equal(HttpStatusCode.Created, submittedDepartmentProposal.StatusCode);
        var proposalId = (await submittedDepartmentProposal.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        Assert.Equal(HttpStatusCode.OK,
            (await api.PostAsJsonAsync($"{proposals}/{proposalId}/decision?schoolId={school}", new { decision = "approved" })).StatusCode);
        var updatedAssignment = Assert.Single((await api.GetFromJsonAsync<TeachingAssignmentRow[]>(assignmentList))!);
        Assert.Equal(teacher, updatedAssignment.StaffId);
        Assert.Equal(1, updatedAssignment.WeeklyPeriods);
        Assert.Equal(HttpStatusCode.OK, (await api.PostAsJsonAsync($"/api/academic/teaching-assignments/{updatedAssignment.Id}/archive",
            new RevisionInput(updatedAssignment.Revision))).StatusCode);

        var homeroomPath = $"/api/academic/classes/{origin}/homeroom-assignments";
        var initialHomeroom = (await api.GetFromJsonAsync<HomeroomHistory>(homeroomPath))!;
        Assert.Empty(initialHomeroom.Items);
        var homeroomResponse = await api.PostAsJsonAsync(homeroomPath, new HomeroomInput(teacher, initialHomeroom.ClassRevision));
        Assert.Equal(HttpStatusCode.OK, homeroomResponse.StatusCode);
        var homeroom = (await homeroomResponse.Content.ReadFromJsonAsync<HomeroomHistory>())!;
        var replaceHomeroom = await api.PostAsJsonAsync(homeroomPath, new HomeroomInput(secondTeacher, homeroom.ClassRevision));
        Assert.Equal(HttpStatusCode.OK, replaceHomeroom.StatusCode);
        var homeroomItems = (await replaceHomeroom.Content.ReadFromJsonAsync<HomeroomHistory>())!.Items;
        Assert.Equal(secondTeacher, Assert.Single(homeroomItems, item => item.EndsBefore == null).StaffId);
        Assert.Equal(teacher, Assert.Single(homeroomItems, item => item.EndsBefore != null).StaffId);

        var profiles = await api.GetFromJsonAsync<StudentProfileOption[]>($"/api/academic/students/profile-options?search={Uri.EscapeDataString("HỌC SINH")}");
        Assert.Equal(studentAccount, Assert.Single(profiles!).Id);
        var profile = (await api.GetFromJsonAsync<StudentRow>($"/api/academic/students/{firstStudent}"))!;
        Assert.Equal(HttpStatusCode.BadRequest, (await api.PutAsJsonAsync($"/api/academic/students/{firstStudent}/profile",
            new StudentProfileLink(otherAccount, profile.Revision))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await api.PutAsJsonAsync($"/api/academic/students/{firstStudent}/profile",
            new StudentProfileLink(studentAccount, profile.Revision))).StatusCode);

        var attempts = await Task.WhenAll(
            api.PostAsJsonAsync($"/api/academic/classes/{origin}/enrollments", new EnrollmentInput(firstStudent)),
            api.PostAsJsonAsync($"/api/academic/classes/{origin}/enrollments", new EnrollmentInput(secondStudent)));
        Assert.Single(attempts, result => result.StatusCode == HttpStatusCode.Conflict);
        var enrolled = Assert.Single(attempts, result => result.StatusCode == HttpStatusCode.Created);
        var old = (await enrolled.Content.ReadFromJsonAsync<EnrollmentRow>())!;
        Assert.Equal(new DateOnly(2026, 11, 19), old.EnrolledOn);
        var classRow = (await api.GetFromJsonAsync<ClassRow>($"/api/academic/classes/{origin}"))!;
        Assert.Equal(HttpStatusCode.Conflict, (await api.PostAsJsonAsync($"/api/academic/classes/{origin}/archive",
            new RevisionInput(classRow.Revision))).StatusCode);

        var failingAudit = $"audit_fixture_{school:N}";
        await Execute(database, $"ALTER TABLE public.audit_logs ADD CONSTRAINT {failingAudit} CHECK (school_id <> '{school}') NOT VALID");
        try
        {
            var failure = await Assert.ThrowsAsync<PostgresException>(() =>
                api.PostAsJsonAsync($"/api/academic/enrollments/{old.Id}/transfer", new TransferInput(target)));
            Assert.Equal(PostgresErrorCodes.CheckViolation, failure.SqlState);
        }
        finally
        {
            await Execute(database, $"ALTER TABLE public.audit_logs DROP CONSTRAINT {failingAudit}");
        }
        var rolledBack = (await api.GetFromJsonAsync<ClassRoster>($"/api/academic/classes/{origin}/enrollments"))!;
        Assert.Equal("active", Assert.Single(rolledBack.Items).Status);
        Assert.Empty((await api.GetFromJsonAsync<ClassRoster>($"/api/academic/classes/{target}/enrollments"))!.Items);

        var move = await api.PostAsJsonAsync($"/api/academic/enrollments/{old.Id}/transfer", new TransferInput(target));
        Assert.Equal(HttpStatusCode.Created, move.StatusCode);
        var oldRoster = (await api.GetFromJsonAsync<ClassRoster>($"/api/academic/classes/{origin}/enrollments"))!;
        var history = Assert.Single(oldRoster.Items);
        Assert.Equal(0, oldRoster.ActiveCount);
        Assert.Equal("moved", history.Status);
        Assert.Equal(old.EnrolledOn, history.LeftOn);
        var newRoster = (await api.GetFromJsonAsync<ClassRoster>($"/api/academic/classes/{target}/enrollments"))!;
        Assert.Equal(1, newRoster.ActiveCount);
        Assert.Equal(old.StudentId, Assert.Single(newRoster.Items).StudentId);
        await using var audit = new NpgsqlCommand($"SELECT count(*) FROM public.audit_logs WHERE school_id = '{school}' AND table_name = 'class_enrollments'", database);
        Assert.Equal(1L, await audit.ExecuteScalarAsync());

        var statusPath = $"/api/academic/students/{old.StudentId}/status";
        var currentStudent = (await api.GetFromJsonAsync<StudentRow>($"/api/academic/students/{old.StudentId}"))!;
        var statusInput = new { Status = "transferred", Reason = "Chuyển trường theo hồ sơ", currentStudent.Revision };
        Assert.Equal(HttpStatusCode.Forbidden, (await api.PostAsJsonAsync($"{statusPath}?schoolId={otherSchool}", statusInput)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await api.PostAsJsonAsync(statusPath, statusInput with { Revision = 0 })).StatusCode);
        await Execute(database, $"ALTER TABLE public.audit_logs ADD CONSTRAINT {failingAudit} CHECK (school_id <> '{school}') NOT VALID");
        try
        {
            var failure = await Assert.ThrowsAsync<PostgresException>(() => api.PostAsJsonAsync(statusPath, statusInput));
            Assert.Equal(PostgresErrorCodes.CheckViolation, failure.SqlState);
        }
        finally
        {
            await Execute(database, $"ALTER TABLE public.audit_logs DROP CONSTRAINT {failingAudit}");
        }
        Assert.Equal("enrolled", (await api.GetFromJsonAsync<StudentRow>($"/api/academic/students/{old.StudentId}"))!.Status);
        Assert.Equal(1, (await api.GetFromJsonAsync<ClassRoster>($"/api/academic/classes/{target}/enrollments"))!.ActiveCount);
        var statusResponse = await api.PostAsJsonAsync(statusPath, statusInput);
        Assert.Equal(HttpStatusCode.OK, statusResponse.StatusCode);
        Assert.Equal("transferred", (await statusResponse.Content.ReadFromJsonAsync<StudentRow>())!.Status);
        var statusHistory = await api.GetFromJsonAsync<JsonElement>(statusPath);
        var statusChange = Assert.Single(statusHistory.GetProperty("history").EnumerateArray());
        Assert.Equal("enrolled", statusChange.GetProperty("previousStatus").GetString());
        Assert.Equal("2026-11-19", statusChange.GetProperty("effectiveOn").GetString());
        Assert.Equal(statusInput.Reason, statusChange.GetProperty("reason").GetString());
        Assert.Equal("Academic staff", statusChange.GetProperty("actorName").GetString());
        var formerRoster = (await api.GetFromJsonAsync<ClassRoster>($"/api/academic/classes/{target}/enrollments"))!;
        Assert.Equal(0, formerRoster.ActiveCount);
        var formerEnrollment = Assert.Single(formerRoster.Items);
        Assert.Equal("completed", formerEnrollment.Status);
        Assert.Equal(old.EnrolledOn, formerEnrollment.LeftOn);

        var withoutClass = old.StudentId == firstStudent ? secondStudent : firstStudent;
        var noClassStudent = (await api.GetFromJsonAsync<StudentRow>($"/api/academic/students/{withoutClass}"))!;
        var graduate = await api.PostAsJsonAsync($"/api/academic/students/{withoutClass}/status",
            new { Status = "graduated", Reason = "Hoàn thành chương trình", noClassStudent.Revision });
        Assert.Equal(HttpStatusCode.OK, graduate.StatusCode);
        Assert.Equal("graduated", (await graduate.Content.ReadFromJsonAsync<StudentRow>())!.Status);

        var raceInput = studentInput with { StudentCode = "HS-STATUS-RACE" };
        var raceStudent = (await (await api.PostAsJsonAsync("/api/academic/students", raceInput))
            .Content.ReadFromJsonAsync<StudentRow>())!;
        var raceEnrollment = (await (await api.PostAsJsonAsync($"/api/academic/classes/{origin}/enrollments",
            new EnrollmentInput(raceStudent.Id))).Content.ReadFromJsonAsync<EnrollmentRow>())!;
        var raceStatusPath = $"/api/academic/students/{raceStudent.Id}/status";
        var withdraw = new { Status = "withdrawn", Reason = "Hồ sơ thôi học", raceStudent.Revision };
        var race = await Task.WhenAll(api.PostAsJsonAsync(raceStatusPath, withdraw),
            api.PostAsJsonAsync($"/api/academic/enrollments/{raceEnrollment.Id}/transfer", new TransferInput(target)));
        Assert.Contains(race[0].StatusCode, new[] { HttpStatusCode.OK, HttpStatusCode.Conflict });
        Assert.Contains(race[1].StatusCode, new[] { HttpStatusCode.Created, HttpStatusCode.Conflict });
        if (race[0].StatusCode == HttpStatusCode.Conflict)
            Assert.Equal(HttpStatusCode.OK, (await api.PostAsJsonAsync(raceStatusPath, withdraw)).StatusCode);
        Assert.Equal("withdrawn", (await api.GetFromJsonAsync<StudentRow>($"/api/academic/students/{raceStudent.Id}"))!.Status);
        Assert.Equal(0, (await api.GetFromJsonAsync<ClassRoster>($"/api/academic/classes/{origin}/enrollments"))!.ActiveCount);
        Assert.Equal(0, (await api.GetFromJsonAsync<ClassRoster>($"/api/academic/classes/{target}/enrollments"))!.ActiveCount);

        var scheduledResponse = await api.PostAsJsonAsync("/api/academic/teaching-assignments",
            assignment with { StaffId = secondTeacher, WeeklyPeriods = 1 });
        var scheduled = await ReviewTeachingAssignment(api, reviewApi, scheduledResponse, school);
        var versionResponse = await api.PostAsJsonAsync("/api/academic/timetables", new TimetableInput(semester));
        Assert.Equal(HttpStatusCode.Created, versionResponse.StatusCode);
        var timetable = (await versionResponse.Content.ReadFromJsonAsync<TimetableDetail>())!;
        var path = $"/api/academic/timetables/{timetable.Version.Id}";
        var emptyCheck = (await (await api.PostAsync($"{path}/validate", null)).Content.ReadFromJsonAsync<TimetableCheck>())!;
        var missing = Assert.Single(emptyCheck.PeriodMismatches!);
        Assert.Equal((origin, scheduled.Id, 1, 0), (missing.ClassId, missing.TeachingAssignmentId, missing.Expected, missing.Actual));
        Assert.Contains(missing.Message, emptyCheck.Errors!);

        var suggestions = (await api.GetFromJsonAsync<TimetableSuggestion[]>($"{path}/suggestions?assignmentId={scheduled.Id}&weekday=4"))!;
        Assert.All(suggestions, item => Assert.Equal(scheduled.Id, item.TeachingAssignmentId));
        Assert.Contains(suggestions, item => item.RoomId == room && item.PeriodId == firstPeriod);
        var input = new TimetableSlotInput(scheduled.Id, room, firstPeriod, 4, timetable.Version.Revision);
        var writes = await Task.WhenAll(api.PostAsJsonAsync($"{path}/entries", input), api.PostAsJsonAsync($"{path}/entries", input));
        Assert.Single(writes, result => result.StatusCode == HttpStatusCode.Conflict);
        var added = (await Assert.Single(writes, result => result.StatusCode == HttpStatusCode.OK)
            .Content.ReadFromJsonAsync<TimetableDetail>())!;
        Assert.Single(added.Items);
        var overlap = input with { PeriodId = overlapPeriod, Revision = added.Version.Revision };
        var checkedSlot = (await (await api.PostAsJsonAsync($"{path}/check-conflicts", overlap))
            .Content.ReadFromJsonAsync<TimetableCheck>())!;
        Assert.Equal(new[] { "class", "teacher", "room" }, checkedSlot.Conflicts.Select(item => item.Resource));
        Assert.Equal(HttpStatusCode.Conflict, (await api.PostAsJsonAsync($"{path}/entries", overlap)).StatusCode);
        var extraResponse = await api.PostAsJsonAsync($"{path}/entries", input with { Weekday = 5, Revision = added.Version.Revision });
        Assert.Equal(HttpStatusCode.OK, extraResponse.StatusCode);
        var withExtra = (await extraResponse.Content.ReadFromJsonAsync<TimetableDetail>())!;
        var excess = Assert.Single((await (await api.PostAsync($"{path}/validate", null))
            .Content.ReadFromJsonAsync<TimetableCheck>())!.PeriodMismatches!);
        Assert.Equal((origin, scheduled.Id, 1, 2), (excess.ClassId, excess.TeachingAssignmentId, excess.Expected, excess.Actual));
        var extraId = Assert.Single(withExtra.Items, item => item.Weekday == 5).Id;
        var removed = await api.DeleteAsync($"{path}/entries/{extraId}?revision={withExtra.Version.Revision}");
        Assert.Equal(HttpStatusCode.OK, removed.StatusCode);
        added = (await removed.Content.ReadFromJsonAsync<TimetableDetail>())!;
        Assert.Equal(HttpStatusCode.Conflict,
            (await api.PostAsJsonAsync($"{path}/publish", new TimetablePublishInput(added.Version.Revision))).StatusCode);

        var today = new DateOnly(2026, 11, 19);
        var scheduleQuery = $"/api/academic/schedule?from={today:yyyy-MM-dd}&to={today:yyyy-MM-dd}";
        Assert.Empty((await api.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!);

        var submittedResponse = await api.PostAsJsonAsync($"{path}/submit", new RevisionInput(added.Version.Revision));
        Assert.Equal(HttpStatusCode.OK, submittedResponse.StatusCode);
        var submitted = (await submittedResponse.Content.ReadFromJsonAsync<TimetableDetail>())!;
        Assert.Equal("pending_approval", submitted.Version.Status);
        const string timetableQueue = "/api/academic/timetables/review-queue";
        Assert.Empty((await api.GetFromJsonAsync<JsonElement[]>(timetableQueue))!);
        var queued = Assert.Single((await reviewApi.GetFromJsonAsync<JsonElement[]>(timetableQueue))!);
        Assert.Equal(submitted.Version.Id, queued.GetProperty("versionId").GetGuid());
        Assert.Equal(school, queued.GetProperty("schoolId").GetGuid());
        Assert.Equal(HttpStatusCode.Forbidden,
            (await api.PostAsJsonAsync($"{path}/approve", new RevisionInput(submitted.Version.Revision))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await reviewApi.PostAsJsonAsync($"{path}/reject", new TimetableRejectInput(submitted.Version.Revision, " "))).StatusCode);
        var rejection = new TimetableRejectInput(submitted.Version.Revision, "Kiểm tra lại phương án.");
        Assert.Equal(HttpStatusCode.Forbidden, (await api.PostAsJsonAsync($"{path}/reject", rejection)).StatusCode);
        var rejectedResponse = await reviewApi.PostAsJsonAsync($"{path}/reject", rejection);
        Assert.Equal(HttpStatusCode.OK, rejectedResponse.StatusCode);
        var rejected = (await api.GetFromJsonAsync<TimetableDetail>(path))!;
        Assert.Equal("draft", rejected.Version.Status);
        Assert.Equal(rejection.Reason, rejected.RejectionReason);
        Assert.Equal(HttpStatusCode.Conflict, (await reviewApi.PostAsJsonAsync($"{path}/reject", rejection)).StatusCode);
        var resubmittedResponse = await api.PostAsJsonAsync($"{path}/submit", new RevisionInput(rejected.Version.Revision));
        Assert.Equal(HttpStatusCode.OK, resubmittedResponse.StatusCode);
        var resubmitted = (await resubmittedResponse.Content.ReadFromJsonAsync<TimetableDetail>())!;
        var approvedResponse = await reviewApi.PostAsJsonAsync($"{path}/approve", new RevisionInput(resubmitted.Version.Revision));
        Assert.Equal(HttpStatusCode.OK, approvedResponse.StatusCode);
        var approved = (await approvedResponse.Content.ReadFromJsonAsync<TimetableDetail>())!;
        Assert.Equal(approved.Version.ContentRevision, approved.Version.ApprovedRevision);
        Assert.Empty((await reviewApi.GetFromJsonAsync<JsonElement[]>(timetableQueue))!);
        var publishedResponse = await api.PostAsJsonAsync($"{path}/publish", new TimetablePublishInput(approved.Version.Revision));
        Assert.Equal(HttpStatusCode.OK, publishedResponse.StatusCode);
        var published = (await publishedResponse.Content.ReadFromJsonAsync<TimetableDetail>())!;
        Assert.Equal("published", published.Version.Status);
        Assert.Equal(HttpStatusCode.Conflict, (await api.PostAsJsonAsync($"{path}/entries",
            input with { Revision = published.Version.Revision })).StatusCode);
        var clonedResponse = await api.PostAsync($"{path}/clone", null);
        Assert.Equal(HttpStatusCode.Created, clonedResponse.StatusCode);
        var cloned = (await clonedResponse.Content.ReadFromJsonAsync<TimetableDetail>())!;
        Assert.NotEqual(Assert.Single(published.Items).Id, Assert.Single(cloned.Items).Id);
        Assert.Equal("draft", cloned.Version.Status);
        var lesson = Assert.Single((await api.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!);
        Assert.Equal(Assert.Single(published.Items).Id, lesson.Id);
        Assert.Equal(secondTeacher, lesson.StaffId);
        var teacherAccount = Guid.NewGuid();
        await Execute(database, $"""
            INSERT INTO auth.users (id) VALUES ('{teacherAccount}');
            INSERT INTO public.profiles (id, full_name) VALUES ('{teacherAccount}', 'Giáo viên báo cáo');
            INSERT INTO public.roles (code, name_vi) VALUES ('teacher', 'Giáo viên') ON CONFLICT DO NOTHING;
            INSERT INTO public.school_memberships (school_id, user_id, role_code) VALUES ('{school}', '{teacherAccount}', 'teacher');
            UPDATE public.staff SET user_id = '{teacherAccount}' WHERE id = '{secondTeacher}';
            """);
        using var teacherApi = host.CreateClient();
        SignIn(teacherApi, teacherAccount, key);
        var teacherSchoolPath = $"/api/teacher/schools/{school}";
        var sourceResponse = await teacherApi.PostAsJsonAsync($"{teacherSchoolPath}/schedule-changes",
            new { slotId = lesson.Id, proposedDate = today.AddDays(1), reason = "Đổi tiết thử" });
        Assert.Equal(HttpStatusCode.Created, sourceResponse.StatusCode);
        var swapId = (await sourceResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        Assert.Equal(HttpStatusCode.BadRequest, (await teacherApi.PostAsJsonAsync($"{teacherSchoolPath}/schedule-changes",
            new { slotId = lesson.Id, proposedDate = today.AddDays(-1), reason = "Ngày đã qua" })).StatusCode);
        var sources = $"/api/academic/schedule-requests?onDate={today.AddDays(1):yyyy-MM-dd}";
        Assert.Equal(swapId, Assert.Single((await api.GetFromJsonAsync<JsonElement[]>(sources))!).GetProperty("id").GetGuid());

        var leaveResponse = await teacherApi.PostAsJsonAsync($"{teacherSchoolPath}/requests/leave",
            new { subject = "Nghỉ nhiều ngày", reason = "Đơn nghỉ thử", startsOn = today.AddDays(-1), endsOn = today.AddDays(1) });
        Assert.Equal(HttpStatusCode.Created, leaveResponse.StatusCode);
        var leaveId = (await leaveResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        var affectedPath = $"/api/academic/substitutions/affected-lessons?onDate={today:yyyy-MM-dd}";
        Assert.Empty((await api.GetFromJsonAsync<JsonElement[]>(affectedPath))!);
        Assert.Equal(leaveId, Assert.Single((await reviewApi.GetFromJsonAsync<JsonElement[]>("/api/academic/teacher-leave/review-queue"))!)
            .GetProperty("id").GetGuid());
        var leaveDecision = $"/api/academic/teacher-leave/{leaveId}/decision?schoolId={school}";
        Assert.Equal(HttpStatusCode.Forbidden,
            (await teacherApi.PostAsJsonAsync(leaveDecision, new { decision = "approved" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await reviewApi.PostAsJsonAsync(leaveDecision, new { decision = "rejected" })).StatusCode);
        Assert.Equal(HttpStatusCode.OK,
            (await reviewApi.PostAsJsonAsync(leaveDecision, new { decision = "approved" })).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict,
            (await reviewApi.PostAsJsonAsync(leaveDecision, new { decision = "approved" })).StatusCode);
        var affected = Assert.Single((await api.GetFromJsonAsync<JsonElement[]>(affectedPath))!);
        Assert.Equal(lesson.Id, affected.GetProperty("lesson").GetProperty("id").GetGuid());
        Assert.Equal(leaveId, affected.GetProperty("source").GetProperty("id").GetGuid());
        Assert.Equal(HttpStatusCode.Forbidden, (await api.GetAsync($"{affectedPath}&schoolId={otherSchool}")).StatusCode);

        using var externalStudent = host.CreateClient();
        SignIn(externalStudent, otherAccount, key, "student");
        Assert.Equal(HttpStatusCode.Forbidden, (await externalStudent.GetAsync($"{scheduleQuery}&schoolId={school}")).StatusCode);
        Assert.Empty((await externalStudent.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!);

        var account = Guid.NewGuid();
        var portalStudent = Guid.NewGuid();
        await Execute(database, $"""
            INSERT INTO auth.users (id) VALUES ('{account}');
            INSERT INTO public.profiles (id, full_name) VALUES ('{account}', 'Portal Pupil');
            INSERT INTO public.school_memberships (school_id, user_id, role_code) VALUES ('{school}', '{account}', 'student');
            INSERT INTO public.students (id, school_id, user_id, student_code, full_name)
            VALUES ('{portalStudent}', '{school}', '{account}', 'PORTAL', 'Portal Pupil');
            INSERT INTO public.class_enrollments (id, class_id, student_id, enrolled_on)
            VALUES (gen_random_uuid(), '{origin}', '{portalStudent}', DATE '2026-11-19');
            """);
        using var studentApi = host.CreateClient();
        SignIn(studentApi, account, key, "student");
        Assert.Equal(lesson.Id, Assert.Single((await studentApi.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!).Id);
        Assert.Single((await studentApi.GetFromJsonAsync<TimetableItemDto[]>("/api/student/timetable"))!);

        var parentAccount = Guid.NewGuid();
        var unverifiedParent = Guid.NewGuid();
        await Execute(database, $"""
            INSERT INTO auth.users (id) VALUES ('{parentAccount}'), ('{unverifiedParent}');
            INSERT INTO public.profiles (id, full_name)
            VALUES ('{parentAccount}', 'Phụ huynh đã xác minh'), ('{unverifiedParent}', 'Phụ huynh chưa xác minh');
            INSERT INTO public.roles (code, name_vi) VALUES ('parent', 'Phụ huynh') ON CONFLICT DO NOTHING;
            INSERT INTO public.permissions (code, description)
            VALUES ('parent_academics.view', 'View child academics'), ('teaching_schedule.view', 'View teaching schedule')
            ON CONFLICT DO NOTHING;
            INSERT INTO public.role_permissions (role_code, permission_code)
            VALUES ('parent', 'parent_academics.view'), ('teacher', 'teaching_schedule.view') ON CONFLICT DO NOTHING;
            INSERT INTO public.school_memberships (school_id, user_id, role_code)
            VALUES ('{school}', '{parentAccount}', 'parent'), ('{school}', '{unverifiedParent}', 'parent');
            INSERT INTO public.guardians (id, school_id, user_id)
            VALUES ('{parentAccount}', '{school}', '{parentAccount}'), ('{unverifiedParent}', '{school}', '{unverifiedParent}');
            INSERT INTO public.student_guardians (student_id, guardian_id, relationship, can_view_academics, verified_at)
            VALUES ('{portalStudent}', '{parentAccount}', 'guardian', true, now()),
                   ('{portalStudent}', '{unverifiedParent}', 'guardian', true, NULL);
            """);

        using var parentApi = host.CreateClient();
        SignIn(parentApi, parentAccount, key, "parent");
        var linkedTimetable = $"/api/parent/children/{portalStudent}/timetable";
        Assert.Single((await parentApi.GetFromJsonAsync<JsonElement[]>(linkedTimetable))!);
        Assert.Equal(HttpStatusCode.Forbidden, (await parentApi.GetAsync($"/api/parent/children/{firstStudent}/timetable")).StatusCode);

        var candidates = (await api.GetFromJsonAsync<TeacherOption[]>(
            $"/api/academic/sessions/{lesson.Id}/substitute-candidates?onDate={today:yyyy-MM-dd}"))!;
        Assert.Equal(teacher, Assert.Single(candidates).Id);
        var proposed = await api.PostAsJsonAsync("/api/academic/adjustments",
            new { SlotId = lesson.Id, OnDate = today, SubstituteStaffId = teacher, LeaveRequestId = leaveId });
        Assert.Equal(HttpStatusCode.OK, proposed.StatusCode);
        using var draft = (await proposed.Content.ReadFromJsonAsync<JsonDocument>())!;
        var adjustment = draft.RootElement.GetProperty("id").GetGuid();
        Assert.Equal("draft", draft.RootElement.GetProperty("status").GetString());
        Assert.Equal(secondTeacher, Assert.Single((await studentApi.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!).StaffId);
        var toReject = await api.PostAsJsonAsync("/api/academic/substitutions", new SubstitutionInput(lesson.Id, today, teacher));
        Assert.Equal(HttpStatusCode.OK, toReject.StatusCode);
        using var rejectionDraft = (await toReject.Content.ReadFromJsonAsync<JsonDocument>())!;
        var rejectionPath = $"/api/academic/adjustments/{rejectionDraft.RootElement.GetProperty("id").GetGuid()}";
        Assert.Equal(HttpStatusCode.OK, (await api.PostAsync($"{rejectionPath}/submit", null)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await reviewApi.PostAsJsonAsync($"{rejectionPath}/reject", new { Reason = "" })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await reviewApi.PostAsJsonAsync($"{rejectionPath}/reject", new { Reason = "Không cần đổi lịch" })).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await reviewApi.PostAsync($"{rejectionPath}/approve", null)).StatusCode);
        Assert.Equal(secondTeacher, Assert.Single((await studentApi.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!).StaffId);
        var adjustmentPath = $"/api/academic/adjustments/{adjustment}";
        Assert.Equal(HttpStatusCode.OK, (await api.PostAsync($"{adjustmentPath}/submit", null)).StatusCode);
        Assert.Empty((await api.GetFromJsonAsync<JsonElement[]>(affectedPath))!);
        Assert.Equal(secondTeacher, Assert.Single((await studentApi.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!).StaffId);
        Assert.Equal(HttpStatusCode.Forbidden, (await api.PostAsync($"{adjustmentPath}/approve", null)).StatusCode);
        await Execute(database, $"UPDATE public.workflow_requests SET status = 'cancelled' WHERE id = '{leaveId}'");
        Assert.Equal(HttpStatusCode.Conflict, (await reviewApi.PostAsync($"{adjustmentPath}/approve", null)).StatusCode);
        Assert.Empty(await AdjustmentInboxRecipients(database, adjustment));
        await Execute(database, $"UPDATE public.workflow_requests SET status = 'approved' WHERE id = '{leaveId}'");
        await Execute(database, $"""
            INSERT INTO public.attendance_sessions (id, teaching_assignment_id, slot_id, session_date, status)
            VALUES (gen_random_uuid(), '{scheduled.Id}', '{lesson.Id}', DATE '2026-11-19', 'finalized');
            """);
        Assert.Equal(HttpStatusCode.Conflict, (await reviewApi.PostAsync($"{adjustmentPath}/approve", null)).StatusCode);
        Assert.Empty((await studentApi.GetFromJsonAsync<JsonElement[]>("/api/academic/schedule/notices"))!);
        Assert.Empty(await AdjustmentInboxRecipients(database, adjustment));
        await Execute(database, $"DELETE FROM public.attendance_sessions WHERE slot_id = '{lesson.Id}'");
        Assert.Equal(HttpStatusCode.OK, (await reviewApi.PostAsync($"{adjustmentPath}/approve", null)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await reviewApi.PostAsync($"{adjustmentPath}/approve", null)).StatusCode);
        var substitution = Assert.Single((await api.GetFromJsonAsync<SubstitutionRow[]>(
            $"/api/academic/substitutions?onDate={today:yyyy-MM-dd}"))!);
        Assert.Equal(teacher, Assert.Single((await studentApi.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!).StaffId);
        Assert.Empty((await api.GetFromJsonAsync<JsonElement[]>(affectedPath))!);
        Assert.Single((await studentApi.GetFromJsonAsync<JsonElement[]>("/api/academic/schedule/notices"))!);
        Assert.Empty((await externalStudent.GetFromJsonAsync<JsonElement[]>("/api/academic/schedule/notices"))!);
        Assert.Equal(new[] { account, parentAccount, teacherAccount }.Order(),
            (await AdjustmentInboxRecipients(database, adjustment)).Order());
        var cancelPath = $"/api/academic/substitutions/{substitution.Id}/cancel";
        var cancellation = new CancelSubstitutionInput(substitution.Revision, "Giáo viên gốc đã trở lại");
        Assert.Equal(HttpStatusCode.Forbidden, (await teacherApi.PostAsJsonAsync(cancelPath, cancellation)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await api.PostAsJsonAsync($"{cancelPath}?schoolId={otherSchool}", cancellation)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await api.PostAsJsonAsync(cancelPath, cancellation)).StatusCode);
        await Execute(database, $"UPDATE public.workflow_requests SET status = 'cancelled' WHERE id = '{leaveId}'");
        Assert.Equal(HttpStatusCode.Conflict,
            (await api.PostAsJsonAsync(cancelPath, cancellation with { Revision = substitution.Revision + 1 })).StatusCode);
        var cancellations = await Task.WhenAll(api.PostAsJsonAsync(cancelPath, cancellation), api.PostAsJsonAsync(cancelPath, cancellation));
        Assert.Equal(new[] { HttpStatusCode.OK, HttpStatusCode.Conflict }, cancellations.Select(item => item.StatusCode).Order());
        Assert.Equal(HttpStatusCode.Conflict, (await api.PostAsJsonAsync(cancelPath, cancellation)).StatusCode);
        Assert.Equal(secondTeacher, Assert.Single((await studentApi.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!).StaffId);
        foreach (var portal in new[] { studentApi, parentApi, teacherApi })
            Assert.Equal("substitution_revoked", Assert.Single((await portal.GetFromJsonAsync<JsonElement[]>(
                "/api/academic/schedule/notices"))!).GetProperty("kind").GetString());
        Assert.Empty((await externalStudent.GetFromJsonAsync<JsonElement[]>("/api/academic/schedule/notices"))!);
        Assert.Equal(new[] { account, parentAccount, teacherAccount }.Order(),
            (await AdjustmentInboxRecipients(database, adjustment, "academic_substitution_revoked")).Order());
        var adjustmentHistory = (await api.GetFromJsonAsync<JsonElement[]>($"/api/academic/adjustments?onDate={today:yyyy-MM-dd}"))!;
        var revoked = Assert.Single(adjustmentHistory.Where(row => row.GetProperty("id").GetGuid() == adjustment));
        Assert.Equal("cancelled", revoked.GetProperty("status").GetString());
        Assert.Equal(cancellation.Reason, revoked.GetProperty("revocationReason").GetString());
        Assert.NotNull(revoked.GetProperty("details").GetString());
        using var snapshot = JsonDocument.Parse(revoked.GetProperty("revocationDetails").GetString()!);
        Assert.Equal(teacher, snapshot.RootElement.GetProperty("before")[0].GetProperty("staffId").GetGuid());
        Assert.Equal(secondTeacher, snapshot.RootElement.GetProperty("after")[0].GetProperty("staffId").GetGuid());

        var exam = new ExamInput(origin, curriculumSubject.Id, semester, lesson.StartsAt, lesson.EndsAt, room, null);
        Assert.Equal(HttpStatusCode.Conflict, (await api.PostAsJsonAsync("/api/academic/exams", exam)).StatusCode);
        var examResponse = await api.PostAsJsonAsync("/api/academic/exams", exam with
        {
            StartsAt = lesson.EndsAt, EndsAt = lesson.EndsAt.AddHours(1)
        });
        Assert.Equal(HttpStatusCode.Created, examResponse.StatusCode);
        var draftExam = (await examResponse.Content.ReadFromJsonAsync<ExamRow>())!;
        Assert.Single((await studentApi.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!);

        var csv = "student_code,full_name,date_of_birth,admitted_on,status\nCSV-NEW,\"Học sinh, Mẫu\",2013-05-01,2026-09-01,enrolled";
        var invalidCsv = csv + "\nCSV-BAD,,2026-12-31,,enrolled";
        Assert.Equal(HttpStatusCode.Conflict,
            (await api.PostAsJsonAsync("/api/academic/students/import", new { Csv = invalidCsv })).StatusCode);
        Assert.Equal(HttpStatusCode.OK,
            (await api.PostAsJsonAsync("/api/academic/students/import", new { Csv = csv })).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict,
            (await api.PostAsJsonAsync("/api/academic/students/import", new { Csv = csv })).StatusCode);
        using var report = (await api.GetFromJsonAsync<JsonDocument>($"/api/academic/reports/progress?from={today:yyyy-MM-dd}&to={today:yyyy-MM-dd}"))!;
        Assert.Empty(report.RootElement.GetProperty("grades").EnumerateArray());
        Assert.Contains("Mã", await api.GetStringAsync("/api/academic/classes/export"));
        var scheduleExport = await api.GetStringAsync($"/api/academic/reports/schedule?from={today:yyyy-MM-dd}&to={today:yyyy-MM-dd}&classId={origin}&semesterId={semester}&csv=true");
        var differentClass = await api.GetStringAsync($"/api/academic/reports/schedule?from={today:yyyy-MM-dd}&to={today:yyyy-MM-dd}&classId={target}&semesterId={semester}&csv=true");
        Assert.Contains("6A", scheduleExport);
        Assert.DoesNotContain("6A", differentClass);
        var examPublishedResponse = await api.PostAsJsonAsync($"/api/academic/exams/{draftExam.Id}/publish",
            new RevisionInput(draftExam.Revision));
        Assert.Equal(HttpStatusCode.OK, examPublishedResponse.StatusCode);
        var examPublished = (await examPublishedResponse.Content.ReadFromJsonAsync<ExamRow>())!;
        Assert.Contains((await studentApi.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!,
            item => item.Kind == "exam" && item.Id == examPublished.Id);
        Assert.Equal(examPublished.Id, Assert.Single((await studentApi.GetFromJsonAsync<ExamItemDto[]>("/api/student/exams"))!).Id);
        Assert.Equal(HttpStatusCode.OK, (await api.PostAsJsonAsync($"/api/academic/exams/{draftExam.Id}/cancel",
            new RevisionInput(examPublished.Revision))).StatusCode);
        Assert.Single((await studentApi.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!);

        var assignmentPath = $"/api/teacher/assignments/{scheduled.Id}";
        Assert.Equal(HttpStatusCode.OK, (await teacherApi.GetAsync($"{assignmentPath}/gradebook")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await studentApi.GetAsync($"{assignmentPath}/gradebook")).StatusCode);
        var createdAssessment = await teacherApi.PostAsJsonAsync($"{assignmentPath}/assessments",
            new { name = "Kiểm tra tích hợp", kind = "regular", assessedOn = today, maxScore = 10, weight = 1 });
        Assert.Equal(HttpStatusCode.Created, createdAssessment.StatusCode);
        var assessment = (await createdAssessment.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        Assert.Equal(HttpStatusCode.NoContent,
            (await teacherApi.PutAsJsonAsync($"{assignmentPath}/assessments/{assessment}/grades/{portalStudent}",
                new { score = 8 })).StatusCode);
        Assert.Equal(HttpStatusCode.OK,
            (await teacherApi.PutAsJsonAsync($"{assignmentPath}/attendance/{lesson.Id}/{today:yyyy-MM-dd}",
                new { finalize = true, marks = new[] { new { studentId = portalStudent, status = "present" } } })).StatusCode);

        clock.Now = clock.Now.AddHours(10);
        var dashboardScope = $"academicYearId={year}&semesterId={semester}&classId={origin}";
        var dashboard = await api.GetFromJsonAsync<JsonElement>($"/api/academic/dashboard?{dashboardScope}");
        Assert.Equal(1, dashboard.GetProperty("classes").GetInt32());
        Assert.Equal(HttpStatusCode.NotFound, (await api.GetAsync($"/api/academic/dashboard?classId={foreignClass}")).StatusCode);
        var progress = await api.GetFromJsonAsync<JsonElement>(
            $"/api/academic/reports/progress?from={today:yyyy-MM-dd}&to={today:yyyy-MM-dd}&{dashboardScope}");
        Assert.Equal(1, Assert.Single(progress.GetProperty("attendance").EnumerateArray()).GetProperty("completed").GetInt32());
        Assert.Equal(1, Assert.Single(progress.GetProperty("grades").EnumerateArray()).GetProperty("entered").GetInt64());

        var clonePath = $"/api/academic/timetables/{cloned.Version.Id}";
        var nextSubmit = await api.PostAsJsonAsync($"{clonePath}/submit", new RevisionInput(cloned.Version.Revision));
        var nextPending = (await nextSubmit.Content.ReadFromJsonAsync<TimetableDetail>())!;
        var nextApprove = await reviewApi.PostAsJsonAsync($"{clonePath}/approve", new RevisionInput(nextPending.Version.Revision));
        var nextApproved = (await nextApprove.Content.ReadFromJsonAsync<TimetableDetail>())!;
        var nextPublish = await api.PostAsJsonAsync($"{clonePath}/publish", new TimetablePublishInput(nextApproved.Version.Revision));
        Assert.Equal(HttpStatusCode.OK, nextPublish.StatusCode);
        var next = (await nextPublish.Content.ReadFromJsonAsync<TimetableDetail>())!;
        Assert.Equal(today.AddDays(1), next.Version.EffectiveFrom);
        Assert.Equal(lesson.Id, Assert.Single((await studentApi.GetFromJsonAsync<ScheduleOccurrence[]>(scheduleQuery))!).Id);
        var nextWeek = today.AddDays(7);
        var nextQuery = $"/api/academic/schedule?from={nextWeek:yyyy-MM-dd}&to={nextWeek:yyyy-MM-dd}";
        Assert.Equal(Assert.Single(cloned.Items).Id,
            Assert.Single((await studentApi.GetFromJsonAsync<ScheduleOccurrence[]>(nextQuery))!).Id);

        using var overview = await api.GetFromJsonAsync<JsonDocument>($"/api/academic/dashboard?semesterId={semester}");
        Assert.Equal(1, overview!.RootElement.GetProperty("unmetAssignments").GetInt32());

        var laterPeriod = Guid.NewGuid();
        var laterSlot = Guid.NewGuid();
        var busyRoom = Guid.NewGuid();
        var busyAssignment = Guid.NewGuid();
        var busySlot = Guid.NewGuid();
        var alternateTeacher = Guid.NewGuid();
        await Execute(database, $"""
            INSERT INTO public.period_definitions (id, school_id, period_no, starts_at, ends_at)
            VALUES ('{laterPeriod}', '{school}', 3, TIME '09:00', TIME '10:00');
            INSERT INTO public.rooms (id, school_id, code, capacity) VALUES ('{busyRoom}', '{school}', 'P102', 20);
            INSERT INTO public.staff (id, school_id, employee_code, full_name, kind)
            VALUES ('{alternateTeacher}', '{school}', 'GV04', 'Teacher Four', 'teacher');
            INSERT INTO public.teaching_assignments (id, class_id, subject_id, staff_id, semester_id, weekly_periods, status)
            VALUES ('{busyAssignment}', '{target}', '{curriculumSubject.Id}', '{teacher}', '{semester}', 1, 'active');
            INSERT INTO public.timetable_slots (id, version_id, teaching_assignment_id, room_id, period_id, weekday)
            VALUES ('{laterSlot}', '{cloned.Version.Id}', '{scheduled.Id}', '{room}', '{laterPeriod}', 4),
                   ('{busySlot}', '{cloned.Version.Id}', '{busyAssignment}', '{busyRoom}', '{firstPeriod}', 4);
            UPDATE public.workflow_requests SET status = 'approved', starts_on = DATE '2026-11-25',
                ends_on = DATE '2026-11-27' WHERE id = '{leaveId}';
            """);
        var affectedNext = $"/api/academic/substitutions/affected-lessons?onDate={nextWeek:yyyy-MM-dd}";
        Assert.Equal(2, (await api.GetFromJsonAsync<JsonElement[]>(affectedNext))!.Length);
        var firstNextSlot = Assert.Single(cloned.Items).Id;
        var busyCandidates = $"/api/academic/sessions/{firstNextSlot}/substitute-candidates?onDate={nextWeek:yyyy-MM-dd}";
        Assert.Equal(alternateTeacher, Assert.Single((await api.GetFromJsonAsync<TeacherOption[]>(busyCandidates))!).Id);
        Assert.Equal(HttpStatusCode.Conflict, (await api.PostAsJsonAsync("/api/academic/substitutions",
            new SubstitutionInput(firstNextSlot, nextWeek, teacher))).StatusCode);
        var laterCandidates = $"/api/academic/sessions/{laterSlot}/substitute-candidates?onDate={nextWeek:yyyy-MM-dd}";
        var ranked = (await api.GetFromJsonAsync<JsonElement[]>(laterCandidates))!;
        Assert.Equal(teacher, ranked[0].GetProperty("id").GetGuid());
        Assert.True(ranked[0].GetProperty("sameSubject").GetBoolean());

        await Execute(database, $"UPDATE public.school_memberships SET valid_from = NULL WHERE school_id = '{otherSchool}' AND user_id = '{actor}'");
        Assert.Equal(2, (await api.GetFromJsonAsync<AcademicSchool[]>("/api/academic/context"))!.Length);
        Assert.Equal(HttpStatusCode.BadRequest, (await api.GetAsync("/api/academic/classes")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await api.GetAsync($"/api/academic/classes?schoolId={otherSchool}")).StatusCode);

        await Execute(database, $"DELETE FROM public.role_permissions WHERE role_code = '{role}' AND permission_code = 'classes.manage'");
        Assert.Equal(HttpStatusCode.Forbidden, (await api.PostAsJsonAsync($"/api/academic/classes/{origin}/enrollments?schoolId={school}",
            new EnrollmentInput(secondStudent))).StatusCode);
    }

    private static void SignIn(HttpClient client, Guid user, SymmetricSecurityKey key, string? role = null)
    {
        var claims = new List<Claim> { new(ClaimTypes.NameIdentifier, user.ToString()) };
        if (role is not null)
            claims.Add(new Claim(ClaimTypes.Role, role));

        var token = new JwtSecurityToken("fixture", "fixture", claims,
            expires: DateTime.UtcNow.AddMinutes(5), signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", new JwtSecurityTokenHandler().WriteToken(token));
    }

    private static async Task<TeachingAssignmentRow> ReviewTeachingAssignment(HttpClient author, HttpClient reviewer,
        HttpResponseMessage submitted, Guid school)
    {
        Assert.Equal(HttpStatusCode.Accepted, submitted.StatusCode);
        var id = (await submitted.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        const string queue = "/api/academic/teaching-assignments/review-queue";
        var reviewPath = $"{queue}/{id}/decision?schoolId={school}";
        Assert.Equal(HttpStatusCode.Forbidden, (await author.PostAsJsonAsync(reviewPath, new { decision = "approved" })).StatusCode);
        Assert.Contains((await reviewer.GetFromJsonAsync<JsonElement[]>(queue))!, item => item.GetProperty("id").GetGuid() == id);
        Assert.Equal(HttpStatusCode.BadRequest, (await reviewer.PostAsJsonAsync(reviewPath, new { decision = "rejected" })).StatusCode);
        var response = await reviewer.PostAsJsonAsync(reviewPath, new { decision = "approved" });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await reviewer.PostAsJsonAsync(reviewPath, new { decision = "approved" })).StatusCode);
        var applied = (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("assignment");
        return applied.Deserialize<TeachingAssignmentRow>(new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
    }

    private static async Task<IReadOnlyList<Guid>> AdjustmentInboxRecipients(NpgsqlConnection connection, Guid adjustment,
        string kind = "academic_schedule_adjustment")
    {
        await using var command = new NpgsqlCommand("""
            SELECT user_id FROM public.notifications
            WHERE kind = @kind AND payload->>'adjustmentId' = @adjustment
            """, connection);
        command.Parameters.AddWithValue("adjustment", adjustment.ToString());
        command.Parameters.AddWithValue("kind", kind);
        await using var reader = await command.ExecuteReaderAsync();
        var recipients = new List<Guid>();
        while (await reader.ReadAsync()) recipients.Add(reader.GetGuid(0));
        return recipients;
    }

    private static async Task Execute(NpgsqlConnection connection, string sql)
    {
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }

    private sealed class SchoolClock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = new(2026, 11, 18, 18, 0, 0, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => Now;
    }
}

public sealed class AcademicPostgresFactAttribute : FactAttribute
{
    public AcademicPostgresFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("SOMS_ACADEMIC_TEST_DB")))
            Skip = "Set SOMS_ACADEMIC_TEST_DB to the isolated PostgreSQL academic_m0_test fixture.";
    }
}
