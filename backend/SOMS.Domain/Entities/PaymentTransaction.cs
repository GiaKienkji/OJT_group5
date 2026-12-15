namespace SOMS.Domain.Entities;

/// <summary>
/// Bản ghi giao dịch thanh toán (hỗ trợ thanh toán đơn lẻ và thanh toán gộp nhiều khoản thu).
/// </summary>
public class PaymentTransaction
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string TransactionCode { get; set; } = string.Empty; // Mã GD hệ thống SOMS: TXN-YYYYMMDD-XXXX
    public long OrderCode { get; set; } // Mã đơn hàng số nguyên tương thích PayOS / VietQR
    public Guid StudentId { get; set; }
    public Guid? InitiatedBy { get; set; }
    public string? SettledReference { get; set; }

    public Guid? StudentFeeRecordId { get; set; } // Nếu thanh toán 1 khoản lẻ
    public string? FeeRecordIdsJson { get; set; } // Danh sách mảng JSON các Id khoản thu (thanh toán gộp)

    public decimal Amount { get; set; } // Tổng tiền giao dịch
    public string PaymentMethod { get; set; } = "vietqr"; // vietqr, banking, momo, cash, pos
    public string Status { get; set; } = "pending"; // pending, completed, failed, cancelled

    public string Provider { get; set; } = "vietqr"; // payos, sepay, vietqr, manual
    public string? ProviderTransactionId { get; set; } // Mã GD ngân hàng / cổng thanh toán

    public string? BankAccount { get; set; } // STK ngân hàng thụ hưởng
    public string? BankName { get; set; } // Tên ngân hàng thụ hưởng
    public string TransferContent { get; set; } = string.Empty; // Nội dung chuyển khoản chuẩn cú pháp
    public string? QrCodeUrl { get; set; } // Chuỗi hoặc link mã VietQR động

    public DateTime? PaidAt { get; set; }
    public string? FailureReason { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
