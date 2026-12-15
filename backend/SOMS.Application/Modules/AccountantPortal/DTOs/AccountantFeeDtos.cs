namespace SOMS.Application.Modules.AccountantPortal.DTOs;

public class AccountantFeeOverviewDto
{
    public decimal TotalExpected { get; set; }
    public decimal TotalCollected { get; set; }
    public decimal TotalOutstanding { get; set; }
    public int PendingExemptionsCount { get; set; }
    public int TotalRecordsCount { get; set; }
    public int PaidRecordsCount { get; set; }
    public int OverdueRecordsCount { get; set; }
    public int DueSoonRecordsCount { get; set; }
    public List<AccountantCategoryBreakdownDto> CategoryBreakdown { get; set; } = new();
    public List<AccountantStudentFeeRecordDto> Records { get; set; } = new();
}

public class AccountantCategoryBreakdownDto
{
    public string Category { get; set; } = string.Empty;
    public string CategoryLabel { get; set; } = string.Empty;
    public decimal TotalExpected { get; set; }
    public decimal TotalCollected { get; set; }
    public decimal TotalOutstanding { get; set; }
}

public class FeeReminderResultDto
{
    public int RemindedCount { get; set; }
    public int OverdueCount { get; set; }
    public int DueSoonCount { get; set; }
    public string Message { get; set; } = string.Empty;
    public DateTime SentAt { get; set; }
}

public class AccountantStudentFeeRecordDto
{
    public Guid Id { get; set; }
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string StudentCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public decimal OriginalAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public string? DiscountReason { get; set; }
    public decimal FinalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal RemainingAmount { get; set; }
    public string Status { get; set; } = string.Empty;
    public string StatusTextVi { get; set; } = string.Empty;
    public string? PaymentMethod { get; set; }
    public string? ReceiptCode { get; set; }
    public string DueDateFormatted { get; set; } = string.Empty;
    public string? PaidAtFormatted { get; set; }
    public bool IsOverdue { get; set; }
    public bool IsDueSoon { get; set; }
}

public class AccountantFeeCategoryDto
{
    public Guid Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public bool IsMandatory { get; set; }
    public string? Description { get; set; }
}

public class CreateFeePlanInput
{
    public Guid FeeCategoryId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public string? GradeLevel { get; set; }
    public decimal StandardAmount { get; set; }
    public DateTime DueDate { get; set; } = DateTime.UtcNow.AddDays(30);
    public string? Description { get; set; }
}

public class AccountantFeePlanDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;
    public string AcademicYear { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public string? GradeLevel { get; set; }
    public decimal StandardAmount { get; set; }
    public string DueDateFormatted { get; set; } = string.Empty;
    public bool IsActive { get; set; }
}

public class ManualCashPaymentInput
{
    public string? Note { get; set; }
    public string? CollectorName { get; set; }
}
