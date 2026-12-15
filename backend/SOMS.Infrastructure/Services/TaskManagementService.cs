using Microsoft.EntityFrameworkCore;
using SOMS.Application.Modules.Management.DTOs;
using SOMS.Application.Modules.Management.Interfaces;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public class TaskManagementService : ITaskManagementService
{
    private readonly SomsDbContext _dbContext;

    public TaskManagementService(SomsDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<List<SchoolTaskDto>> GetTasksAsync(Guid schoolId, string? status = null, string? category = null, CancellationToken cancellationToken = default)
    {
        var query = _dbContext.SchoolTasks
            .Include(t => t.Creator)
            .Include(t => t.Assignee)
            .Where(t => t.SchoolId == schoolId)
            .AsNoTracking();

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(t => t.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(category)) query = query.Where(t => t.Category == category);
        var list = await query.OrderByDescending(t => t.CreatedAt.HasValue).ThenByDescending(t => t.CreatedAt).ToListAsync(cancellationToken);
        return list.Select(MapToDto).ToList();
    }

    public async Task<SchoolTaskDto?> GetTaskByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var t = await _dbContext.SchoolTasks
            .Include(t => t.Creator)
            .Include(t => t.Assignee)
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == id, cancellationToken);

        return t == null ? null : MapToDto(t);
    }

    public async Task<SchoolTaskDto> CreateTaskAsync(CreateTaskRequest request, Guid creatorId, CancellationToken cancellationToken = default)
    {
        var task = new SchoolTask
        {
            Id = Guid.NewGuid(),
            SchoolId = request.SchoolId,
            Title = request.Title.Trim(),
            Category = request.Category,
            ProgressPercent = 0,
            Description = request.Description,
            Priority = string.IsNullOrWhiteSpace(request.Priority) ? "medium" : request.Priority,
            Status = "todo",
            CreatedBy = creatorId,
            AssignedTo = request.AssigneeIds.FirstOrDefault() == Guid.Empty ? null : request.AssigneeIds.FirstOrDefault(),
            DueDate = request.DueDate?.ToUniversalTime(),
            CreatedAt = DateTimeOffset.UtcNow
        };

        _dbContext.SchoolTasks.Add(task);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return (await GetTaskByIdAsync(task.Id, cancellationToken))!;
    }

    public async Task<bool> UpdateProgressAsync(Guid taskId, Guid assigneeId, UpdateTaskProgressRequest request, CancellationToken cancellationToken = default)
    {
        var task = await _dbContext.SchoolTasks.FirstOrDefaultAsync(t => t.Id == taskId, cancellationToken);
        if (task == null || task.Status is "completed" or "done" or "cancelled") return false;

        var pct = Math.Clamp(request.ProgressPercent, 0, 100);
        task.ProgressPercent = pct;
        task.Status = "todo";
        if (pct >= 100)
        {
            task.Status = "done";
            task.CompletedAt = DateTimeOffset.UtcNow;
        }
        else if (pct > 0)
        {
            task.Status = "in_progress";
        }

        if (!string.IsNullOrWhiteSpace(request.Note))
        {
            _dbContext.TaskAssignments.Add(new TaskAssignment
            {
                Id = Guid.NewGuid(),
                TaskId = task.Id,
                AssigneeId = assigneeId,
                Note = request.Note,
                AssignedAt = DateTimeOffset.UtcNow
            });
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> CompleteTaskAsync(Guid taskId, CancellationToken cancellationToken = default)
    {
        var task = await _dbContext.SchoolTasks.FirstOrDefaultAsync(t => t.Id == taskId, cancellationToken);
        if (task == null || task.Status is "completed" or "done" or "cancelled") return false;

        task.ProgressPercent = 100;
        task.Status = "done";
        task.CompletedAt = DateTimeOffset.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    private static SchoolTaskDto MapToDto(SchoolTask t)
    {
        var catVi = t.Category switch
        {
            "academic" => "Chuyên môn",
            "facility" => "Cơ sở vật chất",
            "administrative" => "Hành chính",
            "event" => "Sự kiện",
            _ => "Tổng hợp"
        };

        var assignments = new List<TaskAssignmentDto>();
        if (t.AssignedTo.HasValue)
        {
            assignments.Add(new TaskAssignmentDto
            {
                Id = t.Id,
                AssigneeId = t.AssignedTo.Value,
                AssigneeName = t.Assignee?.FullName ?? "",
                RoleInTask = "Chủ trì",
                ProgressPercent = t.Status is "completed" or "done" ? 100 : t.ProgressPercent,
                AssignedAt = t.CreatedAt
            });
        }

        return new SchoolTaskDto
        {
            Id = t.Id,
            Title = t.Title,
            Description = t.Description,
            Category = t.Category,
            CategoryNameVi = catVi,
            CreatedBy = t.CreatedBy,
            CreatorName = t.Creator?.FullName ?? "",
            Priority = t.Priority,
            Status = t.Status,
            DueDate = t.DueDate,
            CompletedAt = t.CompletedAt,
            CreatedAt = t.CreatedAt,
            Assignments = assignments
        };
    }
}

