namespace SOMS.Domain.Entities;

/// <summary>
/// Khoản thu công nợ chi tiết gán cho từng học sinh cụ thể (hỗ trợ chính sách miễn giảm, theo dõi tình trạng thanh toán).
/// </summary>
public class StudentFeeRecord
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid StudentId { get; set; }
    public Guid FeePlanId { get; set; }
    public FeePlan? FeePlan { get; set; }

    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = "service"; // insurance, service, activity, tuition
    public string AcademicYear { get; set; } = string.Empty; // e.g. "2025 – 2026"
    public string Semester { get; set; } = string.Empty; // e.g. "Học kỳ I", "Học kỳ II"

    // Định mức tài chính
    public decimal OriginalAmount { get; set; } // Số tiền niêm yết
    public decimal DiscountAmount { get; set; } = 0; // Số tiền miễn/giảm theo chính sách NĐ 81
    public string? DiscountReason { get; set; } // Lý do miễn giảm: Con thương binh, Hộ nghèo, v.v.
    public decimal FinalAmount { get; set; } // Số tiền thực tế phải nộp = OriginalAmount - DiscountAmount
    public decimal PaidAmount { get; set; } = 0; // Số tiền đã nộp
    public decimal RemainingAmount { get; set; } // Số tiền còn thiếu = FinalAmount - PaidAmount

    public DateTime DueDate { get; set; }
    public string Status { get; set; } = "unpaid"; // paid, unpaid, pending, partially_paid, overdue
    public string StatusTextVi { get; set; } = "Chưa thanh toán";

    public string? ReceiptCode { get; set; } // Mã biên lai điện tử (nếu đã nộp)
    public DateTime? PaidAt { get; set; } // Thời điểm ghi nhận nộp tiền
    public string? PaymentMethod { get; set; } // vietqr, cash, pos, momo, vnpay
    public string? Description { get; set; }
    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
