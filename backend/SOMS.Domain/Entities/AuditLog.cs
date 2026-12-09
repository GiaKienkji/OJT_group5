namespace SOMS.Domain.Entities;

public class AuditLog
{
    public long Id { get; set; }
    public Guid? SchoolId { get; set; }
    public Guid? UserId { get; set; } // maps to actor_id
    public string Action { get; set; } = string.Empty; // maps to operation
    public string? EntityName { get; set; } // maps to table_name
    public string? EntityId { get; set; } // maps to row_id
    public string? Details { get; set; } // maps to after_data (jsonb)
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow; // maps to occurred_at

    public Profile? User { get; set; }
    public School? School { get; set; }
}

