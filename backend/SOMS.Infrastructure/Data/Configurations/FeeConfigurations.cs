using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SOMS.Domain.Entities;

namespace SOMS.Infrastructure.Data.Configurations;

public class FeeCategoryConfiguration : IEntityTypeConfiguration<FeeCategory>
{
    public void Configure(EntityTypeBuilder<FeeCategory> builder)
    {
        builder.ToTable("fee_categories", "public");

        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).HasColumnName("id");
        builder.Property(c => c.SchoolId).HasColumnName("school_id");
        builder.Property(c => c.Code).HasColumnName("code").HasMaxLength(50).IsRequired();
        builder.Property(c => c.Name).HasColumnName("name").HasMaxLength(150).IsRequired();
        builder.Property(c => c.Type).HasColumnName("type").HasMaxLength(50).HasDefaultValue("service");
        builder.Property(c => c.IsMandatory).HasColumnName("is_mandatory").HasDefaultValue(true);
        builder.Property(c => c.Description).HasColumnName("description");
        builder.Property(c => c.OrderIndex).HasColumnName("order_index").HasDefaultValue(0);
        builder.Property(c => c.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(c => c.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

        builder.HasIndex(c => c.Code).HasDatabaseName("idx_fee_categories_code");
    }
}

public class FeePlanConfiguration : IEntityTypeConfiguration<FeePlan>
{
    public void Configure(EntityTypeBuilder<FeePlan> builder)
    {
        builder.ToTable("fee_plans", "public");

        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("id");
        builder.Property(p => p.SchoolId).HasColumnName("school_id");
        builder.Property(p => p.FeeCategoryId).HasColumnName("fee_category_id").IsRequired();
        builder.Property(p => p.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(p => p.AcademicYear).HasColumnName("academic_year").HasMaxLength(50).IsRequired();
        builder.Property(p => p.Semester).HasColumnName("semester").HasMaxLength(50).IsRequired();
        builder.Property(p => p.GradeLevel).HasColumnName("grade_level").HasMaxLength(50).HasDefaultValue("Toàn trường");
        builder.Property(p => p.StandardAmount).HasColumnName("standard_amount").HasColumnType("numeric(14,2)");
        builder.Property(p => p.DueDate).HasColumnName("due_date");
        builder.Property(p => p.StartDate).HasColumnName("start_date");
        builder.Property(p => p.Description).HasColumnName("description");
        builder.Property(p => p.IsActive).HasColumnName("is_active").HasDefaultValue(true);
        builder.Property(p => p.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(p => p.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

        builder.HasOne(p => p.FeeCategory)
               .WithMany()
               .HasForeignKey(p => p.FeeCategoryId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(p => new { p.AcademicYear, p.Semester, p.GradeLevel })
               .HasDatabaseName("idx_fee_plans_academic_year_sem");
    }
}

public class StudentFeeRecordConfiguration : IEntityTypeConfiguration<StudentFeeRecord>
{
    public void Configure(EntityTypeBuilder<StudentFeeRecord> builder)
    {
        builder.ToTable("student_fee_records", "public");

        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).HasColumnName("id");
        builder.Property(r => r.StudentId).HasColumnName("student_id").IsRequired();
        builder.Property(r => r.FeePlanId).HasColumnName("fee_plan_id").IsRequired();
        builder.Property(r => r.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(r => r.Category).HasColumnName("category").HasMaxLength(50).HasDefaultValue("service");
        builder.Property(r => r.AcademicYear).HasColumnName("academic_year").HasMaxLength(50).IsRequired();
        builder.Property(r => r.Semester).HasColumnName("semester").HasMaxLength(50).IsRequired();

        builder.Property(r => r.OriginalAmount).HasColumnName("original_amount").HasColumnType("numeric(14,2)");
        builder.Property(r => r.DiscountAmount).HasColumnName("discount_amount").HasColumnType("numeric(14,2)").HasDefaultValue(0);
        builder.Property(r => r.DiscountReason).HasColumnName("discount_reason").HasMaxLength(250);
        builder.Property(r => r.FinalAmount).HasColumnName("final_amount").HasColumnType("numeric(14,2)");
        builder.Property(r => r.PaidAmount).HasColumnName("paid_amount").HasColumnType("numeric(14,2)").HasDefaultValue(0);
        builder.Property(r => r.RemainingAmount).HasColumnName("remaining_amount").HasColumnType("numeric(14,2)");

        builder.Property(r => r.DueDate).HasColumnName("due_date");
        builder.Property(r => r.Status).HasColumnName("status").HasMaxLength(30).HasDefaultValue("unpaid");
        builder.Property(r => r.StatusTextVi).HasColumnName("status_text_vi").HasMaxLength(50).HasDefaultValue("Chưa thanh toán");
        builder.Property(r => r.ReceiptCode).HasColumnName("receipt_code").HasMaxLength(50);
        builder.Property(r => r.PaidAt).HasColumnName("paid_at");
        builder.Property(r => r.PaymentMethod).HasColumnName("payment_method").HasMaxLength(50);
        builder.Property(r => r.Description).HasColumnName("description");
        builder.Property(r => r.Notes).HasColumnName("notes");

        builder.Property(r => r.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(r => r.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

        builder.HasOne(r => r.FeePlan)
               .WithMany()
               .HasForeignKey(r => r.FeePlanId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(r => new { r.StudentId, r.AcademicYear, r.Semester })
               .HasDatabaseName("idx_student_fee_records_student_year_sem");
        builder.HasIndex(r => r.Status).HasDatabaseName("idx_student_fee_records_status");
    }
}

public class PaymentTransactionConfiguration : IEntityTypeConfiguration<PaymentTransaction>
{
    public void Configure(EntityTypeBuilder<PaymentTransaction> builder)
    {
        builder.ToTable("payment_transactions", "public");

        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).HasColumnName("id");
        builder.Property(t => t.TransactionCode).HasColumnName("transaction_code").HasMaxLength(50).IsRequired();
        builder.Property(t => t.OrderCode).HasColumnName("order_code").IsRequired();
        builder.Property(t => t.StudentId).HasColumnName("student_id").IsRequired();
        builder.Property(t => t.StudentFeeRecordId).HasColumnName("student_fee_record_id");
        builder.Property(t => t.FeeRecordIdsJson).HasColumnName("fee_record_ids_json");
        builder.Property(t => t.InitiatedBy).HasColumnName("initiated_by");
        builder.Property(t => t.SettledReference).HasColumnName("settled_reference");

        builder.Property(t => t.Amount).HasColumnName("amount").HasColumnType("numeric(14,2)");
        builder.Property(t => t.PaymentMethod).HasColumnName("payment_method").HasMaxLength(50).HasDefaultValue("vietqr");
        builder.Property(t => t.Status).HasColumnName("status").HasMaxLength(30).HasDefaultValue("pending");
        builder.Property(t => t.Provider).HasColumnName("provider").HasMaxLength(50).HasDefaultValue("vietqr");
        builder.Property(t => t.ProviderTransactionId).HasColumnName("provider_transaction_id").HasMaxLength(100);

        builder.Property(t => t.BankAccount).HasColumnName("bank_account").HasMaxLength(50);
        builder.Property(t => t.BankName).HasColumnName("bank_name").HasMaxLength(100);
        builder.Property(t => t.TransferContent).HasColumnName("transfer_content").HasMaxLength(250).IsRequired();
        builder.Property(t => t.QrCodeUrl).HasColumnName("qr_code_url");
        builder.Property(t => t.PaidAt).HasColumnName("paid_at");
        builder.Property(t => t.FailureReason).HasColumnName("failure_reason");

        builder.Property(t => t.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(t => t.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

        builder.HasIndex(t => t.TransactionCode).IsUnique().HasDatabaseName("idx_payment_transactions_code");
        builder.HasIndex(t => t.OrderCode).HasDatabaseName("idx_payment_transactions_order_code");
        builder.HasIndex(t => t.StudentId).HasDatabaseName("idx_payment_transactions_student");
    }
}

public class ElectronicReceiptConfiguration : IEntityTypeConfiguration<ElectronicReceipt>
{
    public void Configure(EntityTypeBuilder<ElectronicReceipt> builder)
    {
        builder.ToTable("electronic_receipts", "public");

        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).HasColumnName("id");
        builder.Property(r => r.ReceiptCode).HasColumnName("receipt_code").HasMaxLength(50).IsRequired();
        builder.Property(r => r.FormNumber).HasColumnName("form_number").HasMaxLength(30).HasDefaultValue("01GTTT0/001");
        builder.Property(r => r.SerialNumber).HasColumnName("serial_number").HasMaxLength(30).HasDefaultValue("SOMS/25E");

        builder.Property(r => r.StudentId).HasColumnName("student_id").IsRequired();
        builder.Property(r => r.StudentName).HasColumnName("student_name").HasMaxLength(150).IsRequired();
        builder.Property(r => r.StudentCode).HasColumnName("student_code").HasMaxLength(50).IsRequired();
        builder.Property(r => r.ClassName).HasColumnName("class_name").HasMaxLength(50).IsRequired();

        builder.Property(r => r.SchoolId).HasColumnName("school_id");
        builder.Property(r => r.SchoolName).HasColumnName("school_name").HasMaxLength(200);
        builder.Property(r => r.SchoolTaxCode).HasColumnName("school_tax_code").HasMaxLength(50);

        builder.Property(r => r.FeeItemsJson).HasColumnName("fee_items_json").IsRequired();
        builder.Property(r => r.TotalAmount).HasColumnName("total_amount").HasColumnType("numeric(14,2)");
        builder.Property(r => r.TotalAmountInWords).HasColumnName("total_amount_in_words").HasMaxLength(250);
        builder.Property(r => r.PaymentMethod).HasColumnName("payment_method").HasMaxLength(100);

        builder.Property(r => r.PaymentTransactionId).HasColumnName("payment_transaction_id");
        builder.Property(r => r.IssuedAt).HasColumnName("issued_at");

        builder.Property(r => r.IsDigitallySigned).HasColumnName("is_digitally_signed").HasDefaultValue(true);
        builder.Property(r => r.DigitalSignature).HasColumnName("digital_signature");
        builder.Property(r => r.SignerName).HasColumnName("signer_name").HasMaxLength(200);
        builder.Property(r => r.VerificationQrUrl).HasColumnName("verification_qr_url");
        builder.Property(r => r.PdfUrl).HasColumnName("pdf_url");

        builder.Property(r => r.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

        builder.HasIndex(r => r.ReceiptCode).IsUnique().HasDatabaseName("idx_electronic_receipts_code");
        builder.HasIndex(r => r.StudentId).HasDatabaseName("idx_electronic_receipts_student");
    }
}

public class StudentFeeExemptionRequestConfiguration : IEntityTypeConfiguration<StudentFeeExemptionRequest>
{
    public void Configure(EntityTypeBuilder<StudentFeeExemptionRequest> builder)
    {
        builder.ToTable("student_fee_exemption_requests", "public");

        builder.HasKey(e => e.Id);
        builder.Property(e => e.Id).HasColumnName("id");
        builder.Property(e => e.StudentId).HasColumnName("student_id").IsRequired();
        builder.Property(e => e.StudentName).HasColumnName("student_name").HasMaxLength(150).IsRequired();
        builder.Property(e => e.StudentCode).HasColumnName("student_code").HasMaxLength(50).IsRequired();
        builder.Property(e => e.ClassName).HasColumnName("class_name").HasMaxLength(50).IsRequired();

        builder.Property(e => e.AcademicYear).HasColumnName("academic_year").HasMaxLength(50).IsRequired();
        builder.Property(e => e.Semester).HasColumnName("semester").HasMaxLength(50).IsRequired();
        builder.Property(e => e.CategoryCode).HasColumnName("category_code").HasMaxLength(50).HasDefaultValue("HOC_PHI");

        builder.Property(e => e.PolicyType).HasColumnName("policy_type").HasMaxLength(50).HasDefaultValue("mien_100");
        builder.Property(e => e.PolicyTypeName).HasColumnName("policy_type_name").HasMaxLength(250).IsRequired();
        builder.Property(e => e.DiscountPercentage).HasColumnName("discount_percentage").HasColumnType("numeric(5,2)").HasDefaultValue(100);

        builder.Property(e => e.Reason).HasColumnName("reason").IsRequired();
        builder.Property(e => e.AttachmentUrl).HasColumnName("attachment_url");
        builder.Property(e => e.AttachmentFileName).HasColumnName("attachment_file_name").HasMaxLength(200);

        builder.Property(e => e.Status).HasColumnName("status").HasMaxLength(30).HasDefaultValue("pending");
        builder.Property(e => e.StatusTextVi).HasColumnName("status_text_vi").HasMaxLength(100).HasDefaultValue("Chờ phòng Kế toán duyệt");

        builder.Property(e => e.ReviewedBy).HasColumnName("reviewed_by").HasMaxLength(150);
        builder.Property(e => e.ReviewedAt).HasColumnName("reviewed_at");
        builder.Property(e => e.ReviewNotes).HasColumnName("review_notes");
        builder.Property(e => e.ApprovedDiscountAmount).HasColumnName("approved_discount_amount").HasColumnType("numeric(14,2)").HasDefaultValue(0);

        builder.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");

        builder.HasIndex(e => new { e.StudentId, e.AcademicYear, e.Semester }).HasDatabaseName("idx_fee_exemptions_student");
        builder.HasIndex(e => e.Status).HasDatabaseName("idx_fee_exemptions_status");
    }
}
