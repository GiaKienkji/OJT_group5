using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SOMS.Domain.Entities;

namespace SOMS.Infrastructure.Data.Configurations;

public class SubjectConfiguration : IEntityTypeConfiguration<Subject>
{
    public void Configure(EntityTypeBuilder<Subject> builder)
    {
        builder.ToTable("subjects", "public");

        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).HasColumnName("id");
        builder.Property(s => s.SchoolId).HasColumnName("school_id");
        builder.Property(s => s.IsActive).HasColumnName("is_active").HasDefaultValue(true);
        builder.Property(s => s.Revision).IsRowVersion();
        builder.HasOne<School>().WithMany().HasForeignKey(s => s.SchoolId);
        builder.Property(s => s.SubjectCode).HasColumnName("subject_code").HasMaxLength(50).IsRequired();
        builder.Property(s => s.SubjectName).HasColumnName("subject_name").HasMaxLength(150).IsRequired();
        builder.Property(s => s.OrderIndex).HasColumnName("order_index").HasDefaultValue(0);
        builder.Property(s => s.IsEvaluationOnly).HasColumnName("is_evaluation_only").HasDefaultValue(false);
        builder.Property(s => s.Category).HasColumnName("category").HasMaxLength(50).HasDefaultValue("Chung");
        builder.Property(s => s.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(s => s.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

        builder.HasIndex(s => new { s.SchoolId, s.SubjectCode }).IsUnique().HasDatabaseName("subjects_school_id_code_key");
        builder.HasIndex(s => s.SubjectCode).IsUnique().HasFilter("school_id IS NULL")
            .HasDatabaseName("idx_subjects_subject_code");
    }
}

public class StudentGradeRecordConfiguration : IEntityTypeConfiguration<StudentGradeRecord>
{
    public void Configure(EntityTypeBuilder<StudentGradeRecord> builder)
    {
        builder.ToTable("student_grade_records", "public");

        builder.HasKey(g => g.Id);
        builder.Property(g => g.Id).HasColumnName("id");
        builder.Property(g => g.StudentId).HasColumnName("student_id").IsRequired();
        builder.Property(g => g.SubjectCode).HasColumnName("subject_code").HasMaxLength(50).IsRequired();
        builder.Property(g => g.SubjectName).HasColumnName("subject_name").HasMaxLength(150).IsRequired();
        builder.Property(g => g.AcademicYear).HasColumnName("academic_year").HasMaxLength(50).IsRequired();
        builder.Property(g => g.Semester).HasColumnName("semester").HasMaxLength(50).IsRequired();
        builder.Property(g => g.OrderIndex).HasColumnName("order_index").HasDefaultValue(0);

        builder.Property(g => g.DdgTx1).HasColumnName("ddg_tx1").HasMaxLength(20);
        builder.Property(g => g.DdgTx2).HasColumnName("ddg_tx2").HasMaxLength(20);
        builder.Property(g => g.DdgTx3).HasColumnName("ddg_tx3").HasMaxLength(20);
        builder.Property(g => g.DdgGk).HasColumnName("ddg_gk").HasMaxLength(20);
        builder.Property(g => g.DdgCk).HasColumnName("ddg_ck").HasMaxLength(20);

        builder.Property(g => g.ScoreTb).HasColumnName("score_tb");
        builder.Property(g => g.ScoreTbFormatted).HasColumnName("score_tb_formatted").HasMaxLength(20);
        builder.Property(g => g.Evaluation).HasColumnName("evaluation").HasMaxLength(50);
        builder.Property(g => g.EvaluationBadge).HasColumnName("evaluation_badge").HasMaxLength(50);
        builder.Property(g => g.TeacherFeedback).HasColumnName("teacher_feedback");

        builder.Property(g => g.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(g => g.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

        builder.HasIndex(g => new { g.StudentId, g.AcademicYear, g.Semester })
            .HasDatabaseName("idx_student_grade_records_student_term");
    }
}

public class StudentAcademicSummaryRecordConfiguration : IEntityTypeConfiguration<StudentAcademicSummaryRecord>
{
    public void Configure(EntityTypeBuilder<StudentAcademicSummaryRecord> builder)
    {
        builder.ToTable("student_academic_summaries", "public");

        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).HasColumnName("id");
        builder.Property(s => s.StudentId).HasColumnName("student_id").IsRequired();
        builder.Property(s => s.AcademicYear).HasColumnName("academic_year").HasMaxLength(50).IsRequired();
        builder.Property(s => s.Semester).HasColumnName("semester").HasMaxLength(50).IsRequired();
        builder.Property(s => s.ClassName).HasColumnName("class_name").HasMaxLength(50);
        builder.Property(s => s.GradeLevel).HasColumnName("grade_level").HasMaxLength(50);
        builder.Property(s => s.HomeroomTeacher).HasColumnName("homeroom_teacher").HasMaxLength(150);

        builder.Property(s => s.OverallGpa).HasColumnName("overall_gpa");
        builder.Property(s => s.ClassRank).HasColumnName("class_rank").HasMaxLength(50);
        builder.Property(s => s.GradeRank).HasColumnName("grade_rank").HasMaxLength(50);
        builder.Property(s => s.TotalSubjects).HasColumnName("total_subjects").HasDefaultValue(10);
        builder.Property(s => s.PassRate).HasColumnName("pass_rate").HasMaxLength(20).HasDefaultValue("100%");
        builder.Property(s => s.AcademicRank).HasColumnName("academic_rank").HasMaxLength(50);
        builder.Property(s => s.ConductRank).HasColumnName("conduct_rank").HasMaxLength(50).HasDefaultValue("Tốt");
        builder.Property(s => s.TitleAward).HasColumnName("title_award").HasMaxLength(255);
        builder.Property(s => s.PromotionStatus).HasColumnName("promotion_status").HasMaxLength(255);
        builder.Property(s => s.TeacherFeedback).HasColumnName("teacher_feedback");
        builder.Property(s => s.IsPublished).HasColumnName("is_published").HasDefaultValue(true);

        builder.Property(s => s.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(s => s.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

        builder.HasIndex(s => new { s.StudentId, s.AcademicYear, s.Semester })
            .HasDatabaseName("idx_academic_summaries_student_term");
    }
}

public class StudentAcademicProgressionRecordConfiguration : IEntityTypeConfiguration<StudentAcademicProgressionRecord>
{
    public void Configure(EntityTypeBuilder<StudentAcademicProgressionRecord> builder)
    {
        builder.ToTable("student_academic_progressions", "public");

        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("id");
        builder.Property(p => p.StudentId).HasColumnName("student_id").IsRequired();
        builder.Property(p => p.AcademicYear).HasColumnName("academic_year").HasMaxLength(50).IsRequired();
        builder.Property(p => p.Grade).HasColumnName("grade").HasMaxLength(50).IsRequired();
        builder.Property(p => p.ClassName).HasColumnName("class_name").HasMaxLength(50);
        builder.Property(p => p.SchoolName).HasColumnName("school_name").HasMaxLength(255);

        builder.Property(p => p.Semester1Gpa).HasColumnName("semester1_gpa");
        builder.Property(p => p.Semester2Gpa).HasColumnName("semester2_gpa");
        builder.Property(p => p.YearGpa).HasColumnName("year_gpa");
        builder.Property(p => p.AcademicRank).HasColumnName("academic_rank").HasMaxLength(50);
        builder.Property(p => p.ConductRank).HasColumnName("conduct_rank").HasMaxLength(50);
        builder.Property(p => p.ClassRank).HasColumnName("class_rank").HasMaxLength(50);
        builder.Property(p => p.AwardTitle).HasColumnName("award_title").HasMaxLength(255);
        builder.Property(p => p.HomeroomTeacher).HasColumnName("homeroom_teacher").HasMaxLength(150);
        builder.Property(p => p.TeacherComment).HasColumnName("teacher_comment");
        builder.Property(p => p.Status).HasColumnName("status").HasMaxLength(50).HasDefaultValue("completed");
        builder.Property(p => p.OrderIndex).HasColumnName("order_index").HasDefaultValue(0);

        builder.Property(p => p.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(p => p.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

        builder.HasIndex(p => new { p.StudentId, p.AcademicYear })
            .HasDatabaseName("idx_academic_progressions_student_year");
    }
}

public class StudentGradeDisputeConfiguration : IEntityTypeConfiguration<StudentGradeDispute>
{
    public void Configure(EntityTypeBuilder<StudentGradeDispute> builder)
    {
        builder.ToTable("student_grade_disputes", "public");

        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).HasColumnName("id");
        builder.Property(d => d.StudentId).HasColumnName("student_id").IsRequired();
        builder.Property(d => d.StudentName).HasColumnName("student_name").HasMaxLength(150);
        builder.Property(d => d.ClassName).HasColumnName("class_name").HasMaxLength(50);
        builder.Property(d => d.SubjectCode).HasColumnName("subject_code").HasMaxLength(50).IsRequired();
        builder.Property(d => d.SubjectName).HasColumnName("subject_name").HasMaxLength(150).IsRequired();
        builder.Property(d => d.AcademicYear).HasColumnName("academic_year").HasMaxLength(50).IsRequired();
        builder.Property(d => d.Semester).HasColumnName("semester").HasMaxLength(50).IsRequired();
        builder.Property(d => d.GradeComponent).HasColumnName("grade_component").HasMaxLength(50).IsRequired();

        builder.Property(d => d.CurrentScore).HasColumnName("current_score").HasMaxLength(20).IsRequired();
        builder.Property(d => d.ExpectedScore).HasColumnName("expected_score").HasMaxLength(20);
        builder.Property(d => d.Reason).HasColumnName("reason").IsRequired();
        builder.Property(d => d.AttachmentUrl).HasColumnName("attachment_url");
        builder.Property(d => d.AttachmentFileName).HasColumnName("attachment_file_name").HasMaxLength(255);
        builder.Property(d => d.Status).HasColumnName("status").HasMaxLength(50).HasDefaultValue("pending");
        builder.Property(d => d.StatusTextVi).HasColumnName("status_text_vi").HasMaxLength(100).HasDefaultValue("Chờ GVBM xem xét");
        builder.Property(d => d.ResolutionNote).HasColumnName("resolution_note");
        builder.Property(d => d.NewScore).HasColumnName("new_score").HasMaxLength(20);

        builder.Property(d => d.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(d => d.ResolvedAt).HasColumnName("resolved_at");

        builder.HasIndex(d => new { d.StudentId, d.SubjectCode, d.AcademicYear, d.Semester })
            .HasDatabaseName("idx_grade_disputes_student_subject");
    }
}

public class StudentExamPostponementConfiguration : IEntityTypeConfiguration<StudentExamPostponement>
{
    public void Configure(EntityTypeBuilder<StudentExamPostponement> builder)
    {
        builder.ToTable("student_exam_postponements", "public");

        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("id");
        builder.Property(p => p.StudentId).HasColumnName("student_id").IsRequired();
        builder.Property(p => p.StudentName).HasColumnName("student_name").HasMaxLength(150);
        builder.Property(p => p.ClassName).HasColumnName("class_name").HasMaxLength(50);
        builder.Property(p => p.ExamTitle).HasColumnName("exam_title").HasMaxLength(150);
        builder.Property(p => p.SubjectCode).HasColumnName("subject_code").HasMaxLength(50).IsRequired();
        builder.Property(p => p.SubjectName).HasColumnName("subject_name").HasMaxLength(150).IsRequired();
        builder.Property(p => p.OriginalExamDate).HasColumnName("original_exam_date").HasMaxLength(100).IsRequired();
        builder.Property(p => p.ReasonCategory).HasColumnName("reason_category").HasMaxLength(50).HasDefaultValue("medical");
        builder.Property(p => p.Reason).HasColumnName("reason").IsRequired();
        builder.Property(p => p.ParentPhone).HasColumnName("parent_phone").HasMaxLength(50);
        builder.Property(p => p.AttachmentUrl).HasColumnName("attachment_url");
        builder.Property(p => p.AttachmentFileName).HasColumnName("attachment_file_name").HasMaxLength(255);
        builder.Property(p => p.Status).HasColumnName("status").HasMaxLength(50).HasDefaultValue("pending");
        builder.Property(p => p.StatusTextVi).HasColumnName("status_text_vi").HasMaxLength(100).HasDefaultValue("Chờ Hội đồng thi duyệt");
        builder.Property(p => p.MakeupExamDate).HasColumnName("makeup_exam_date").HasMaxLength(100);
        builder.Property(p => p.MakeupRoomName).HasColumnName("makeup_room_name").HasMaxLength(50);
        builder.Property(p => p.ReviewerNote).HasColumnName("reviewer_note");
        builder.Property(p => p.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(p => p.ReviewedAt).HasColumnName("reviewed_at");

        builder.HasIndex(p => new { p.StudentId, p.SubjectCode })
            .HasDatabaseName("idx_exam_postponements_student_subject");
    }
}
