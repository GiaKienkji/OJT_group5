using Microsoft.EntityFrameworkCore;
using SOMS.Application.Modules.Admin.DTOs;
using SOMS.Application.Modules.Admin.Interfaces;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public class AuditLogService : IAuditLogService
{
    private readonly SomsDbContext _dbContext;

    public AuditLogService(SomsDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<PagedResult<AuditLogItemDto>> GetAuditLogsAsync(Guid schoolId, int page, int pageSize, string? actionFilter = null, CancellationToken cancellationToken = default)
    {
        var query = _dbContext.AuditLogs
            .Where(l => l.SchoolId == schoolId)
            .Include(l => l.User)
            .Include(l => l.School)
            .AsNoTracking();

        if (!string.IsNullOrWhiteSpace(actionFilter))
        {
            query = query.Where(l => l.Action == actionFilter);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var list = await query
            .OrderByDescending(l => l.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<AuditLogItemDto>
        {
            Items = list.Select(l =>
            {
                string? parsedDetails = null;
                string? parsedIp = null;
                if (!string.IsNullOrWhiteSpace(l.Details) && l.Details.TrimStart().StartsWith("{"))
                {
                    try
                    {
                        using var doc = System.Text.Json.JsonDocument.Parse(l.Details);
                        if (doc.RootElement.TryGetProperty("details", out var dProp))
                            parsedDetails = dProp.ToString();
                        if (doc.RootElement.TryGetProperty("ipAddress", out var ipProp))
                            parsedIp = ipProp.ToString();
                    }
                    catch (System.Text.Json.JsonException) { parsedDetails = null; }
                }

                var guidBytes = new byte[16];
                BitConverter.GetBytes(l.Id).CopyTo(guidBytes, 0);

                return new AuditLogItemDto
                {
                    Id = new Guid(guidBytes),
                    Action = l.Action,
                    EntityName = l.EntityName,
                    EntityId = l.EntityId,
                    Details = parsedDetails,
                    IpAddress = parsedIp,
                    UserFullName = l.User?.FullName,
                    SchoolName = l.School?.Name,
                    CreatedAt = l.CreatedAt
                };
            }).ToList(),
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task LogAsync(string action, string? entityName = null, string? entityId = null, string? details = null, Guid? userId = null, Guid? schoolId = null, string? ipAddress = null, string? userAgent = null, CancellationToken cancellationToken = default)
    {
        var jsonPayload = System.Text.Json.JsonSerializer.Serialize(new
        {
            details,
            ipAddress,
            userAgent
        });

        var log = new AuditLog
        {
            Action = action,
            EntityName = string.IsNullOrWhiteSpace(entityName) ? "System" : entityName,
            EntityId = entityId,
            Details = jsonPayload,
            UserId = userId,
            SchoolId = schoolId,
            CreatedAt = DateTimeOffset.UtcNow
        };

        _dbContext.AuditLogs.Add(log);
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<List<UserSessionItemDto>> GetActiveSessionsAsync(Guid? schoolId = null, CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;
        var query = _dbContext.UserSessions
            .Where(s => s.Profile.SchoolMemberships.Any(m => m.SchoolId == schoolId))
            .Include(s => s.Profile)
            .Where(s => s.RevokedAt == null && s.ExpiresAt > now)
            .AsNoTracking();

        var sessions = await query.OrderByDescending(s => s.CreatedAt).ToListAsync(cancellationToken);

        return sessions.Select(s => new UserSessionItemDto
        {
            Id = s.Id,
            UserId = s.UserId,
            UserFullName = s.Profile?.FullName ?? "Unknown",
            IpAddress = s.IpAddress,
            UserAgent = s.UserAgent,
            IsRevoked = s.RevokedAt != null,
            CreatedAt = s.CreatedAt,
            ExpiresAt = s.ExpiresAt
        }).ToList();
    }

    public async Task<bool> RevokeSessionAsync(Guid sessionId, CancellationToken cancellationToken = default)
    {
        var session = await _dbContext.UserSessions.FirstOrDefaultAsync(s => s.Id == sessionId, cancellationToken);
        if (session == null) return false;

        session.RevokedAt = DateTimeOffset.UtcNow;
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<SystemHealthStatusDto> GetSystemHealthAsync(Guid schoolId, CancellationToken cancellationToken = default)
    {
        var members = _dbContext.SchoolMemberships.Where(m => m.SchoolId == schoolId).Select(m => m.UserId).Distinct();
        var totalUsers = await members.CountAsync(cancellationToken);
        var activeSessions = await _dbContext.UserSessions.Where(s => members.Contains(s.UserId)).CountAsync(s => s.RevokedAt == null && s.ExpiresAt > DateTimeOffset.UtcNow, cancellationToken);
        var totalSchools = await _dbContext.Schools.CountAsync(s => s.Id == schoolId, cancellationToken);

        return new SystemHealthStatusDto
        {
            Status = "Healthy",
            ServerTime = DateTime.UtcNow,
            TotalUsersCount = totalUsers,
            ActiveUsersCount = activeSessions,
            TotalSchoolsCount = totalSchools,
            DatabaseConnection = "Connected"
        };
    }
}
