using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SOMS.Domain.Entities;

namespace SOMS.Infrastructure.Data.Configurations;

public class ApprovalRequestConfiguration : IEntityTypeConfiguration<ApprovalRequest>
{
    public void Configure(EntityTypeBuilder<ApprovalRequest> builder)
    {
        builder.ToTable("workflow_requests", "public");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).HasColumnName("id");
        builder.Property(r => r.SchoolId).HasColumnName("school_id");
        builder.Property(r => r.RequestType).HasColumnName("request_type");
        builder.Property(r => r.RequesterId).HasColumnName("requester_id");
        builder.Property(r => r.Title).HasColumnName("subject");
        builder.Property(r => r.Description).HasColumnName("description");
        builder.Property(r => r.Status).HasColumnName("status");
        builder.Property(r => r.FinalDecisionAt).HasColumnName("decided_at");
        builder.Property(r => r.CreatedAt).HasColumnName("created_at");
        builder.Property(r => r.UpdatedAt).HasColumnName("updated_at");

        builder.Ignore(r => r.RequestCode);
        builder.Property(r => r.PayloadJson).HasColumnName("tv1_payload");
        builder.Property(r => r.Priority).HasColumnName("tv1_priority");
        builder.Property(r => r.Status).IsConcurrencyToken();
        builder.Ignore(r => r.CurrentApproverId);
        builder.Ignore(r => r.CurrentApprover);

        builder.HasOne(r => r.School)
            .WithMany()
            .HasForeignKey(r => r.SchoolId);

        builder.HasOne(r => r.Requester)
            .WithMany()
            .HasForeignKey(r => r.RequesterId);
    }
}

public class ApprovalHistoryConfiguration : IEntityTypeConfiguration<ApprovalHistory>
{
    public void Configure(EntityTypeBuilder<ApprovalHistory> builder)
    {
        builder.ToTable("workflow_events", "public");
        builder.HasKey(h => h.Id);
        builder.Property(h => h.Id).HasColumnName("id");
        builder.Property(h => h.RequestId).HasColumnName("request_id");
        builder.Property(h => h.Action).HasColumnName("event_type");
        builder.Property(h => h.PerformedBy).HasColumnName("actor_id");
        builder.Property(h => h.Note).HasColumnName("note");
        builder.Property(h => h.CreatedAt).HasColumnName("created_at");

        builder.HasOne(h => h.Request)
            .WithMany(r => r.ApprovalHistories)
            .HasForeignKey(h => h.RequestId);

        builder.HasOne(h => h.Actor)
            .WithMany()
            .HasForeignKey(h => h.PerformedBy)
            .IsRequired(false);
    }
}

public class SchoolTaskConfiguration : IEntityTypeConfiguration<SchoolTask>
{
    public void Configure(EntityTypeBuilder<SchoolTask> builder)
    {
        builder.ToTable("tasks", "public");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).HasColumnName("id");
        builder.Property(t => t.SchoolId).HasColumnName("school_id");
        builder.Property(t => t.Title).HasColumnName("title");
        builder.Property(t => t.Description).HasColumnName("description");
        builder.Property(t => t.CreatedBy).HasColumnName("created_by");
        builder.Property(t => t.AssignedTo).HasColumnName("assigned_to");
        builder.Property(t => t.Priority).HasColumnName("priority");
        builder.Property(t => t.Status).HasColumnName("status");
        builder.Property(t => t.DueDate).HasColumnName("due_at");
        builder.Property(t => t.CompletedAt).HasColumnName("completed_at");
        builder.Property(t => t.CreatedAt).HasColumnName("created_at");

        builder.Property(t => t.Category).HasColumnName("tv1_category");
        builder.Property(t => t.ProgressPercent).HasColumnName("tv1_progress").IsConcurrencyToken();
        builder.Property(t => t.Status).IsConcurrencyToken();
        builder.Ignore(t => t.UpdatedAt);
        builder.Ignore(t => t.Assignments);

        builder.HasOne(t => t.School)
            .WithMany()
            .HasForeignKey(t => t.SchoolId);

        builder.HasOne(t => t.Creator)
            .WithMany()
            .HasForeignKey(t => t.CreatedBy);

        builder.HasOne(t => t.Assignee)
            .WithMany()
            .HasForeignKey(t => t.AssignedTo)
            .IsRequired(false);
    }
}

public class TaskAssignmentConfiguration : IEntityTypeConfiguration<TaskAssignment>
{
    public void Configure(EntityTypeBuilder<TaskAssignment> builder)
    {
        builder.ToTable("task_comments", "public");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).HasColumnName("id");
        builder.Property(a => a.TaskId).HasColumnName("task_id");
        builder.Property(a => a.AssigneeId).HasColumnName("author_id");
        builder.Property(a => a.Note).HasColumnName("body");
        builder.Property(a => a.AssignedAt).HasColumnName("created_at");

        builder.Ignore(a => a.RoleInTask);
        builder.Ignore(a => a.ProgressPercent);
        builder.Ignore(a => a.Task);
        builder.Ignore(a => a.Assignee);
    }
}

public class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("audit_logs", "public");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.Id).HasColumnName("id").ValueGeneratedOnAdd();
        builder.Property(l => l.SchoolId).HasColumnName("school_id");
        builder.Property(l => l.UserId).HasColumnName("actor_id");
        builder.Property(l => l.Action).HasColumnName("operation");
        builder.Property(l => l.EntityName).HasColumnName("table_name");
        builder.Property(l => l.EntityId).HasColumnName("row_id");
        builder.Property(l => l.Details).HasColumnName("after_data").HasColumnType("jsonb");
        builder.Property(l => l.CreatedAt).HasColumnName("occurred_at");

        builder.Ignore(l => l.IpAddress);
        builder.Ignore(l => l.UserAgent);

        builder.HasOne(l => l.User)
            .WithMany()
            .HasForeignKey(l => l.UserId)
            .IsRequired(false);

        builder.HasOne(l => l.School)
            .WithMany()
            .HasForeignKey(l => l.SchoolId)
            .IsRequired(false);
    }
}

