using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SOMS.Application.Modules.AccountantPortal.DTOs;
using SOMS.Application.Modules.AccountantPortal.Interfaces;
using SOMS.Application.Modules.StudentPortal.DTOs;

namespace SOMS.Api.Controllers;

[ApiController]
[Route("api/accountant")]
public class AccountantController : ControllerBase
{
    private readonly IAccountantFeeService _accountantFeeService;

    public AccountantController(IAccountantFeeService accountantFeeService)
    {
        _accountantFeeService = accountantFeeService;
    }

    [HttpGet("fees/overview")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AccountantFeeOverviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOverview(
        [FromQuery] string? academicYear,
        [FromQuery] string? semester,
        [FromQuery] string? status,
        [FromQuery] string? search,
        CancellationToken cancellationToken)
    {
        var result = await _accountantFeeService.GetOverviewAsync(academicYear, semester, status, search, cancellationToken);
        return Ok(result);
    }

    [HttpGet("fees/categories")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(List<AccountantFeeCategoryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCategories(CancellationToken cancellationToken)
    {
        var result = await _accountantFeeService.GetCategoriesAsync(cancellationToken);
        return Ok(result);
    }

    [HttpGet("fees/plans")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(List<AccountantFeePlanDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPlans(CancellationToken cancellationToken)
    {
        var result = await _accountantFeeService.GetFeePlansAsync(cancellationToken);
        return Ok(result);
    }

    [HttpPost("fees/plans")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AccountantFeePlanDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> CreatePlan(
        [FromBody] CreateFeePlanInput input,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(input.Title) || input.StandardAmount <= 0)
        {
            return BadRequest(new { message = "Vui lòng nhập tên khoản thu và mức thu hợp lệ." });
        }

        var result = await _accountantFeeService.CreateFeePlanAsync(input, cancellationToken);
        return Ok(result);
    }

    [HttpPost("fees/records/{id:guid}/manual-pay")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AccountantStudentFeeRecordDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ConfirmManualPayment(
        Guid id,
        [FromBody] ManualCashPaymentInput input,
        CancellationToken cancellationToken)
    {
        var result = await _accountantFeeService.ConfirmManualPaymentAsync(id, input, cancellationToken);
        if (result == null) return NotFound(new { message = "Không tìm thấy bản ghi công nợ." });
        return Ok(result);
    }

    [HttpGet("fees/exemptions")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(List<StudentFeeExemptionRequestDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAllExemptions(
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        var result = await _accountantFeeService.GetAllExemptionsAsync(status, cancellationToken);
        return Ok(result);
    }

    [HttpPost("fees/exemptions/{id:guid}/review")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ReviewExemption(
        Guid id,
        [FromBody] ReviewFeeExemptionRequestInput input,
        CancellationToken cancellationToken)
    {
        var ok = await _accountantFeeService.ReviewExemptionAsync(id, input, cancellationToken);
        if (!ok) return NotFound(new { message = "Không tìm thấy hồ sơ miễn giảm." });
        return Ok(new
        {
            success = true,
            message = input.Approve
                ? "Đã phê duyệt hồ sơ miễn giảm và tự động cấn trừ công nợ."
                : "Đã từ chối hồ sơ miễn giảm."
        });
    }

    [HttpGet("fees/export")]
    [AllowAnonymous]
    public async Task<IActionResult> ExportOverviewCsv(
        [FromQuery] string? academicYear,
        [FromQuery] string? semester,
        [FromQuery] string? status,
        [FromQuery] string? search,
        CancellationToken cancellationToken)
    {
        var bytes = await _accountantFeeService.ExportOverviewCsvAsync(academicYear, semester, status, search, cancellationToken);
        var fileName = $"Bao_cao_cong_no_SOMS_{DateTime.Now:yyyyMMdd_HHmm}.csv";
        return File(bytes, "text/csv; charset=utf-8", fileName);
    }

    [HttpPost("fees/send-reminders")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(FeeReminderResultDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> SendReminders(CancellationToken cancellationToken)
    {
        var result = await _accountantFeeService.SendFeeRemindersAsync(cancellationToken);
        return Ok(result);
    }
}
