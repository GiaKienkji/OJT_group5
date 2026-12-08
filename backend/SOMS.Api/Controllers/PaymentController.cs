using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SOMS.Application.Common.Interfaces;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;

namespace SOMS.Api.Controllers;

[ApiController]
[Route("api/payments")]
public class PaymentController : ControllerBase
{
    private readonly IPayOsClient _payOsClient;
    private readonly IStudentPortalService _studentPortalService;
    private readonly ILogger<PaymentController> _logger;

    public PaymentController(
        IPayOsClient payOsClient,
        IStudentPortalService studentPortalService,
        ILogger<PaymentController> logger)
    {
        _payOsClient = payOsClient;
        _studentPortalService = studentPortalService;
        _logger = logger;
    }

    /// <summary>
    /// POST /api/payments/payos-webhook
    /// Webhook chính thức nhận biến động thanh toán tự động từ PayOS (my.payos.vn).
    /// </summary>
    [HttpPost("payos-webhook")]
    [AllowAnonymous]
    public async Task<IActionResult> PayOsWebhook(
        [FromBody] JsonElement payload,
        CancellationToken cancellationToken)
    {
        if (payload.ValueKind != JsonValueKind.Object)
        {
            return Ok(new { success = true, message = "Webhook endpoint active." });
        }

        var code = payload.TryGetProperty("code", out var codeEl) ? codeEl.GetString() : null;
        var signature = payload.TryGetProperty("signature", out var sigEl) ? sigEl.GetString() : null;

        if (!payload.TryGetProperty("data", out var data) || data.ValueKind != JsonValueKind.Object)
        {
            // PayOS gửi request ping kiểm tra khi bấm "Xác thực Webhook"
            return Ok(new { success = true, message = "Webhook verified." });
        }

        long orderCode = 0;
        if (data.TryGetProperty("orderCode", out var ocEl) && ocEl.ValueKind == JsonValueKind.Number)
        {
            ocEl.TryGetInt64(out orderCode);
        }

        // Bỏ qua đơn hàng test mặc định 123 của PayOS khi xác thực URL webhook
        if (orderCode == 123 || orderCode <= 0)
        {
            return Ok(new { success = true, message = "PayOS test webhook acknowledged." });
        }

        // Bắt buộc kiểm tra chữ ký HMAC-SHA256 từ PayOS khi đã cấu hình ChecksumKey
        if (_payOsClient.IsConfigured)
        {
            if (string.IsNullOrWhiteSpace(signature) || !_payOsClient.VerifyWebhookSignature(data, signature))
            {
                _logger.LogWarning("PayOS Webhook: Thiếu hoặc sai chữ ký HMAC cho orderCode {OrderCode}.", orderCode);
                return Unauthorized(new { success = false, message = "Chữ ký PayOS webhook không hợp lệ." });
            }
        }

        if (!string.Equals(code, "00", StringComparison.OrdinalIgnoreCase))
        {
            return Ok(new { success = false, message = "Giao dịch PayOS không thành công." });
        }

        decimal amount = 0;
        if (data.TryGetProperty("amount", out var amtEl) && amtEl.ValueKind == JsonValueKind.Number)
        {
            amtEl.TryGetDecimal(out amount);
        }

        var description = data.TryGetProperty("description", out var descEl) ? descEl.GetString() : null;
        var reference = data.TryGetProperty("reference", out var refEl) ? refEl.GetString() : null;

        var processed = await _studentPortalService.ProcessPaymentWebhookAsync(new PaymentWebhookDto
        {
            OrderCode = orderCode,
            Amount = amount,
            Description = description ?? $"SOMS{orderCode}",
            Reference = reference ?? $"PAYOS-{orderCode}"
        }, cancellationToken);

        if (processed)
        {
            StudentController.BroadcastStudentEvent(
                null,
                "payment_completed",
                "Thanh toán học phí thành công",
                $"Giao dịch PayOS #{orderCode} đã được đối soát tự động & xuất biên lai điện tử.",
                "/student/fees");

            ParentController.BroadcastParentEvent(
                null,
                "payment_completed",
                "Thanh toán học phí thành công",
                $"Giao dịch PayOS #{orderCode} đã được đối soát tự động & xuất biên lai điện tử.",
                "/parent/fees");
        }

        return Ok(new
        {
            success = processed,
            orderCode,
            message = processed
                ? "Gạch nợ học phí và phát hành biên lai điện tử thành công."
                : "Không tìm thấy giao dịch tương ứng hoặc đã hết hạn."
        });
    }
}
