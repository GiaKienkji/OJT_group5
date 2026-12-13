using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Modules.StudentPortal.DTOs;

namespace SOMS.Infrastructure.Services;

public partial class StudentPortalService
{
    private async Task<AttendanceSummaryDto> GetFinalizedAttendanceAsync(
        Guid userId, string? semester, string? month, string? academicYear, CancellationToken ct)
    {
        var (monthNumber, calendarYear) = AttendanceMonth(month);
        int? ordinal = semester?.Trim().ToLowerInvariant() switch
        {
            "học kỳ i" or "học kỳ 1" or "hk1" or "hk i" or "1" => 1,
            "học kỳ ii" or "học kỳ 2" or "hk2" or "hk ii" or "2" => 2,
            _ => null
        };
        var requestedYear = string.IsNullOrWhiteSpace(academicYear)
            ? null : academicYear.Trim().Replace('–', '-').Replace('—', '-').Replace(" ", "");
        var rows = await _dbContext.Database.SqlQuery<FinalizedAttendanceRow>($"""
            SELECT ses.id AS "Id", ses.session_date AS "Date", ar.status AS "Status",
                   ar.note AS "Note", sub.subject_name AS "Subject", pd.period_no::int AS "Period",
                   ay.name AS "AcademicYear", ar.updated_at AS "UpdatedAt"
            FROM public.students st
            JOIN public.attendance_records ar ON ar.student_id = st.id
            JOIN public.attendance_sessions ses ON ses.id = ar.session_id AND ses.status = 'finalized'
            JOIN public.teaching_assignments ta ON ta.id = ses.teaching_assignment_id
            JOIN public.classes c ON c.id = ta.class_id AND c.school_id = st.school_id
            JOIN public.subjects sub ON sub.id = ta.subject_id
            JOIN public.semesters sem ON sem.id = ta.semester_id AND sem.academic_year_id = c.academic_year_id
            JOIN public.academic_years ay ON ay.id = sem.academic_year_id AND ay.school_id = st.school_id
            LEFT JOIN public.timetable_slots slot ON slot.id = ses.slot_id
            LEFT JOIN public.period_definitions pd ON pd.id = slot.period_id
            WHERE st.user_id = {userId}
              AND ({ordinal}::int IS NULL OR sem.ordinal = {ordinal})
              AND ({monthNumber}::int IS NULL OR EXTRACT(MONTH FROM ses.session_date) = {monthNumber})
              AND ({calendarYear}::int IS NULL OR EXTRACT(YEAR FROM ses.session_date) = {calendarYear})
              AND (
                  ({requestedYear}::text IS NULL AND ({calendarYear}::int IS NOT NULL OR ay.status = 'active'))
                  OR replace(translate(ay.name, '–—', '--'), ' ', '') = {requestedYear}
              )
            ORDER BY ses.session_date DESC, pd.period_no NULLS LAST, ses.id
            """).ToListAsync(ct);

        var history = rows.Select(row =>
        {
            var (status, label) = row.Status switch
            {
                "late" => ("late", "Đi muộn"),
                "absent_excused" => ("excused", "Nghỉ có phép"),
                "absent_unexcused" => ("unexcused", "Vắng không phép"),
                _ => ("present", "Có mặt")
            };
            return new AttendanceRecordItemDto
            {
                Id = row.Id, Date = row.Date.ToDateTime(TimeOnly.MinValue),
                SessionName = row.Period.HasValue ? $"Tiết {row.Period}" : "Buổi học",
                SubjectName = row.Subject, Status = status, StatusTextVi = label, Note = row.Note
            };
        }).ToList();
        var present = history.Count(row => row.Status == "present");
        var late = history.Count(row => row.Status == "late");
        var excused = history.Count(row => row.Status == "excused");
        var unexcused = history.Count(row => row.Status == "unexcused");
        double Rate(int count) => history.Count == 0 ? 0 : Math.Round(100.0 * count / history.Count, 1);

        return new AttendanceSummaryDto
        {
            TotalSessions = history.Count, PresentCount = present, LateCount = late,
            ExcusedAbsenceCount = excused, UnexcusedAbsenceCount = unexcused,
            AttendanceRate = Rate(present + late), RateDelta = "",
            Month = month ?? "", AcademicYear = rows.FirstOrDefault()?.AcademicYear ?? academicYear ?? "",
            LastUpdated = rows.Count == 0 ? "" : rows.Max(row => row.UpdatedAt).ToString("dd/MM/yyyy HH:mm"),
            History = history,
            DailyDetails = history.Select(row => new AttendanceDailyDetailDto
            {
                DateFormatted = row.Date.ToString("dd/MM/yyyy"),
                DayOfWeek = row.Date.ToString("dddd", CultureInfo.GetCultureInfo("vi-VN")),
                PeriodRange = row.SessionName, SubjectList = row.SubjectName,
                Status = row.Status, StatusTextVi = row.StatusTextVi, Note = row.Note
            }).ToList(),
            MonthlyTrends = history.GroupBy(row => new DateTime(row.Date.Year, row.Date.Month, 1))
                .OrderBy(group => group.Key).Select(group => new AttendanceMonthlyTrendDto
                {
                    MonthName = group.Key.ToString("M/yyyy"),
                    PresentRate = Math.Round(100.0 * group.Count(row => row.Status == "present") / group.Count(), 1),
                    LateRate = Math.Round(100.0 * group.Count(row => row.Status == "late") / group.Count(), 1),
                    AbsentRate = Math.Round(100.0 * group.Count(row => row.Status is "excused" or "unexcused") / group.Count(), 1)
                }).ToList(),
            WeeklyBreakdowns = history.GroupBy(row => row.Date.AddDays(-((int)row.Date.DayOfWeek + 6) % 7))
                .OrderBy(group => group.Key).Select(group => new AttendanceWeeklyBreakdownDto
                {
                    WeekName = $"Tuần {group.Key:dd/MM/yyyy}", TotalSessions = group.Count(),
                    PresentCount = group.Count(row => row.Status == "present"),
                    LateCount = group.Count(row => row.Status == "late"),
                    AbsentCount = group.Count(row => row.Status is "excused" or "unexcused"),
                    Rate = Math.Round(100.0 * group.Count(row => row.Status is "present" or "late") / group.Count(), 1)
                }).ToList(),
            SemesterSummary = new TermSummaryDto
            {
                TotalSessions = history.Count, PresentCount = present, PresentRate = Rate(present),
                LateCount = late, LateRate = Rate(late), AbsentCount = excused + unexcused,
                AbsentRate = Rate(excused + unexcused)
            }
        };
    }

    private static (int? Month, int? Year) AttendanceMonth(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return (null, null);
        var text = Regex.Replace(value.Trim(), "^Tháng\\s*", "", RegexOptions.IgnoreCase);
        if (DateOnly.TryParseExact(text + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture,
                DateTimeStyles.None, out var iso))
            return (iso.Month, iso.Year);
        var parts = text.Split('/');
        return int.TryParse(parts[0], out var month) && month is >= 1 and <= 12
            ? (month, parts.Length == 2 && int.TryParse(parts[1], out var year) ? year : null)
            : (null, null);
    }

    private sealed record FinalizedAttendanceRow(Guid Id, DateOnly Date, string Status, string? Note,
        string Subject, int? Period, string AcademicYear, DateTimeOffset UpdatedAt);
}
