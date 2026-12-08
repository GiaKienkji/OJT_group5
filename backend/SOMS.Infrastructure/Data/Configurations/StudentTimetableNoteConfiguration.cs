using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SOMS.Domain.Entities;

namespace SOMS.Infrastructure.Data.Configurations;

public class StudentTimetableNoteConfiguration : IEntityTypeConfiguration<StudentTimetableNote>
{
    public void Configure(EntityTypeBuilder<StudentTimetableNote> builder)
    {
        builder.ToTable("student_timetable_notes", "public");

        builder.HasKey(n => n.Id);
        builder.Property(n => n.Id).HasColumnName("id");
        builder.Property(n => n.StudentId).HasColumnName("student_id").IsRequired();
        builder.Property(n => n.TimetableEntryId).HasColumnName("timetable_entry_id");
        builder.Property(n => n.NoteTitle).HasColumnName("note_title").HasMaxLength(255).IsRequired();
        builder.Property(n => n.Content).HasColumnName("content");
        builder.Property(n => n.SubjectName).HasColumnName("subject_name").HasMaxLength(100);
        builder.Property(n => n.Weekday).HasColumnName("weekday");
        builder.Property(n => n.PeriodNo).HasColumnName("period_no");
        builder.Property(n => n.Session).HasColumnName("session").HasMaxLength(20);
        builder.Property(n => n.LessonDate).HasColumnName("lesson_date");
        builder.Property(n => n.ReminderAt).HasColumnName("reminder_at");
        builder.Property(n => n.Status).HasColumnName("status").HasMaxLength(50).HasDefaultValue("pending");
        builder.Property(n => n.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(n => n.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

        builder.HasIndex(n => n.StudentId).HasDatabaseName("idx_student_timetable_notes_student_id");
        builder.HasIndex(n => n.TimetableEntryId).HasDatabaseName("idx_student_timetable_notes_timetable_entry");
        builder.HasIndex(n => n.ReminderAt).HasDatabaseName("idx_student_timetable_notes_reminder");
        builder.HasIndex(n => new { n.StudentId, n.Weekday, n.PeriodNo }).HasDatabaseName("idx_student_timetable_notes_weekday_period");

        builder.HasMany(n => n.Items)
            .WithOne(i => i.Note)
            .HasForeignKey(i => i.NoteId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class StudentTimetableNoteItemConfiguration : IEntityTypeConfiguration<StudentTimetableNoteItem>
{
    public void Configure(EntityTypeBuilder<StudentTimetableNoteItem> builder)
    {
        builder.ToTable("student_timetable_note_items", "public");

        builder.HasKey(i => i.Id);
        builder.Property(i => i.Id).HasColumnName("id");
        builder.Property(i => i.NoteId).HasColumnName("note_id").IsRequired();
        builder.Property(i => i.Content).HasColumnName("content").HasMaxLength(500).IsRequired();
        builder.Property(i => i.IsCompleted).HasColumnName("is_completed").HasDefaultValue(false);
        builder.Property(i => i.OrderIndex).HasColumnName("order_index").HasDefaultValue(0);
        builder.Property(i => i.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(i => i.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

        builder.HasIndex(i => i.NoteId).HasDatabaseName("idx_student_timetable_note_items_note_id");
    }
}
