using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SOMS.Application.Common.Interfaces;
using SOMS.Application.Common.Models;

namespace SOMS.Infrastructure.Services;

public class PayOsClient : IPayOsClient
{
    private const string PayOsBaseUrl = "https://api-merchant.payos.vn";

    private static readonly HttpClient SharedHttpClient = new(new SocketsHttpHandler
    {
        PooledConnectionLifetime = TimeSpan.FromMinutes(5)
    })
    {
        Timeout = TimeSpan.FromSeconds(15)
    };

    private static readonly Dictionary<string, string> BankNameByBin = new(StringComparer.OrdinalIgnoreCase)
    {
        ["970422"] = "MB Bank",
        ["970436"] = "Vietcombank",
        ["970407"] = "Techcombank",
        ["970418"] = "BIDV",
        ["970415"] = "VietinBank",
        ["970416"] = "ACB",
        ["970432"] = "VPBank",
        ["970423"] = "TPBank",
        ["970403"] = "Sacombank",
        ["970405"] = "Agribank",
        ["970448"] = "OCB",
        ["970441"] = "VIB",
        ["970437"] = "HDBank",
        ["970426"] = "MSB",
        ["970443"] = "SHB",
        ["970431"] = "Eximbank",
        ["970454"] = "BVBank",
        ["970400"] = "SaigonBank",
        ["970429"] = "SCB",
        ["970414"] = "OceanBank",
        ["970449"] = "LPBank",
        ["970428"] = "Nam A Bank",
        ["970438"] = "BaoViet Bank",
        ["970452"] = "KienlongBank",
        ["970419"] = "NCB",
        ["970427"] = "VietABank",
        ["970433"] = "VietBank",
        ["970406"] = "DongA Bank",
        ["970425"] = "ABBank",
        ["970409"] = "Bac A Bank",
        ["970412"] = "PVcomBank",
        ["970440"] = "SeABank",
        ["970439"] = "PublicBank",
        ["970424"] = "Shinhan Bank",
        ["970458"] = "UOB",
        ["422589"] = "CIMB",
        ["546034"] = "CAKE by VPBank",
        ["546035"] = "Ubank by VPBank",
        ["963388"] = "Timo by Ban Viet Bank"
    };

    private readonly PaymentSettings _settings;
    private readonly ILogger<PayOsClient> _logger;

    public PayOsClient(IOptions<PaymentSettings> settings, ILogger<PayOsClient> logger)
    {
        _settings = settings.Value;
        _logger = logger;
    }

    public bool IsConfigured => _settings.HasPayOsConfig;

    public string ResolveBankName(string? bin, string fallback)
    {
        if (!string.IsNullOrWhiteSpace(bin) && BankNameByBin.TryGetValue(bin.Trim(), out var name))
        {
            return name;
        }

        return !string.IsNullOrWhiteSpace(bin) ? $"Ngân hàng (BIN {bin})" : fallback;
    }

    public async Task<PayOsCreateLinkResult?> CreatePaymentLinkAsync(
        long orderCode,
        long amount,
        string description,
        DateTime expiresAtUtc,
        CancellationToken ct = default)
    {
        if (!IsConfigured) return null;

        // PayOS yêu cầu description tối đa 25 ký tự
        var safeDesc = description.Length > 25 ? description[..25] : description;
        var returnUrl = string.IsNullOrWhiteSpace(_settings.PayOsReturnUrl)
            ? "http://localhost:5173/parent/fees?payment=success"
            : _settings.PayOsReturnUrl;
        var cancelUrl = string.IsNullOrWhiteSpace(_settings.PayOsCancelUrl)
            ? "http://localhost:5173/parent/fees?payment=cancel"
            : _settings.PayOsCancelUrl;

        var signatureData =
            $"amount={amount}&cancelUrl={cancelUrl}&description={safeDesc}&orderCode={orderCode}&returnUrl={returnUrl}";
        var signature = ComputeHmacSha256Hex(signatureData, _settings.PayOsChecksumKey);

        var payload = new
        {
            orderCode,
            amount,
            description = safeDesc,
            returnUrl,
            cancelUrl,
            expiredAt = new DateTimeOffset(expiresAtUtc).ToUnixTimeSeconds(),
            signature
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, $"{PayOsBaseUrl}/v2/payment-requests");
        request.Headers.Add("x-client-id", _settings.PayOsClientId);
        request.Headers.Add("x-api-key", _settings.PayOsApiKey);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        request.Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

        try
        {
            using var response = await SharedHttpClient.SendAsync(request, ct);
            var body = await response.Content.ReadAsStringAsync(ct);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("PayOS CreatePaymentLink HTTP {Status}: {Body}", (int)response.StatusCode, body);
                return null;
            }

            using var doc = JsonDocument.Parse(body);
            var root = doc.RootElement;
            var code = root.TryGetProperty("code", out var codeEl) ? codeEl.GetString() : null;
            if (!string.Equals(code, "00", StringComparison.OrdinalIgnoreCase))
            {
                var desc = root.TryGetProperty("desc", out var descEl) ? descEl.GetString() : body;
                _logger.LogWarning("PayOS CreatePaymentLink failed (code={Code}): {Desc}", code, desc);
                return null;
            }

            if (!root.TryGetProperty("data", out var data) || data.ValueKind != JsonValueKind.Object)
            {
                return null;
            }

            return new PayOsCreateLinkResult
            {
                Bin = GetString(data, "bin"),
                AccountNumber = GetString(data, "accountNumber"),
                AccountName = GetString(data, "accountName"),
                Amount = GetInt64(data, "amount", amount),
                Description = GetString(data, "description", safeDesc),
                OrderCode = GetInt64(data, "orderCode", orderCode),
                PaymentLinkId = GetString(data, "paymentLinkId"),
                Status = GetString(data, "status"),
                CheckoutUrl = GetString(data, "checkoutUrl"),
                QrCode = GetString(data, "qrCode")
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Lỗi khi gọi PayOS CreatePaymentLink cho OrderCode {OrderCode}", orderCode);
            return null;
        }
    }

