using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using SOMS.Api.Authorization;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

public abstract class SchoolScopedController : Controller
{
    protected SomsDbContext Db => HttpContext.RequestServices.GetRequiredService<SomsDbContext>();
    protected Guid SchoolId { get; private set; }
    protected Guid ActorId { get; private set; }
    protected bool SystemAdmin { get; private set; }
    protected HashSet<string> Grants { get; private set; } = [];
    protected IQueryable<Guid> Members => Db.SchoolMemberships.Where(m => m.SchoolId == SchoolId).Select(m => m.UserId);

    protected async Task<bool> CanManageAccount(Guid id, CancellationToken ct) =>
        id != ActorId && await Members.ContainsAsync(id, ct) &&
        !await Db.SchoolMemberships.AnyAsync(m => m.UserId == id && m.SchoolId != SchoolId, ct);

    public override async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        if (!Guid.TryParse(User.FindFirstValue("school_id"), out var school) ||
            !Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub"), out var actor))
        {
            context.Result = Forbid();
            return;
        }
        SchoolId = school;
        ActorId = actor;
        var ct = HttpContext.RequestAborted;
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
        var roles = Db.SchoolMemberships.Where(m => m.SchoolId == school && m.UserId == actor &&
            m.Profile.Status == "active" && m.Status == "active" &&
            (m.ValidFrom == null || m.ValidFrom <= today) && (m.ValidTo == null || m.ValidTo >= today))
            .Select(m => m.RoleCode);
        SystemAdmin = await roles.ContainsAsync(SOMS.Application.Common.Security.RoleCodes.SystemAdmin, ct);
        Grants = (await Db.RolePermissions.Where(p => roles.Contains(p.RoleCode))
            .Select(p => p.PermissionCode).Distinct().ToListAsync(ct)).ToHashSet();
        var requirements = context.ActionDescriptor.EndpointMetadata.OfType<RequirePermissionAttribute>();
        if (Grants.Count == 0 || requirements.Any(r => !r.Permissions.Any(Grants.Contains)) ||
            context.ActionArguments.TryGetValue("schoolId", out var value) && value is Guid requested && requested != school)
        {
            context.Result = Forbid();
            return;
        }

        if (HttpMethods.IsGet(Request.Method))
        {
            await next();
            return;
        }

        // Include related writes and audit records in one transaction. Never replay an MVC action.
        var invoked = false;
        await Db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            if (invoked) throw new InvalidOperationException("Không thể xác nhận giao dịch.");
            await using var transaction = await Db.Database.BeginTransactionAsync(ct);
            invoked = true;
            var result = await next();
            if (result.Exception == null && result.Result is not ObjectResult { StatusCode: >= 400 }
                && result.Result is not StatusCodeResult { StatusCode: >= 400 } && result.Result is not ForbidResult)
                await transaction.CommitAsync(ct);
        });
    }
}
