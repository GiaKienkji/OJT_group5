using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SOMS.Application.Modules.Management.DTOs;
using SOMS.Application.Modules.Management.Interfaces;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public class SchoolManagementService : ISchoolManagementService
{
    private readonly SomsDbContext _dbContext;
    private readonly IApprovalEngineService _approvalService;
    private readonly ITaskManagementService _taskService;

    public SchoolManagementService(
        SomsDbContext dbContext,
        IApprovalEngineService approvalService,
        ITaskManagementService taskService)
    {
        _dbContext = dbContext;
        _approvalService = approvalService;
        _taskService = taskService;
    }

    public async Task<ExecutiveDashboardSummaryDto> GetExecutiveSummaryAsync(Guid schoolId, CancellationToken cancellationToken = default)
    {
        int studentCountFromTable = 0, classCountFromTable = 0, teacherCountFromTable = 0, staffCountFromTable = 0;
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open)
        {
            await conn.OpenAsync(cancellationToken);
        }
        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = """
                SELECT
                    (SELECT COUNT(*) FROM public.students WHERE school_id = @sid),
                    (SELECT COUNT(*) FROM public.classes WHERE school_id = @sid),
                    (SELECT COUNT(*) FROM public.staff WHERE school_id = @sid AND kind = 'teacher'),
                    (SELECT COUNT(*) FROM public.staff WHERE school_id = @sid AND kind <> 'teacher')
                """;
            cmd.Parameters.Add(new NpgsqlParameter("@sid", schoolId));
            await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
            if (await reader.ReadAsync(cancellationToken))
            {
                studentCountFromTable = Convert.ToInt32(reader.GetValue(0));
                classCountFromTable = Convert.ToInt32(reader.GetValue(1));
                teacherCountFromTable = Convert.ToInt32(reader.GetValue(2));
                staffCountFromTable = Convert.ToInt32(reader.GetValue(3));
            }
        }

        // 2. Pending approvals
        var pendingApprovals = await _approvalService.GetApprovalRequestsAsync(new ApprovalFilter
        {
            SchoolId = schoolId,
            Status = "pending"
        }, cancellationToken);

        // 3. Tasks count
        var tasks = await _taskService.GetTasksAsync(schoolId, null, null, cancellationToken);
        var activeTasks = tasks.Where(t => t.Status != "done" && t.Status != "completed" && t.Status != "cancelled").ToList();
        var overdueTasks = activeTasks.Where(t => t.DueDate.HasValue && t.DueDate.Value < DateTimeOffset.UtcNow).ToList();

        // 4. Alerts
        var alerts = new List<AlertItemDto>();
        if (pendingApprovals.Any(a => a.Priority == "urgent" || a.Priority == "high"))
        {
            alerts.Add(new AlertItemDto
            {
                Id = "ALT-01",
                Type = "danger",
                Title = "Hồ sơ xét duyệt khẩn",
                Message = $"Có {pendingApprovals.Count(a => a.Priority == "urgent" || a.Priority == "high")} yêu cầu phê duyệt mức độ Ưu tiên cao / Khẩn cấp đang chờ BGH xử lý.",
                Timestamp = DateTimeOffset.UtcNow,
                ActionUrl = "/management/approvals"
            });
        }

        if (overdueTasks.Any())
        {
            alerts.Add(new AlertItemDto
            {
                Id = "ALT-02",
                Type = "warning",
                Title = "Nhiệm vụ trễ hạn",
                Message = $"Có {overdueTasks.Count} nhiệm vụ đã quá thời hạn bàn giao nhưng chưa hoàn tất.",
                Timestamp = DateTimeOffset.UtcNow,
                ActionUrl = "/management/tasks"
            });
        }

        return new ExecutiveDashboardSummaryDto
        {
            Kpis = new SchoolKpisDto
            {
                TotalStudents = studentCountFromTable,
                TotalTeachers = teacherCountFromTable,
                TotalStaff = staffCountFromTable,
                TotalClasses = classCountFromTable,
                PendingApprovalsCount = pendingApprovals.Count,
                ActiveTasksCount = activeTasks.Count,
                OverdueTasksCount = overdueTasks.Count
            },
            UrgentAlerts = alerts,
            PendingApprovals = pendingApprovals.Take(5).ToList(),
            ActiveTasks = activeTasks.Take(5).ToList()
        };
    }
}

