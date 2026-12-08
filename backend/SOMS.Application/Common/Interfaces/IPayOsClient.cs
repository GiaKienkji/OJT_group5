using System.Text.Json;

namespace SOMS.Application.Common.Interfaces;

public interface IPayOsClient
{
    bool IsConfigured { get; }

    Task<PayOsCreateLinkResult?> CreatePaymentLinkAsync(
        long orderCode,
        long amount,
        string description,
        DateTime expiresAtUtc,
        CancellationToken ct = default);

    Task<PayOsPaymentInfoResult?> GetPaymentInfoAsync(
        long orderCode,
        CancellationToken ct = default);

    bool VerifyWebhookSignature(JsonElement dataElement, string signature);

    string ResolveBankName(string? bin, string fallback);
}

public class PayOsCreateLinkResult
{
    public string Bin { get; set; } = string.Empty;
    public string AccountNumber { get; set; } = string.Empty;
    public string AccountName { get; set; } = string.Empty;
    public long Amount { get; set; }
    public string Description { get; set; } = string.Empty;
    public long OrderCode { get; set; }
    public string PaymentLinkId { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string CheckoutUrl { get; set; } = string.Empty;
    public string QrCode { get; set; } = string.Empty;
}

public class PayOsPaymentInfoResult
{
    public long OrderCode { get; set; }
    public long Amount { get; set; }
    public long AmountPaid { get; set; }
    public long AmountRemaining { get; set; }
    public string Status { get; set; } = string.Empty; // PENDING, PAID, CANCELLED, EXPIRED
    public string? Reference { get; set; }
    public string? Description { get; set; }
}
