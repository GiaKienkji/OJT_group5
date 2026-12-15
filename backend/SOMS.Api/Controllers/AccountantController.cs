using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SOMS.Api.Authorization;
using SOMS.Application.Common.Security;
using SOMS.Application.Modules.AccountantPortal.DTOs;
using SOMS.Application.Modules.AccountantPortal.Interfaces;
using SOMS.Application.Modules.StudentPortal.DTOs;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/accountant")]
public class AccountantController : Tv4Controller
{
    private readonly IAccountantFeeService _accountantFeeService;

    public AccountantController(IAccountantFeeService accountantFeeService)
    {
        _accountantFeeService = accountantFeeService;
    }

    [HttpGet("fees/overview")]
    [RequirePermission(PermissionCodes.DebtsTrack, PermissionCodes.FinanceManage)]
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
    [RequirePermission(PermissionCodes.FeeCampaignsManage, PermissionCodes.FeeCategoriesManage, PermissionCodes.FinanceManage)]
    [ProducesResponseType(typeof(List<AccountantFeeCategoryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCategories(CancellationToken cancellationToken)
    {
        var result = await _accountantFeeService.GetCategoriesAsync(cancellationToken);
        return Ok(result);
    }

    [HttpGet("fees/plans")]
    [RequirePermission(PermissionCodes.FeeCampaignsManage, PermissionCodes.FinanceManage)]
    [ProducesResponseType(typeof(List<AccountantFeePlanDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPlans(CancellationToken cancellationToken)
    {
        var result = await _accountantFeeService.GetFeePlansAsync(cancellationToken);
        return Ok(result);
    }

    [HttpPost("fees/plans")]
    [RequirePermission(PermissionCodes.FeeCampaignsManage)]
    [ProducesResponseType(typeof(AccountantFeePlanDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> CreatePlan(
        [FromBody] CreateFeePlanInput input,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(input.Title) || input.StandardAmount <= 0)
        {
            return BadRequest(new { message = "Vui lòng nhập tên khoản thu và mức thu hợp lệ." });
        }

        return await Execute(async () => await _accountantFeeService.CreateFeePlanAsync(input, cancellationToken));
    }

    [HttpPost("fees/records/{id:guid}/manual-pay")]
    [RequirePermission(PermissionCodes.PaymentsRecord)]
    [ProducesResponseType(typeof(AccountantStudentFeeRecordDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ConfirmManualPayment(
        Guid id,
        [FromBody] ManualCashPaymentInput input,
        CancellationToken cancellationToken)
    {
        return await Execute(async () => await _accountantFeeService.ConfirmManualPaymentAsync(id, input, cancellationToken)
            ?? throw new KeyNotFoundException("Không tìm thấy bản ghi công nợ."));
    }

    [HttpGet("fees/exemptions")]
    [RequirePermission(PermissionCodes.FinanceManage, PermissionCodes.WorkflowApprove)]
    [ProducesResponseType(typeof(List<StudentFeeExemptionRequestDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAllExemptions(
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        var result = await _accountantFeeService.GetAllExemptionsAsync(status, cancellationToken);
        return Ok(result);
    }

    [HttpPost("fees/exemptions/{id:guid}/review")]
    [RequirePermission(PermissionCodes.WorkflowApprove, PermissionCodes.FinanceManage)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ReviewExemption(
        Guid id,
        [FromBody] ReviewFeeExemptionRequestInput input,
        CancellationToken cancellationToken)
    {
        return await Execute(async () =>
        {
            if (!await _accountantFeeService.ReviewExemptionAsync(id, input, cancellationToken))
                throw new KeyNotFoundException("Không tìm thấy hồ sơ miễn giảm.");
            return new
            {
                success = true,
                message = input.Approve ? "Đã phê duyệt hồ sơ." : "Đã từ chối hồ sơ miễn giảm."
            };
        });
    }

    [HttpGet("fees/export")]
    [RequirePermission(PermissionCodes.DebtsTrack, PermissionCodes.FinanceManage)]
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
    [RequirePermission(PermissionCodes.DebtsTrack)]
    [ProducesResponseType(typeof(FeeReminderResultDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> SendReminders(CancellationToken cancellationToken)
    {
        var result = await _accountantFeeService.SendFeeRemindersAsync(cancellationToken);
        return Ok(result);
    }
}
