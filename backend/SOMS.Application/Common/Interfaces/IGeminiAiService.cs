using SOMS.Application.Modules.StudentPortal.DTOs;

namespace SOMS.Application.Common.Interfaces;

public interface IGeminiAiService
{
    bool IsConfigured { get; }

    Task<AiAssistantResponseDto?> GenerateStudentAssistantReplyAsync(
        string message,
        List<AiChatHistoryItemDto>? history,
        string studentContextSummary,
        CancellationToken ct = default);
}
