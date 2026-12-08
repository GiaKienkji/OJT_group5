using SOMS.Application.Modules.AccountantPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.DTOs;

namespace SOMS.Application.Modules.AccountantPortal.Interfaces;

public interface IAccountantFeeService
{
    Task<AccountantFeeOverviewDto> GetOverviewAsync(string? academicYear, string? semester, string? status, string? search, CancellationToken ct = default);
    Task<List<AccountantFeeCategoryDto>> GetCategoriesAsync(CancellationToken ct = default);
    Task<List<AccountantFeePlanDto>> GetFeePlansAsync(CancellationToken ct = default);
    Task<AccountantFeePlanDto> CreateFeePlanAsync(CreateFeePlanInput input, CancellationToken ct = default);
    Task<AccountantStudentFeeRecordDto?> ConfirmManualPaymentAsync(Guid feeRecordId, ManualCashPaymentInput input, CancellationToken ct = default);
    Task<List<StudentFeeExemptionRequestDto>> GetAllExemptionsAsync(string? status, CancellationToken ct = default);
    Task<bool> ReviewExemptionAsync(Guid requestId, ReviewFeeExemptionRequestInput input, CancellationToken ct = default);
    Task<byte[]> ExportOverviewCsvAsync(string? academicYear, string? semester, string? status, string? search, CancellationToken ct = default);
    Task<FeeReminderResultDto> SendFeeRemindersAsync(CancellationToken ct = default);
}
