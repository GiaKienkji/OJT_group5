using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SOMS.Domain.Entities;

namespace SOMS.Infrastructure.Data.Configurations;

public class StudentAiConversationConfiguration : IEntityTypeConfiguration<StudentAiConversation>
{
    public void Configure(EntityTypeBuilder<StudentAiConversation> builder)
    {
        builder.ToTable("student_ai_conversations", "public");

        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(x => x.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(x => x.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.HasMany(x => x.Messages)
            .WithOne(m => m.Conversation)
            .HasForeignKey(m => m.ConversationId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class StudentAiMessageConfiguration : IEntityTypeConfiguration<StudentAiMessage>
{
    public void Configure(EntityTypeBuilder<StudentAiMessage> builder)
    {
        builder.ToTable("student_ai_messages", "public");

        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.ConversationId).HasColumnName("conversation_id").IsRequired();
        builder.Property(x => x.Sender).HasColumnName("sender").HasMaxLength(20).IsRequired();
        builder.Property(x => x.Content).HasColumnName("content").IsRequired();
        builder.Property(x => x.ActionLink).HasColumnName("action_link").HasMaxLength(255);
        builder.Property(x => x.ActionText).HasColumnName("action_text").HasMaxLength(255);
        builder.Property(x => x.SuggestedQuestionsJson).HasColumnName("suggested_questions_json");
        builder.Property(x => x.Source).HasColumnName("source").HasMaxLength(30);
        builder.Property(x => x.CreatedAt).HasColumnName("created_at").IsRequired();
    }
}
