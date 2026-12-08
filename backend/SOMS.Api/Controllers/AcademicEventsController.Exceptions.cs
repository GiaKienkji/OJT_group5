using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Application.Modules.Academic;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

public sealed partial class AcademicEventsController
{
    public record ScheduleExceptionInput(DateOnly OnDate, Guid? RoomId, TimeOnly? StartsAt, TimeOnly? EndsAt, string Reason);

    [HttpGet("schedule-exceptions/rooms")]
    public async Task<IActionResult> ExceptionRooms(Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, Scheduling, ct);
        if (error != null) return error;
        return Ok(await Db.Database.SqlQuery<TimetableRoomOption>($"""
            SELECT id AS "Id", code AS "Code", name AS "Name", capacity AS "Capacity"
            FROM public.rooms WHERE school_id = {school} ORDER BY code, id
            """).ToListAsync(ct));
    }

    [HttpGet("schedule-exceptions")]
    public async Task<IActionResult> ScheduleExceptions(DateOnly from, DateOnly to, Guid? schoolId, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, Scheduling, ct);
        if (error != null) return error;
        if (from == default || to < from || to.DayNumber - from.DayNumber > 366)
            return Problem(statusCode: 400, title: "Chọn khoảng ngày tối đa một năm.");
        return Ok(await schedule.Exceptions(school, from, to, ct));
    }

    [HttpPost("schedule-exceptions/preview")]
    public Task<IActionResult> PreviewScheduleException(ScheduleExceptionInput input, Guid? schoolId, CancellationToken ct) =>
        SaveScheduleException(input, schoolId, false, ct);

    [HttpPost("schedule-exceptions")]
    public Task<IActionResult> AddScheduleException(ScheduleExceptionInput input, Guid? schoolId, CancellationToken ct) =>
        SaveScheduleException(input, schoolId, true, ct);

    private async Task<IActionResult> SaveScheduleException(ScheduleExceptionInput input, Guid? schoolId, bool commit, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, Scheduling, ct);
        if (error != null) return error;
        var reason = input.Reason?.Trim();
        if (input.OnDate < await SchoolToday(school, ct) || string.IsNullOrEmpty(reason) || reason.Length > 500
            || (input.RoomId.HasValue
                ? !input.StartsAt.HasValue || !input.EndsAt.HasValue || input.StartsAt >= input.EndsAt
                : input.StartsAt.HasValue || input.EndsAt.HasValue))
            return Problem(statusCode: 400, title: "Kiểm tra ngày, giờ khóa phòng và lý do.");

        return await InTransaction(async () =>
        {
            if (commit) await LockSchoolSchedule(school, ct);
            if (input.RoomId is Guid room && !(await Db.Database.SqlQuery<bool>($"""
                SELECT EXISTS (SELECT 1 FROM public.rooms WHERE id = {room} AND school_id = {school}) AS "Value"
                """).SingleAsync(ct)))
                return NotFound();

            var day = input.OnDate;
            var occurrences = await schedule.Between(school, day, day, ct);
            var zone = TimeZoneInfo.FindSystemTimeZoneById(await Timezone(school, ct));
            var affected = occurrences.Where(item => input.RoomId == null || (item.RoomId == input.RoomId
                && TimeOnly.FromDateTime(TimeZoneInfo.ConvertTime(item.StartsAt, zone).DateTime) < input.EndsAt
                && TimeOnly.FromDateTime(TimeZoneInfo.ConvertTime(item.EndsAt, zone).DateTime) > input.StartsAt)).ToList();
            var hasAdjustment = input.RoomId == null && await Db.Database.SqlQuery<bool>($"""
                SELECT EXISTS (SELECT 1 FROM public.academic_schedule_adjustments adjustment
                    JOIN public.workflow_requests request ON request.id = adjustment.id
                    WHERE request.school_id = {school} AND adjustment.on_date = {day} AND adjustment.applied_details IS NOT NULL) AS "Value"
                """).SingleAsync(ct);
            var finalizedAttendance = input.RoomId == null && await Db.Database.SqlQuery<bool>($"""
                SELECT EXISTS (
                    SELECT 1 FROM public.attendance_sessions attendance
                    JOIN public.teaching_assignments assignment ON assignment.id = attendance.teaching_assignment_id
                    JOIN public.classes class_row ON class_row.id = assignment.class_id
                    WHERE class_row.school_id = {school} AND attendance.session_date = {day}
                        AND attendance.status = 'finalized'
                ) AS "Value"
                """).SingleAsync(ct);
            var blocked = hasAdjustment || finalizedAttendance || affected.Any(item => input.RoomId != null
                || item.Kind == "exam" || item.StaffId != item.OriginalStaffId);
            if (!commit) return Ok(new { affected, blocked, hasAdjustment, finalizedAttendance });
            if (blocked) return Conflict(new { message = "Cần xử lý ca công bố, điều chỉnh hoặc điểm danh đã chốt trước.", affected });
            var existing = await schedule.Exceptions(school, day, day, ct);
            if (existing.Any(item => item.RoomId == input.RoomId
                && (input.RoomId == null || item.StartsAt < input.EndsAt && input.StartsAt < item.EndsAt)))
                return Problem(statusCode: 409, title: "Ngoại lệ lịch bị trùng.");

            var id = Guid.NewGuid();
            await Db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO public.academic_schedule_exceptions (id, school_id, room_id, on_date, starts_at, ends_at, reason)
                VALUES ({id}, {school}, {input.RoomId}, {day}, {input.StartsAt}, {input.EndsAt}, {reason})
                """, ct);
            await Audit(school, "academic_schedule_exceptions", id, "INSERT", input, ct);
            return Ok(new { id });
        }, ct);
    }
}
