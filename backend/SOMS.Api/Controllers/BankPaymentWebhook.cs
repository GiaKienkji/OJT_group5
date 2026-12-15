using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using SOMS.Application.Common.Models;
using SOMS.Application.Modules.StudentPortal.DTOs;

namespace SOMS.Api.Controllers;

internal static class BankPaymentWebhook
{
    internal static bool IsAuthentic(HttpContext context, PaymentWebhookDto payment)
    {
        var secret = context.RequestServices.GetRequiredService<IOptions<PaymentSettings>>().Value.WebhookSecret;
        var signature = context.Request.Headers["X-Webhook-Signature"].ToString().Trim();
        if (string.IsNullOrWhiteSpace(secret) || signature.Length != 64 || payment.OrderCode <= 0 ||
            payment.Amount <= 0 || payment.Amount != decimal.Truncate(payment.Amount) || string.IsNullOrWhiteSpace(payment.Reference))
            return false;

        var payload = FormattableString.Invariant($"{payment.OrderCode}|{payment.Amount.ToString("0", CultureInfo.InvariantCulture)}|{payment.Reference}");
        var expected = Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(payload)));
        return CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(expected), Encoding.ASCII.GetBytes(signature.ToUpperInvariant()));
    }
}