    public async Task<PayOsPaymentInfoResult?> GetPaymentInfoAsync(long orderCode, CancellationToken ct = default)
    {
        if (!IsConfigured) return null;

        using var request = new HttpRequestMessage(HttpMethod.Get, $"{PayOsBaseUrl}/v2/payment-requests/{orderCode}");
        request.Headers.Add("x-client-id", _settings.PayOsClientId);
        request.Headers.Add("x-api-key", _settings.PayOsApiKey);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

        try
        {
            using var response = await SharedHttpClient.SendAsync(request, ct);
            var body = await response.Content.ReadAsStringAsync(ct);
            if (!response.IsSuccessStatusCode)
            {
                return null;
            }

            using var doc = JsonDocument.Parse(body);
            var root = doc.RootElement;
            var code = root.TryGetProperty("code", out var codeEl) ? codeEl.GetString() : null;
            if (!string.Equals(code, "00", StringComparison.OrdinalIgnoreCase))
            {
                return null;
            }

            if (!root.TryGetProperty("data", out var data) || data.ValueKind != JsonValueKind.Object)
            {
                return null;
            }

            string? reference = null;
            string? description = null;
            if (data.TryGetProperty("transactions", out var txns) && txns.ValueKind == JsonValueKind.Array && txns.GetArrayLength() > 0)
            {
                var first = txns[0];
                reference = GetString(first, "reference");
                description = GetString(first, "description");
            }

            return new PayOsPaymentInfoResult
            {
                OrderCode = GetInt64(data, "orderCode", orderCode),
                Amount = GetInt64(data, "amount"),
                AmountPaid = GetInt64(data, "amountPaid"),
                AmountRemaining = GetInt64(data, "amountRemaining"),
                Status = GetString(data, "status"),
                Reference = string.IsNullOrWhiteSpace(reference) ? null : reference,
                Description = string.IsNullOrWhiteSpace(description) ? null : description
            };
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể kiểm tra trạng thái PayOS cho OrderCode {OrderCode}", orderCode);
            return null;
        }
    }

    public bool VerifyWebhookSignature(JsonElement dataElement, string signature)
    {
        if (!IsConfigured || string.IsNullOrWhiteSpace(signature) || dataElement.ValueKind != JsonValueKind.Object)
        {
            return false;
        }

        var pairs = new SortedDictionary<string, string>(StringComparer.Ordinal);
        foreach (var prop in dataElement.EnumerateObject())
        {
            var value = prop.Value.ValueKind switch
            {
                JsonValueKind.Null or JsonValueKind.Undefined => string.Empty,
                JsonValueKind.String => prop.Value.GetString() ?? string.Empty,
                JsonValueKind.True => "true",
                JsonValueKind.False => "false",
                JsonValueKind.Number => prop.Value.GetRawText(),
                _ => prop.Value.GetRawText()
            };

            if (value is "null" or "undefined")
            {
                value = string.Empty;
            }

            pairs[prop.Name] = value;
        }

        var query = string.Join("&", pairs.Select(kv => $"{kv.Key}={kv.Value}"));
        var expectedHex = ComputeHmacSha256Hex(query, _settings.PayOsChecksumKey);
        var providedHex = signature.Trim().ToLowerInvariant();

        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(expectedHex),
            Encoding.UTF8.GetBytes(providedHex));
    }

    private static string ComputeHmacSha256Hex(string data, string key)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(key));
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(data));
        return Convert.ToHexString(hash).ToLowerInvariant();
    }

    private static string GetString(JsonElement obj, string propName, string fallback = "")
    {
        if (obj.TryGetProperty(propName, out var el) && el.ValueKind == JsonValueKind.String)
        {
            return el.GetString() ?? fallback;
        }

        return fallback;
    }

    private static long GetInt64(JsonElement obj, string propName, long fallback = 0)
    {
        if (obj.TryGetProperty(propName, out var el) && el.ValueKind == JsonValueKind.Number && el.TryGetInt64(out var val))
        {
            return val;
        }

        return fallback;
    }
}
