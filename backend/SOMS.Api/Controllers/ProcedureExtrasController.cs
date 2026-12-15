using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/procedures")]
public sealed class ProcedureExtrasController(
    SomsDbContext db) : ControllerBase
{
    private static volatile bool _tablesReady;
    private static readonly SemaphoreSlim _initLock = new(1, 1);

    private bool TryGetUserId(out Guid userId)
    {
        userId = Guid.Empty;
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return User.Identity?.IsAuthenticated == true && Guid.TryParse(raw, out userId);
    }

    private string GetDisplayName(string fallback)
        => User.FindFirstValue("full_name")
           ?? User.FindFirstValue(ClaimTypes.Name)
           ?? fallback;

    private static void AddParam(IDbCommand cmd, string name, object? value)
    {
        var p = cmd.CreateParameter();
        p.ParameterName = name;
        p.Value = value ?? DBNull.Value;
        cmd.Parameters.Add(p);
    }

    private async Task EnsureTablesAsync(CancellationToken ct)
    {
        if (_tablesReady) return;
        await _initLock.WaitAsync(ct);
        try
        {
            if (_tablesReady) return;
            var conn = db.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.procedure_supplements (
                    id UUID PRIMARY KEY,
                    procedure_key TEXT NOT NULL,
                    student_user_id UUID NOT NULL,
                    author_name TEXT NOT NULL DEFAULT '',
                    note TEXT NOT NULL,
                    attachment_file_name TEXT NULL,
                    attachment_url TEXT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );
                CREATE INDEX IF NOT EXISTS idx_proc_supplements_key
                    ON public.procedure_supplements (procedure_key, created_at DESC);

                CREATE TABLE IF NOT EXISTS public.procedure_parent_confirmations (
                    procedure_key TEXT PRIMARY KEY,
                    parent_user_id UUID NOT NULL,
                    parent_name TEXT NOT NULL DEFAULT 'Phụ huynh',
                    confirmed_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );";
            await cmd.ExecuteNonQueryAsync(ct);
            _tablesReady = true;
        }
        finally
        {
            _initLock.Release();
        }
    }

    // =========================================================================
    // 1. SUPPLEMENTS (Bổ sung minh chứng / ghi chú lưu thật vào DB)
    // =========================================================================

    [HttpGet("{procedureKey}/supplements")]
    public async Task<IActionResult> GetSupplements(string procedureKey, CancellationToken ct)
    {
        if (!TryGetUserId(out _)) return Unauthorized();
        await EnsureTablesAsync(ct);

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var list = new List<object>();
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            SELECT id, note, attachment_file_name, attachment_url, author_name, created_at
            FROM public.procedure_supplements
            WHERE procedure_key = @key
            ORDER BY created_at DESC;";
        AddParam(cmd, "key", procedureKey.Trim());
        await using var rdr = await cmd.ExecuteReaderAsync(ct);
        while (await rdr.ReadAsync(ct))
        {
            list.Add(new
            {
                id = rdr.GetGuid(0).ToString(),
                note = rdr.GetString(1),
                fileName = rdr.IsDBNull(2) ? null : rdr.GetString(2),
                fileUrl = rdr.IsDBNull(3) ? null : rdr.GetString(3),
                authorName = rdr.IsDBNull(4) ? "" : rdr.GetString(4),
                createdAt = rdr.GetDateTime(5).ToString("dd/MM/yyyy HH:mm")
            });
        }
        return Ok(list);
    }

    [HttpPost("{procedureKey}/supplements")]
    [Authorize(Roles = "student,parent,system_admin")]
    public async Task<IActionResult> AddSupplement(
        string procedureKey,
        [FromBody] AddProcedureSupplementInput input,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (string.IsNullOrWhiteSpace(input.Note) && string.IsNullOrWhiteSpace(input.FileName))
            return BadRequest(new { error = "Vui lòng nhập nội dung hoặc đính kèm tệp bổ sung." });

        await EnsureTablesAsync(ct);
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var id = Guid.NewGuid();
        var note = string.IsNullOrWhiteSpace(input.Note) ? "Đính kèm tài liệu minh chứng bổ sung" : input.Note.Trim();
        var author = GetDisplayName("Học sinh");

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.procedure_supplements
                (id, procedure_key, student_user_id, author_name, note, attachment_file_name, attachment_url, created_at)
            VALUES
                (@id, @key, @uid, @author, @note, @fname, @furl, now());";
        AddParam(cmd, "id", id);
        AddParam(cmd, "key", procedureKey.Trim());
        AddParam(cmd, "uid", userId);
        AddParam(cmd, "author", author);
        AddParam(cmd, "note", note);
        AddParam(cmd, "fname", string.IsNullOrWhiteSpace(input.FileName) ? null : input.FileName.Trim());
        AddParam(cmd, "furl", string.IsNullOrWhiteSpace(input.FileUrl) ? null : input.FileUrl.Trim());
        await cmd.ExecuteNonQueryAsync(ct);

        return Ok(new
        {
            id = id.ToString(),
            note,
            fileName = input.FileName?.Trim(),
            fileUrl = input.FileUrl?.Trim(),
            authorName = author,
            createdAt = DateTime.Now.ToString("dd/MM/yyyy HH:mm")
        });
    }

    // =========================================================================
    // 2. PARENT CONFIRMATIONS (Xác nhận phụ huynh lưu thật vào DB)
    // =========================================================================

    [HttpGet("parent-confirmations")]
    public async Task<IActionResult> GetParentConfirmations(CancellationToken ct)
    {
        if (!TryGetUserId(out _)) return Unauthorized();
        await EnsureTablesAsync(ct);

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var map = new Dictionary<string, object>(StringComparer.OrdinalIgnoreCase);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = "SELECT procedure_key, parent_name, confirmed_at FROM public.procedure_parent_confirmations;";
        await using var rdr = await cmd.ExecuteReaderAsync(ct);
        while (await rdr.ReadAsync(ct))
        {
            map[rdr.GetString(0)] = new
            {
                parentName = rdr.GetString(1),
                confirmedAt = rdr.GetDateTime(2).ToString("dd/MM/yyyy HH:mm")
            };
        }
        return Ok(map);
    }

    [HttpPost("{procedureKey}/parent-confirm")]
    [Authorize(Roles = "parent,system_admin")]
    public async Task<IActionResult> ConfirmByParent(string procedureKey, CancellationToken ct)
    {
        if (!TryGetUserId(out var parentId)) return Unauthorized();
        await EnsureTablesAsync(ct);

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var parentName = GetDisplayName("Phụ huynh");
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.procedure_parent_confirmations (procedure_key, parent_user_id, parent_name, confirmed_at)
            VALUES (@key, @pid, @pname, now())
            ON CONFLICT (procedure_key) DO UPDATE SET
                parent_user_id = EXCLUDED.parent_user_id,
                parent_name = EXCLUDED.parent_name,
                confirmed_at = now();";
        AddParam(cmd, "key", procedureKey.Trim());
        AddParam(cmd, "pid", parentId);
        AddParam(cmd, "pname", parentName);
        await cmd.ExecuteNonQueryAsync(ct);

        return Ok(new { procedureKey, parentName, confirmedAt = DateTime.Now.ToString("dd/MM/yyyy HH:mm") });
    }

    // =========================================================================
    // 3. UNIFIED CANCEL FOR ALL 5 PROCEDURE CATEGORIES (khi đang chờ duyệt)
    // =========================================================================

    [HttpDelete("{category}/{rawId}")]
    [Authorize(Roles = "student,system_admin")]
    public async Task<IActionResult> CancelProcedure(string category, string rawId, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();

        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var cat = category.Trim().ToLowerInvariant();
        int affected = 0;

        if (cat == "document")
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                DELETE FROM public.student_document_requests
                WHERE id = @id AND student_id = @uid;";
            AddParam(cmd, "id", rawId.Trim());
            AddParam(cmd, "uid", userId);
            affected = await cmd.ExecuteNonQueryAsync(ct);
        }
        else if (cat == "leave")
        {
            if (Guid.TryParse(rawId, out var leaveGuid))
            {
                await using var cmd = conn.CreateCommand();
                cmd.CommandText = @"
                    DELETE FROM public.student_leave_requests
                    WHERE id = @id AND student_id = @uid AND LOWER(status) = 'pending';";
                AddParam(cmd, "id", leaveGuid);
                AddParam(cmd, "uid", userId);
                affected = await cmd.ExecuteNonQueryAsync(ct);
            }
            if (affected == 0)
            {
                await using var cmd2 = conn.CreateCommand();
                cmd2.CommandText = @"
                    DELETE FROM public.student_leave_requests
                    WHERE id::text = @id AND student_id = @uid AND LOWER(status) = 'pending';";
                AddParam(cmd2, "id", rawId.Trim());
                AddParam(cmd2, "uid", userId);
                affected = await cmd2.ExecuteNonQueryAsync(ct);
            }
        }
        else if (cat == "fee")
        {
            if (!Guid.TryParse(rawId, out var feeGuid))
                return BadRequest(new { error = "Mã hồ sơ miễn giảm không hợp lệ." });

            var entity = await db.StudentFeeExemptionRequests
                .FirstOrDefaultAsync(r => r.Id == feeGuid && r.StudentId == userId && r.Status == "pending", ct);
            if (entity != null)
            {
                db.StudentFeeExemptionRequests.Remove(entity);
                await db.SaveChangesAsync(ct);
                affected = 1;
            }
        }
        else if (cat == "exam")
        {
            if (!Guid.TryParse(rawId, out var examGuid))
                return BadRequest(new { error = "Mã đơn hoãn thi không hợp lệ." });

            var entity = await db.StudentExamPostponements
                .FirstOrDefaultAsync(p => p.Id == examGuid && p.StudentId == userId && p.Status == "pending", ct);
            if (entity != null)
            {
                db.StudentExamPostponements.Remove(entity);
                await db.SaveChangesAsync(ct);
                affected = 1;
            }
        }
        else if (cat == "grade")
        {
            if (!Guid.TryParse(rawId, out var gradeGuid))
                return BadRequest(new { error = "Mã đơn phúc khảo không hợp lệ." });

            var entity = await db.StudentGradeDisputes
                .FirstOrDefaultAsync(d => d.Id == gradeGuid && d.StudentId == userId && (d.Status == "pending" || d.Status == "reviewing"), ct);
            if (entity != null)
            {
                db.StudentGradeDisputes.Remove(entity);
                await db.SaveChangesAsync(ct);
                affected = 1;
            }
        }
        else
        {
            return BadRequest(new { error = "Loại hồ sơ không hỗ trợ hủy trực tuyến." });
        }

        if (affected == 0)
            return BadRequest(new { error = "Không thể hủy hồ sơ (hồ sơ không tồn tại hoặc đã được xử lý)." });

        return Ok(new { success = true, message = "Đã hủy hồ sơ thành công." });
    }

    public sealed record AddProcedureSupplementInput(string? Note, string? FileName, string? FileUrl);
}
