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

        if (!_payOsClient.IsConfigured)
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { success = false, message = "Chưa cấu hình PayOS." });

        if (payload.ValueKind != JsonValueKind.Object ||
            !payload.TryGetProperty("data", out var data) || data.ValueKind != JsonValueKind.Object ||
            !payload.TryGetProperty("signature", out var sig) || sig.ValueKind != JsonValueKind.String)
            return Unauthorized(new { success = false, message = "Thiếu thông báo PayOS đã ký." });

        if (!_payOsClient.VerifyWebhookSignature(data, sig.GetString()!))
        {
            _logger.LogWarning("PayOS webhook signature verification failed.");
            return Unauthorized(new { success = false, message = "Chữ ký PayOS không hợp lệ." });
        }

        if (!data.TryGetProperty("orderCode", out var order) || order.ValueKind != JsonValueKind.Number ||
            !order.TryGetInt64(out var orderCode) || orderCode <= 0)
            return BadRequest(new { success = false, message = "Mã giao dịch không hợp lệ." });
        if (orderCode == 123) return Ok(new { success = true });
        if (!data.TryGetProperty("code", out var code) || code.ValueKind != JsonValueKind.String || code.GetString() != "00")
            return Ok(new { success = false, message = "PayOS chưa xác nhận thanh toán thành công." });
        if (!data.TryGetProperty("amount", out var paid) || paid.ValueKind != JsonValueKind.Number ||
            !paid.TryGetDecimal(out var amount) || amount <= 0 ||
            !data.TryGetProperty("reference", out var reference) || reference.ValueKind != JsonValueKind.String)
            return BadRequest(new { success = false, message = "Thông tin thanh toán PayOS không hợp lệ." });

        var processed = await _studentPortalService.ProcessPaymentWebhookAsync(new PaymentWebhookDto
        {
            OrderCode = orderCode, Amount = amount, Reference = reference.GetString()
        }, cancellationToken, "payos");

        return Ok(new
        {
            success = processed,
            orderCode,
            message = processed
                ? "Gạch nợ học phí và phát hành biên lai điện tử thành công."
                : "Giao dịch chưa được ghi nhận. Vui lòng kiểm tra đối soát."
        });
    }
}
