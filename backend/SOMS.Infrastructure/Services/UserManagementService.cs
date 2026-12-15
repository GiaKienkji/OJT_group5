using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SOMS.Application.Common.Security;
using SOMS.Application.Modules.Admin.DTOs;
using SOMS.Application.Modules.Admin.Interfaces;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public class UserManagementService : IUserManagementService
{
    private readonly SomsDbContext _dbContext;
    private readonly ILogger<UserManagementService> _logger;

    public UserManagementService(SomsDbContext dbContext, ILogger<UserManagementService> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task<PagedResult<UserItemDto>> GetUsersAsync(UserQueryFilter filter, CancellationToken cancellationToken = default)
    {
        var query = _dbContext.Profiles
            .Include(p => p.SchoolMemberships.Where(m => m.SchoolId == filter.SchoolId))
                .ThenInclude(m => m.Role)
            .Include(p => p.SchoolMemberships.Where(m => m.SchoolId == filter.SchoolId))
                .ThenInclude(m => m.School)
            .AsNoTracking();

        if (!string.IsNullOrWhiteSpace(filter.SearchTerm))
        {
            var term = filter.SearchTerm.Trim().ToLower();
            var matches = _dbContext.Database.SqlQuery<Guid>($"SELECT id AS \"Value\" FROM auth.users WHERE strpos(lower(email), {term}) > 0");
            query = query.Where(p => p.FullName.ToLower().Contains(term) || matches.Contains(p.Id) || (p.Phone != null && p.Phone.Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(filter.Status))
        {
            query = query.Where(p => p.Status == filter.Status);
        }

        if (!string.IsNullOrWhiteSpace(filter.RoleCode))
        {
            query = query.Where(p => p.SchoolMemberships.Any(m => m.SchoolId == filter.SchoolId && m.RoleCode == filter.RoleCode));
        }

        if (filter.SchoolId.HasValue)
        {
            query = query.Where(p => p.SchoolMemberships.Any(m => m.SchoolId == filter.SchoolId.Value));
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var profiles = await query
            .OrderByDescending(p => p.CreatedAt)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync(cancellationToken);

        // Fetch emails from auth.users for these profiles
        var userIds = profiles.Select(p => p.Id).ToList();
        var emailMap = await GetEmailsForUsersAsync(userIds, cancellationToken);

        var items = profiles.Select(p =>
        {
            var primaryMembership = p.SchoolMemberships.FirstOrDefault();
            var roles = p.SchoolMemberships.Select(m => m.RoleCode).Distinct().ToList();
            var roleNamesVi = p.SchoolMemberships.Select(m => m.Role != null ? m.Role.NameVi : RoleCodes.GetRoleNameVi(m.RoleCode)).Distinct().ToList();

            emailMap.TryGetValue(p.Id, out var email);

            return new UserItemDto
            {
                Id = p.Id,
                FullName = p.FullName,
                Email = email,
                Phone = p.Phone,
                AvatarPath = p.AvatarPath,
                Status = p.Status,
                Roles = roles,
                RoleNamesVi = roleNamesVi,
                SchoolId = primaryMembership?.SchoolId,
                SchoolName = primaryMembership?.School?.Name,
                CreatedAt = p.CreatedAt,
                LastLoginAt = null
            };
        }).ToList();

        return new PagedResult<UserItemDto>
        {
            Items = items,
            TotalCount = totalCount,
            Page = filter.Page,
            PageSize = filter.PageSize
        };
    }

    public async Task<UserItemDto?> GetUserByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var p = await _dbContext.Profiles
            .Include(x => x.SchoolMemberships)
                .ThenInclude(m => m.Role)
            .Include(x => x.SchoolMemberships)
                .ThenInclude(m => m.School)
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

        if (p == null) return null;

        var emailMap = await GetEmailsForUsersAsync(new List<Guid> { id }, cancellationToken);
        emailMap.TryGetValue(id, out var email);

        var primaryMembership = p.SchoolMemberships.FirstOrDefault();
        return new UserItemDto
        {
            Id = p.Id,
            FullName = p.FullName,
            Email = email,
            Phone = p.Phone,
            AvatarPath = p.AvatarPath,
            Status = p.Status,
            Roles = p.SchoolMemberships.Select(m => m.RoleCode).Distinct().ToList(),
            RoleNamesVi = p.SchoolMemberships.Select(m => m.Role != null ? m.Role.NameVi : RoleCodes.GetRoleNameVi(m.RoleCode)).Distinct().ToList(),
            SchoolId = primaryMembership?.SchoolId,
            SchoolName = primaryMembership?.School?.Name,
            CreatedAt = p.CreatedAt,
            LastLoginAt = null
        };
    }

    public async Task<UserItemDto> CreateUserAsync(CreateUserRequest request, Guid? createdByUserId = null, CancellationToken cancellationToken = default)
    {
        var newUserId = Guid.NewGuid();
        var hashedPassword = BCrypt.Net.BCrypt.HashPassword(request.Password);

        // A Supabase trigger may already have created the profile.
        await InsertAuthUserRecordAsync(newUserId, request.Email, hashedPassword, cancellationToken);

        var profile = await _dbContext.Profiles.SingleOrDefaultAsync(p => p.Id == newUserId, cancellationToken);
        if (profile == null)
        {
            profile = new Profile { Id = newUserId, Status = "active", CreatedAt = DateTimeOffset.UtcNow };
            _dbContext.Profiles.Add(profile);
        }
        profile.FullName = request.FullName.Trim();
        profile.Phone = request.Phone;
        profile.UpdatedAt = DateTimeOffset.UtcNow;

        // 3. Assign School and Roles
        var schoolId = request.SchoolId ?? throw new ArgumentException(nameof(request.SchoolId));
        if (schoolId != Guid.Empty && request.RoleCodes.Any())
        {
            foreach (var role in request.RoleCodes.Distinct())
            {
                _dbContext.SchoolMemberships.Add(new SchoolMembership
                {
                    Id = Guid.NewGuid(),
                    UserId = newUserId,
                    SchoolId = schoolId,
                    RoleCode = role,
                    Status = "active",
                    GrantedBy = createdByUserId,
                    CreatedAt = DateTimeOffset.UtcNow
                });
            }
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        return (await GetUserByIdAsync(newUserId, cancellationToken))!;
    }

    public async Task<UserItemDto?> UpdateUserAsync(Guid id, UpdateUserRequest request, CancellationToken cancellationToken = default)
    {
        var profile = await _dbContext.Profiles
            .Include(p => p.SchoolMemberships)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        if (profile == null) return null;

        profile.FullName = request.FullName;
        profile.Phone = request.Phone;

        profile.UpdatedAt = DateTimeOffset.UtcNow;

        if (request.RoleCodes.Any())
        {
            var defaultSchoolId = profile.SchoolMemberships.First().SchoolId;

            // Remove roles not in the new list
            var toRemove = profile.SchoolMemberships.Where(m => !request.RoleCodes.Contains(m.RoleCode)).ToList();
            _dbContext.SchoolMemberships.RemoveRange(toRemove);

            // Add missing roles
            var existingRoles = profile.SchoolMemberships.Select(m => m.RoleCode).ToHashSet();
            foreach (var r in request.RoleCodes.Distinct())
            {
                if (!existingRoles.Contains(r))
                {
                    _dbContext.SchoolMemberships.Add(new SchoolMembership
                    {
                        Id = Guid.NewGuid(),
                        UserId = id,
                        SchoolId = defaultSchoolId,
                        RoleCode = r,
                        Status = "active",
                        CreatedAt = DateTimeOffset.UtcNow
                    });
                }
            }
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
        return await GetUserByIdAsync(id, cancellationToken);
    }

    public async Task<bool> SetUserStatusAsync(Guid id, string status, CancellationToken cancellationToken = default)
    {
        var profile = await _dbContext.Profiles.FirstOrDefaultAsync(p => p.Id == id, cancellationToken);
        if (profile == null) return false;

        if (status == "suspended")
            await _dbContext.UserSessions.Where(s => s.UserId == id && s.RevokedAt == null)
                .ExecuteUpdateAsync(set => set.SetProperty(s => s.RevokedAt, DateTimeOffset.UtcNow), cancellationToken);
        profile.Status = status;
        profile.UpdatedAt = DateTimeOffset.UtcNow;
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> ResetPasswordAsync(Guid id, string newPassword, CancellationToken cancellationToken = default)
    {
        var hashedPassword = BCrypt.Net.BCrypt.HashPassword(newPassword);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open)
        {
            await conn.OpenAsync(cancellationToken);
        }

        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = "UPDATE auth.users SET encrypted_password = @pwd, updated_at = NOW() WHERE id = @id;";
            
            var pPwd = cmd.CreateParameter();
            pPwd.ParameterName = "pwd";
            pPwd.Value = hashedPassword;
            cmd.Parameters.Add(pPwd);

            var pId = cmd.CreateParameter();
            pId.ParameterName = "id";
            pId.Value = id;
            cmd.Parameters.Add(pId);

            var rows = await cmd.ExecuteNonQueryAsync(cancellationToken);
            if (rows != 1) return false;
            await _dbContext.UserSessions.Where(s => s.UserId == id && s.RevokedAt == null)
                .ExecuteUpdateAsync(set => set.SetProperty(s => s.RevokedAt, DateTimeOffset.UtcNow), cancellationToken);
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to update password for user {UserId}", id);
            return false;
        }
    }

    public async Task<BulkImportResult> BulkImportUsersAsync(List<BulkImportUserItem> users, Guid schoolId, CancellationToken cancellationToken = default)
    {
        var result = new BulkImportResult { TotalProcessed = users.Count };
        foreach (var item in users)
        {
            await CreateUserAsync(new CreateUserRequest
            {
                FullName = item.FullName.Trim(),
                Email = item.Email.Trim().ToLowerInvariant(),
                Phone = item.Phone?.Trim(),
                Password = item.Password!,
                RoleCodes = [item.RoleCode],
                SchoolId = schoolId
            }, null, cancellationToken);
            result.SuccessCount++;
        }

        return result;
    }

    private async Task<Dictionary<Guid, string>> GetEmailsForUsersAsync(List<Guid> userIds, CancellationToken cancellationToken)
    {
        var dict = new Dictionary<Guid, string>();
        if (!userIds.Any()) return dict;

        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open)
        {
            await conn.OpenAsync(cancellationToken);
        }

        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = "SELECT id, email FROM auth.users WHERE id = ANY(@ids)";
            cmd.Parameters.Add(new Npgsql.NpgsqlParameter("ids", userIds.ToArray()));

            await using var rdr = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await rdr.ReadAsync(cancellationToken))
            {
                var id = rdr.GetGuid(0);
                var email = rdr.IsDBNull(1) ? string.Empty : rdr.GetString(1);
                dict[id] = email;
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Could not query account emails.");
            throw;
        }

        return dict;
    }

    private async Task InsertAuthUserRecordAsync(Guid userId, string email, string hashedPassword, CancellationToken cancellationToken)
    {
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open)
        {
            await conn.OpenAsync(cancellationToken);
        }

        try
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin, role, aud)
                VALUES (@id, '00000000-0000-0000-0000-000000000000', @email, @pwd, NOW(), NOW(), NOW(), '{"provider":"email","providers":["email"]}', '{}', false, 'authenticated','authenticated')
                """;

            var pId = cmd.CreateParameter();
            pId.ParameterName = "id";
            pId.Value = userId;
            cmd.Parameters.Add(pId);

            var pEmail = cmd.CreateParameter();
            pEmail.ParameterName = "email";
            pEmail.Value = email.Trim().ToLowerInvariant();
            cmd.Parameters.Add(pEmail);

            var pPwd = cmd.CreateParameter();
            pPwd.ParameterName = "pwd";
            pPwd.Value = hashedPassword;
            cmd.Parameters.Add(pPwd);

            await cmd.ExecuteNonQueryAsync(cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Cannot create account.");
            throw;
        }
    }

}
