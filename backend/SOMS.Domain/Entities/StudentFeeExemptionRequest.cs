namespace SOMS.Domain.Entities;

/// <summary>
/// Đơn đề nghị miễn, giảm học phí và các khoản thu học đường theo Nghị định 81/2021/NĐ-CP của Chính phủ.
/// </summary>
public class StudentFeeExemptionRequest
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string StudentCode { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;

    public string AcademicYear { get; set; } = "2025 – 2026";
    public string Semester { get; set; } = "Học kỳ I";
    public string CategoryCode { get; set; } = "HOC_PHI"; // HOC_PHI, DICH_VU, ALL

    // Loại đối tượng chính sách theo NĐ 81
    public string PolicyType { get; set; } = "mien_100"; // mien_100, giam_70, giam_50, khac
    public string PolicyTypeName { get; set; } = "Miễn 100% học phí (Con liệt sĩ, con thương binh nặng, khuyết tật)";
    public decimal DiscountPercentage { get; set; } = 100; // 100%, 70%, 50%

    public string Reason { get; set; } = string.Empty; // Hoàn cảnh & căn cứ pháp lý
    public string? AttachmentUrl { get; set; } // Giấy tờ minh chứng đính kèm
    public string? AttachmentFileName { get; set; }

    // Trạng thái phê duyệt
    public string Status { get; set; } = "pending"; // pending, approved, rejected
    public string StatusTextVi { get; set; } = "Chờ phòng Kế toán duyệt";

    public string? ReviewedBy { get; set; } // Người duyệt
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewNotes { get; set; }
    public decimal ApprovedDiscountAmount { get; set; } = 0; // Số tiền thực tế được miễn trừ

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
