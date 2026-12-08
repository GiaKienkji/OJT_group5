namespace SOMS.Application.Common.Models;

public class PaymentSettings
{
    public const string SectionName = "PaymentSettings";

    public string BankName { get; set; } = "Vietcombank – Chi nhánh Thanh Xuân";
    public string BankBin { get; set; } = "970436";
    public string BankAccount { get; set; } = "1029384756";
    public string AccountName { get; set; } = "TRUONG THPT CHUYEN HOC LAI - QUY THU HOC PHI";
    public string SchoolTaxCode { get; set; } = "010048293";
    public string SignerName { get; set; } = "Phòng Kế toán – Trường THPT Chuyên “Học Lại”";
    public int PaymentExpiryMinutes { get; set; } = 15;
    public string WebhookSecret { get; set; } = string.Empty;

    // PayOS (Thanh toán VietQR thật tự động đối soát)
    public string PayOsClientId { get; set; } = string.Empty;
    public string PayOsApiKey { get; set; } = string.Empty;
    public string PayOsChecksumKey { get; set; } = string.Empty;
    public string PayOsReturnUrl { get; set; } = "http://localhost:5173/parent/fees?payment=success";
    public string PayOsCancelUrl { get; set; } = "http://localhost:5173/parent/fees?payment=cancel";

    // VNPay Sandbox / Production (tuỳ chọn)
    public string VnPayTmnCode { get; set; } = string.Empty;
    public string VnPayHashSecret { get; set; } = string.Empty;
    public string VnPayUrl { get; set; } = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
    public string VnPayReturnUrl { get; set; } = "http://localhost:5062/api/payments/vnpay-return";

    public bool HasPayOsConfig =>
        !string.IsNullOrWhiteSpace(PayOsClientId) &&
        !string.IsNullOrWhiteSpace(PayOsApiKey) &&
        !string.IsNullOrWhiteSpace(PayOsChecksumKey);
}
