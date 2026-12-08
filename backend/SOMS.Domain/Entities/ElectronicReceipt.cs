namespace SOMS.Domain.Entities;

/// <summary>
/// Biên lai thu tiền điện tử theo quy định Thông tư 78/2021/TT-BTC & Nghị định 123/2020/NĐ-CP.
/// </summary>
public class ElectronicReceipt
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string ReceiptCode { get; set; } = string.Empty; // BL-YYYY-MM-XXXX
    public string FormNumber { get; set; } = "01GTTT0/001"; // Ký hiệu mẫu biên lai
    public string SerialNumber { get; set; } = "SOMS/25E"; // Ký hiệu biên lai

    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string StudentCode { get; set; } = string.Empty;
    public string ClassName { get; set; } = string.Empty;

    public Guid? SchoolId { get; set; }
    public string SchoolName { get; set; } = "Trường THPT Chuyên “Học Lại”";
    public string SchoolTaxCode { get; set; } = "010048293";

    public string FeeItemsJson { get; set; } = "[]"; // Danh sách chi tiết các khoản đã thu
    public decimal TotalAmount { get; set; }
    public string TotalAmountInWords { get; set; } = string.Empty; // Bằng chữ: "Tám trăm năm mươi nghìn đồng"
    public string PaymentMethod { get; set; } = "Chuyển khoản VietQR Napas 24/7";

    public Guid? PaymentTransactionId { get; set; }
    public DateTime IssuedAt { get; set; } = DateTime.UtcNow;

    public bool IsDigitallySigned { get; set; } = true;
    public string? DigitalSignature { get; set; }
    public string? SignerName { get; set; } = "Phòng Kế toán – Trường THPT Chuyên “Học Lại”";
    public string? VerificationQrUrl { get; set; }
    public string? PdfUrl { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
