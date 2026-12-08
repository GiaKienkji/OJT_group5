using SOMS.Application.Modules.StudentPortal.DTOs;

namespace SOMS.Application.Modules.StudentPortal.Interfaces;

public interface IStudentTimetableNoteService
{
    Task<List<StudentTimetableNoteDto>> GetNotesAsync(
        Guid userId,
        string? subject = null,
        DateTime? date = null,
        int? weekday = null,
        string? status = null,
        CancellationToken ct = default);

    Task<List<StudentTimetableNoteDto>> GetNotesByPeriodAsync(
        Guid userId,
        int weekday,
        int periodNo,
        string? session = null,
        DateTime? date = null,
        CancellationToken ct = default);

    Task<StudentTimetableNoteDto?> GetNoteByIdAsync(
        Guid userId,
        Guid noteId,
        CancellationToken ct = default);

    Task<StudentTimetableNoteDto> CreateNoteAsync(
        Guid userId,
        CreateStudentTimetableNoteRequest request,
        CancellationToken ct = default);

    Task<StudentTimetableNoteDto?> UpdateNoteAsync(
        Guid userId,
        Guid noteId,
        UpdateStudentTimetableNoteRequest request,
        CancellationToken ct = default);

    Task<StudentTimetableNoteDto?> UpdateNoteStatusAsync(
        Guid userId,
        Guid noteId,
        string status,
        CancellationToken ct = default);

    Task<bool> DeleteNoteAsync(
        Guid userId,
        Guid noteId,
        CancellationToken ct = default);

    Task<StudentTimetableNoteItemDto?> AddChecklistItemAsync(
        Guid userId,
        Guid noteId,
        CreateNoteItemRequest request,
        CancellationToken ct = default);

    Task<StudentTimetableNoteItemDto?> UpdateChecklistItemAsync(
        Guid userId,
        Guid noteId,
        Guid itemId,
        UpdateNoteItemRequest request,
        CancellationToken ct = default);

    Task<bool> DeleteChecklistItemAsync(
        Guid userId,
        Guid noteId,
        Guid itemId,
        CancellationToken ct = default);
}
