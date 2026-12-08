using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public class StudentTimetableNoteService : IStudentTimetableNoteService
{
    private readonly SomsDbContext _dbContext;
    private readonly ILogger<StudentTimetableNoteService> _logger;
    private static bool _tablesEnsured = false;
    private static readonly object _syncLock = new();

    public StudentTimetableNoteService(SomsDbContext dbContext, ILogger<StudentTimetableNoteService> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    private async Task EnsureTablesExistAsync(CancellationToken ct)
    {
        if (_tablesEnsured) return;

        lock (_syncLock)
        {
            if (_tablesEnsured) return;
        }

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_timetable_notes (
                    id UUID PRIMARY KEY,
                    student_id UUID NOT NULL,
                    timetable_entry_id UUID NULL,
                    note_title VARCHAR(255) NOT NULL,
                    content TEXT NULL,
                    subject_name VARCHAR(100) NULL,
                    weekday INT NULL,
                    period_no INT NULL,
                    session VARCHAR(20) NULL,
                    lesson_date DATE NULL,
                    reminder_at TIMESTAMPTZ NULL,
                    status VARCHAR(50) NOT NULL DEFAULT 'pending',
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.student_timetable_note_items (
                    id UUID PRIMARY KEY,
                    note_id UUID NOT NULL REFERENCES public.student_timetable_notes(id) ON DELETE CASCADE,
                    content VARCHAR(500) NOT NULL,
                    is_completed BOOLEAN NOT NULL DEFAULT false,
                    order_index INT NOT NULL DEFAULT 0,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE INDEX IF NOT EXISTS idx_stn_student_id ON public.student_timetable_notes (student_id);
                CREATE INDEX IF NOT EXISTS idx_stn_timetable_entry ON public.student_timetable_notes (timetable_entry_id);
                CREATE INDEX IF NOT EXISTS idx_stn_reminder_at ON public.student_timetable_notes (reminder_at);
                CREATE INDEX IF NOT EXISTS idx_stn_weekday_period ON public.student_timetable_notes (student_id, weekday, period_no);
                CREATE INDEX IF NOT EXISTS idx_stni_note_id ON public.student_timetable_note_items (note_id);

                ALTER TABLE IF EXISTS public.student_timetable_notes DISABLE ROW LEVEL SECURITY;
                ALTER TABLE IF EXISTS public.student_timetable_note_items DISABLE ROW LEVEL SECURITY;
            ";
            await cmd.ExecuteNonQueryAsync(ct);

            lock (_syncLock)
            {
                _tablesEnsured = true;
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to initialize student_timetable_notes tables.");
            throw;
        }
    }

    private async Task<Guid> ResolveStudentIdAsync(Guid userId, CancellationToken ct)
    {
        await EnsureTablesExistAsync(ct);

        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = "SELECT id FROM public.students WHERE user_id = @uId LIMIT 1;";
        var p = cmd.CreateParameter(); p.ParameterName = "uId"; p.Value = userId; cmd.Parameters.Add(p);

        var res = await cmd.ExecuteScalarAsync(ct);
        if (res != null && res != DBNull.Value && Guid.TryParse(res.ToString(), out var sId))
        {
            return sId;
        }

        // If not found in students table, fallback to userId as deterministic student identifier
        return userId;
    }

    private static StudentTimetableNoteDto MapToDto(StudentTimetableNote note)
    {
        var items = note.Items.OrderBy(i => i.OrderIndex).ThenBy(i => i.CreatedAt).Select(i => new StudentTimetableNoteItemDto
        {
            Id = i.Id,
            NoteId = i.NoteId,
            Content = i.Content,
            IsCompleted = i.IsCompleted,
            OrderIndex = i.OrderIndex,
            CreatedAt = i.CreatedAt,
            UpdatedAt = i.UpdatedAt
        }).ToList();

        var completedCount = items.Count(i => i.IsCompleted);

        return new StudentTimetableNoteDto
        {
            Id = note.Id,
            StudentId = note.StudentId,
            TimetableEntryId = note.TimetableEntryId,
            NoteTitle = note.NoteTitle,
            Content = note.Content,
            SubjectName = note.SubjectName,
            Weekday = note.Weekday,
            PeriodNo = note.PeriodNo,
            Session = note.Session,
            LessonDate = note.LessonDate,
            ReminderAt = note.ReminderAt,
            Status = note.Status,
            CreatedAt = note.CreatedAt,
            UpdatedAt = note.UpdatedAt,
            Items = items,
            CompletedItemsCount = completedCount,
            TotalItemsCount = items.Count
        };
    }

    private static void RecalculateNoteStatus(StudentTimetableNote note)
    {
        if (note.Items == null || note.Items.Count == 0) return;

        var total = note.Items.Count;
        var completed = note.Items.Count(i => i.IsCompleted);

        if (completed == total)
        {
            note.Status = "completed";
        }
        else if (completed > 0)
        {
            note.Status = "in_progress";
        }
        else
        {
            note.Status = "pending";
        }
    }

    public async Task<List<StudentTimetableNoteDto>> GetNotesAsync(
        Guid userId,
        string? subject = null,
        DateTime? date = null,
        int? weekday = null,
        string? status = null,
        CancellationToken ct = default)
    {
        var studentId = await ResolveStudentIdAsync(userId, ct);

        var query = _dbContext.StudentTimetableNotes
            .AsNoTracking()
            .Include(n => n.Items)
            .Where(n => n.StudentId == studentId);

        if (!string.IsNullOrWhiteSpace(subject))
        {
            var lowerSub = subject.Trim().ToLower();
            query = query.Where(n => n.SubjectName != null && n.SubjectName.ToLower().Contains(lowerSub));
        }

        if (date.HasValue)
        {
            var targetDate = date.Value.Date;
            query = query.Where(n => n.LessonDate != null && n.LessonDate.Value.Date == targetDate);
        }

        if (weekday.HasValue)
        {
            query = query.Where(n => n.Weekday == weekday.Value);
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            var lowerStatus = status.Trim().ToLower();
            query = query.Where(n => n.Status.ToLower() == lowerStatus);
        }

        var notes = await query
            .OrderByDescending(n => n.CreatedAt)
            .ToListAsync(ct);

        return notes.Select(MapToDto).ToList();
    }

    public async Task<List<StudentTimetableNoteDto>> GetNotesByPeriodAsync(
        Guid userId,
        int weekday,
        int periodNo,
        string? session = null,
        DateTime? date = null,
        CancellationToken ct = default)
    {
        var studentId = await ResolveStudentIdAsync(userId, ct);

        var query = _dbContext.StudentTimetableNotes
            .AsNoTracking()
            .Include(n => n.Items)
            .Where(n => n.StudentId == studentId && n.Weekday == weekday && n.PeriodNo == periodNo);

        if (!string.IsNullOrWhiteSpace(session))
        {
            var s = session.Trim().ToLower();
            query = query.Where(n => n.Session != null && n.Session.ToLower() == s);
        }

        if (date.HasValue)
        {
            var d = date.Value.Date;
            query = query.Where(n => n.LessonDate == null || n.LessonDate.Value.Date == d);
        }

        var notes = await query
            .OrderByDescending(n => n.CreatedAt)
            .ToListAsync(ct);

        return notes.Select(MapToDto).ToList();
    }

    public async Task<StudentTimetableNoteDto?> GetNoteByIdAsync(
        Guid userId,
        Guid noteId,
        CancellationToken ct = default)
    {
        var studentId = await ResolveStudentIdAsync(userId, ct);

        var note = await _dbContext.StudentTimetableNotes
            .AsNoTracking()
            .Include(n => n.Items)
            .FirstOrDefaultAsync(n => n.Id == noteId && n.StudentId == studentId, ct);

        return note == null ? null : MapToDto(note);
    }

    public async Task<StudentTimetableNoteDto> CreateNoteAsync(
        Guid userId,
        CreateStudentTimetableNoteRequest request,
        CancellationToken ct = default)
    {
        var studentId = await ResolveStudentIdAsync(userId, ct);

        var note = new StudentTimetableNote
        {
            Id = Guid.NewGuid(),
            StudentId = studentId,
            TimetableEntryId = request.TimetableEntryId,
            NoteTitle = request.NoteTitle.Trim(),
            Content = request.Content?.Trim(),
            SubjectName = request.SubjectName?.Trim(),
            Weekday = request.Weekday,
            PeriodNo = request.PeriodNo,
            Session = request.Session?.Trim().ToLower(),
            LessonDate = request.LessonDate?.Date,
            ReminderAt = request.ReminderAt,
            Status = !string.IsNullOrWhiteSpace(request.Status) ? request.Status.Trim().ToLower() : "pending",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        if (request.Items != null && request.Items.Count > 0)
        {
            var order = 0;
            foreach (var itemText in request.Items)
            {
                if (string.IsNullOrWhiteSpace(itemText)) continue;
                note.Items.Add(new StudentTimetableNoteItem
                {
                    Id = Guid.NewGuid(),
                    NoteId = note.Id,
                    Content = itemText.Trim(),
                    IsCompleted = false,
                    OrderIndex = order++,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                });
            }
        }

        _dbContext.StudentTimetableNotes.Add(note);
        await _dbContext.SaveChangesAsync(ct);

        return MapToDto(note);
    }

    public async Task<StudentTimetableNoteDto?> UpdateNoteAsync(
        Guid userId,
        Guid noteId,
        UpdateStudentTimetableNoteRequest request,
        CancellationToken ct = default)
    {
        var studentId = await ResolveStudentIdAsync(userId, ct);

        var note = await _dbContext.StudentTimetableNotes
            .Include(n => n.Items)
            .FirstOrDefaultAsync(n => n.Id == noteId && n.StudentId == studentId, ct);

        if (note == null) return null;

        if (request.NoteTitle != null) note.NoteTitle = request.NoteTitle.Trim();
        if (request.Content != null) note.Content = request.Content.Trim();
        if (request.SubjectName != null) note.SubjectName = request.SubjectName.Trim();
        if (request.Weekday.HasValue) note.Weekday = request.Weekday.Value;
        if (request.PeriodNo.HasValue) note.PeriodNo = request.PeriodNo.Value;
        if (request.Session != null) note.Session = request.Session.Trim().ToLower();
        if (request.LessonDate.HasValue) note.LessonDate = request.LessonDate.Value.Date;
        if (request.ReminderAt.HasValue) note.ReminderAt = request.ReminderAt.Value;
        if (!string.IsNullOrWhiteSpace(request.Status)) note.Status = request.Status.Trim().ToLower();

        note.UpdatedAt = DateTime.UtcNow;

        try
        {
            await _dbContext.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "EF Core SaveChanges failed for UpdateNoteAsync. Falling back to direct database command.");
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                UPDATE public.student_timetable_notes
                SET note_title = @title, content = @content, subject_name = @subj,
                    weekday = @w, period_no = @p, session = @sess,
                    lesson_date = @ldate, reminder_at = @rem, status = @st, updated_at = @now
                WHERE id = @id;
            ";
            var p1 = cmd.CreateParameter(); p1.ParameterName = "title"; p1.Value = note.NoteTitle; cmd.Parameters.Add(p1);
            var p2 = cmd.CreateParameter(); p2.ParameterName = "content"; p2.Value = (object?)note.Content ?? DBNull.Value; cmd.Parameters.Add(p2);
            var p3 = cmd.CreateParameter(); p3.ParameterName = "subj"; p3.Value = (object?)note.SubjectName ?? DBNull.Value; cmd.Parameters.Add(p3);
            var p4 = cmd.CreateParameter(); p4.ParameterName = "w"; p4.Value = (object?)note.Weekday ?? DBNull.Value; cmd.Parameters.Add(p4);
            var p5 = cmd.CreateParameter(); p5.ParameterName = "p"; p5.Value = (object?)note.PeriodNo ?? DBNull.Value; cmd.Parameters.Add(p5);
            var p6 = cmd.CreateParameter(); p6.ParameterName = "sess"; p6.Value = (object?)note.Session ?? DBNull.Value; cmd.Parameters.Add(p6);
            var p7 = cmd.CreateParameter(); p7.ParameterName = "ldate"; p7.Value = (object?)note.LessonDate ?? DBNull.Value; cmd.Parameters.Add(p7);
            var p8 = cmd.CreateParameter(); p8.ParameterName = "rem"; p8.Value = (object?)note.ReminderAt ?? DBNull.Value; cmd.Parameters.Add(p8);
            var p9 = cmd.CreateParameter(); p9.ParameterName = "st"; p9.Value = note.Status; cmd.Parameters.Add(p9);
            var p10 = cmd.CreateParameter(); p10.ParameterName = "now"; p10.Value = note.UpdatedAt; cmd.Parameters.Add(p10);
            var p11 = cmd.CreateParameter(); p11.ParameterName = "id"; p11.Value = note.Id; cmd.Parameters.Add(p11);

            await cmd.ExecuteNonQueryAsync(ct);
        }

        return MapToDto(note);
    }

    public async Task<StudentTimetableNoteDto?> UpdateNoteStatusAsync(
        Guid userId,
        Guid noteId,
        string status,
        CancellationToken ct = default)
    {
        var studentId = await ResolveStudentIdAsync(userId, ct);

        var note = await _dbContext.StudentTimetableNotes
            .Include(n => n.Items)
            .FirstOrDefaultAsync(n => n.Id == noteId && n.StudentId == studentId, ct);

        if (note == null) return null;

        var cleanStatus = string.IsNullOrWhiteSpace(status) ? "pending" : status.Trim().ToLower();
        note.Status = cleanStatus;
        note.UpdatedAt = DateTime.UtcNow;

        if (cleanStatus == "completed" && note.Items != null && note.Items.Count > 0)
        {
            foreach (var item in note.Items)
            {
                item.IsCompleted = true;
                item.UpdatedAt = DateTime.UtcNow;
            }
        }
        else if (cleanStatus == "pending" && note.Items != null && note.Items.Count > 0)
        {
            if (note.Items.All(i => i.IsCompleted))
            {
                foreach (var item in note.Items)
                {
                    item.IsCompleted = false;
                    item.UpdatedAt = DateTime.UtcNow;
                }
            }
        }

        try
        {
            await _dbContext.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "EF Core SaveChanges failed for UpdateNoteStatusAsync. Falling back to direct database command.");
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            var now = DateTime.UtcNow;
            cmd.CommandText = @"
                UPDATE public.student_timetable_notes
                SET status = @st, updated_at = @now
                WHERE id = @id;
            ";
            if (cleanStatus == "completed")
            {
                cmd.CommandText += @"
                    UPDATE public.student_timetable_note_items
                    SET is_completed = true, updated_at = @now
                    WHERE note_id = @id;
                ";
            }
            else if (cleanStatus == "pending")
            {
                cmd.CommandText += @"
                    UPDATE public.student_timetable_note_items
                    SET is_completed = false, updated_at = @now
                    WHERE note_id = @id;
                ";
            }

            var p1 = cmd.CreateParameter(); p1.ParameterName = "st"; p1.Value = cleanStatus; cmd.Parameters.Add(p1);
            var p2 = cmd.CreateParameter(); p2.ParameterName = "now"; p2.Value = now; cmd.Parameters.Add(p2);
            var p3 = cmd.CreateParameter(); p3.ParameterName = "id"; p3.Value = note.Id; cmd.Parameters.Add(p3);

            await cmd.ExecuteNonQueryAsync(ct);
        }

        return MapToDto(note);
    }

    public async Task<bool> DeleteNoteAsync(
        Guid userId,
        Guid noteId,
        CancellationToken ct = default)
    {
        var studentId = await ResolveStudentIdAsync(userId, ct);

        var note = await _dbContext.StudentTimetableNotes
            .FirstOrDefaultAsync(n => n.Id == noteId && n.StudentId == studentId, ct);

        if (note == null) return false;

        _dbContext.StudentTimetableNotes.Remove(note);
        await _dbContext.SaveChangesAsync(ct);
        return true;
    }

    public async Task<StudentTimetableNoteItemDto?> AddChecklistItemAsync(
        Guid userId,
        Guid noteId,
        CreateNoteItemRequest request,
        CancellationToken ct = default)
    {
        var studentId = await ResolveStudentIdAsync(userId, ct);

        var note = await _dbContext.StudentTimetableNotes
            .Include(n => n.Items)
            .FirstOrDefaultAsync(n => n.Id == noteId && n.StudentId == studentId, ct);

        if (note == null) return null;

        var maxOrder = note.Items.Count > 0 ? note.Items.Max(i => i.OrderIndex) + 1 : 0;
        var itemId = Guid.NewGuid();
        var now = DateTime.UtcNow;
        var order = request.OrderIndex ?? maxOrder;
        var content = request.Content.Trim();

        try
        {
            var item = new StudentTimetableNoteItem
            {
                Id = itemId,
                NoteId = note.Id,
                Content = content,
                IsCompleted = false,
                OrderIndex = order,
                CreatedAt = now,
                UpdatedAt = now
            };

            note.Items.Add(item);
            RecalculateNoteStatus(note);
            note.UpdatedAt = now;

            await _dbContext.SaveChangesAsync(ct);

            return new StudentTimetableNoteItemDto
            {
                Id = item.Id,
                NoteId = item.NoteId,
                Content = item.Content,
                IsCompleted = item.IsCompleted,
                OrderIndex = item.OrderIndex,
                CreatedAt = item.CreatedAt,
                UpdatedAt = item.UpdatedAt
            };
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "EF Core SaveChanges failed for AddChecklistItemAsync. Falling back to direct database command.");

            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_timetable_note_items (id, note_id, content, is_completed, order_index, created_at, updated_at)
                VALUES (@id, @nId, @content, false, @order, @now, @now);
                UPDATE public.student_timetable_notes SET updated_at = @now WHERE id = @nId;
            ";
            var p1 = cmd.CreateParameter(); p1.ParameterName = "id"; p1.Value = itemId; cmd.Parameters.Add(p1);
            var p2 = cmd.CreateParameter(); p2.ParameterName = "nId"; p2.Value = note.Id; cmd.Parameters.Add(p2);
            var p3 = cmd.CreateParameter(); p3.ParameterName = "content"; p3.Value = content; cmd.Parameters.Add(p3);
            var p4 = cmd.CreateParameter(); p4.ParameterName = "order"; p4.Value = order; cmd.Parameters.Add(p4);
            var p5 = cmd.CreateParameter(); p5.ParameterName = "now"; p5.Value = now; cmd.Parameters.Add(p5);

            await cmd.ExecuteNonQueryAsync(ct);

            return new StudentTimetableNoteItemDto
            {
                Id = itemId,
                NoteId = note.Id,
                Content = content,
                IsCompleted = false,
                OrderIndex = order,
                CreatedAt = now,
                UpdatedAt = now
            };
        }
    }

    public async Task<StudentTimetableNoteItemDto?> UpdateChecklistItemAsync(
        Guid userId,
        Guid noteId,
        Guid itemId,
        UpdateNoteItemRequest request,
        CancellationToken ct = default)
    {
        var studentId = await ResolveStudentIdAsync(userId, ct);

        var note = await _dbContext.StudentTimetableNotes
            .Include(n => n.Items)
            .FirstOrDefaultAsync(n => n.Id == noteId && n.StudentId == studentId, ct);

        if (note == null) return null;

        var item = note.Items.FirstOrDefault(i => i.Id == itemId);
        if (item == null) return null;

        if (request.Content != null) item.Content = request.Content.Trim();
        if (request.IsCompleted.HasValue) item.IsCompleted = request.IsCompleted.Value;
        if (request.OrderIndex.HasValue) item.OrderIndex = request.OrderIndex.Value;

        item.UpdatedAt = DateTime.UtcNow;
        RecalculateNoteStatus(note);
        note.UpdatedAt = DateTime.UtcNow;

        try
        {
            await _dbContext.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "EF Core SaveChanges failed for UpdateChecklistItemAsync. Falling back to direct database command.");

            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                UPDATE public.student_timetable_note_items 
                SET content = @c, is_completed = @isComp, order_index = @ord, updated_at = @now
                WHERE id = @iId AND note_id = @nId;
                UPDATE public.student_timetable_notes SET status = @st, updated_at = @now WHERE id = @nId;
            ";
            var p1 = cmd.CreateParameter(); p1.ParameterName = "c"; p1.Value = item.Content; cmd.Parameters.Add(p1);
            var p2 = cmd.CreateParameter(); p2.ParameterName = "isComp"; p2.Value = item.IsCompleted; cmd.Parameters.Add(p2);
            var p3 = cmd.CreateParameter(); p3.ParameterName = "ord"; p3.Value = item.OrderIndex; cmd.Parameters.Add(p3);
            var p4 = cmd.CreateParameter(); p4.ParameterName = "now"; p4.Value = DateTime.UtcNow; cmd.Parameters.Add(p4);
            var p5 = cmd.CreateParameter(); p5.ParameterName = "iId"; p5.Value = itemId; cmd.Parameters.Add(p5);
            var p6 = cmd.CreateParameter(); p6.ParameterName = "nId"; p6.Value = note.Id; cmd.Parameters.Add(p6);
            var p7 = cmd.CreateParameter(); p7.ParameterName = "st"; p7.Value = note.Status; cmd.Parameters.Add(p7);

            await cmd.ExecuteNonQueryAsync(ct);
        }

        return new StudentTimetableNoteItemDto
        {
            Id = item.Id,
            NoteId = item.NoteId,
            Content = item.Content,
            IsCompleted = item.IsCompleted,
            OrderIndex = item.OrderIndex,
            CreatedAt = item.CreatedAt,
            UpdatedAt = item.UpdatedAt
        };
    }

    public async Task<bool> DeleteChecklistItemAsync(
        Guid userId,
        Guid noteId,
        Guid itemId,
        CancellationToken ct = default)
    {
        var studentId = await ResolveStudentIdAsync(userId, ct);

        var note = await _dbContext.StudentTimetableNotes
            .Include(n => n.Items)
            .FirstOrDefaultAsync(n => n.Id == noteId && n.StudentId == studentId, ct);

        if (note == null) return false;

        var item = note.Items.FirstOrDefault(i => i.Id == itemId);
        if (item == null) return false;

        note.Items.Remove(item);
        _dbContext.StudentTimetableNoteItems.Remove(item);

        RecalculateNoteStatus(note);
        note.UpdatedAt = DateTime.UtcNow;

        try
        {
            await _dbContext.SaveChangesAsync(ct);
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "EF Core SaveChanges failed for DeleteChecklistItemAsync. Falling back to direct database command.");

            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                DELETE FROM public.student_timetable_note_items WHERE id = @iId AND note_id = @nId;
                UPDATE public.student_timetable_notes SET status = @st, updated_at = @now WHERE id = @nId;
            ";
            var p1 = cmd.CreateParameter(); p1.ParameterName = "iId"; p1.Value = itemId; cmd.Parameters.Add(p1);
            var p2 = cmd.CreateParameter(); p2.ParameterName = "nId"; p2.Value = note.Id; cmd.Parameters.Add(p2);
            var p3 = cmd.CreateParameter(); p3.ParameterName = "now"; p3.Value = DateTime.UtcNow; cmd.Parameters.Add(p3);
            var p4 = cmd.CreateParameter(); p4.ParameterName = "st"; p4.Value = note.Status; cmd.Parameters.Add(p4);

            await cmd.ExecuteNonQueryAsync(ct);
            return true;
        }
    }
}
