using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Authorization;

public class PermissionRequirement : IAuthorizationRequirement
{
    public string Permission => Permissions[0];
    public IReadOnlyList<string> Permissions { get; }

    public PermissionRequirement(params string[] permissions)
    {
        var items = permissions
            .SelectMany(p => p.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();
        if (items.Length == 0) throw new ArgumentException("At least one permission is required.", nameof(permissions));
        Permissions = items;
    }
}

public class PermissionAuthorizationHandler : AuthorizationHandler<PermissionRequirement>
{
    private readonly IServiceScopeFactory _scopeFactory;

    public PermissionAuthorizationHandler(IServiceScopeFactory scopeFactory)
    {
        _scopeFactory = scopeFactory;
    }

    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, PermissionRequirement requirement)
    {
        var user = context.User;
        if (user.Identity == null || !user.Identity.IsAuthenticated)
        {
            return;
        }

        var permClaims = user.FindAll("permissions").Select(c => c.Value).ToHashSet(StringComparer.OrdinalIgnoreCase);
        if (requirement.Permissions.Any(permClaims.Contains))
        {
            context.Succeed(requirement);
            return;
        }

        var userIdStr = user.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(userIdStr, out var userId))
        {
            return;
        }

        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<SomsDbContext>();
        var lowered = requirement.Permissions.Select(p => p.ToLowerInvariant()).ToArray();

        var hasPermission = await db.SchoolMemberships
            .Where(m => m.UserId == userId && m.Status == "active")
            .Join(db.RolePermissions,
                m => m.RoleCode.ToLower(),
                rp => rp.RoleCode.ToLower(),
                (m, rp) => rp.PermissionCode)
            .AnyAsync(p => lowered.Contains(p.ToLower()));

        if (hasPermission)
        {
            context.Succeed(requirement);
        }
    }
}
