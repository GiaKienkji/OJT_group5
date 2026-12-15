using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/campus")]
public sealed class CampusLifeController(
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
                CREATE TABLE IF NOT EXISTS public.study_materials (
                    id UUID PRIMARY KEY,
                    title TEXT NOT NULL,
                    subject TEXT NOT NULL,
                    chapter TEXT NOT NULL DEFAULT 'Tài liệu bổ sung',
                    material_type TEXT NOT NULL DEFAULT 'outline',
                    teacher_user_id UUID NULL,
                    teacher_name TEXT NOT NULL,
                    class_name TEXT NOT NULL DEFAULT '11A1',
                    summary TEXT NOT NULL,
                    key_points TEXT NULL,
                    resource_url TEXT NULL,
                    file_size TEXT NOT NULL DEFAULT 'Trực tuyến',
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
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
    // STUDY MATERIALS (Teacher publishes -> Student views & downloads)
    // =========================================================================

    [HttpGet("materials")]
    public async Task<IActionResult> GetStudyMaterials(CancellationToken ct)
    {
        await EnsureTablesAsync(ct);
        var list = new List<object>();
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            SELECT id, title, subject, chapter, material_type, teacher_name, class_name,
                   summary, key_points, resource_url, file_size, created_at
            FROM public.study_materials
            ORDER BY created_at DESC
            LIMIT 100;";
        await using var rdr = await cmd.ExecuteReaderAsync(ct);
        while (await rdr.ReadAsync(ct))
        {
            var rawPoints = rdr.IsDBNull(8) ? "" : rdr.GetString(8);
            var keyPoints = rawPoints
                .Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .ToList();
            if (keyPoints.Count == 0) keyPoints.Add("Tài liệu học tập chính thức do giáo viên bộ môn phát hành.");

            list.Add(new
            {
                id = rdr.GetGuid(0).ToString(),
                title = rdr.GetString(1),
                subject = rdr.GetString(2),
                chapter = rdr.GetString(3),
                type = rdr.GetString(4),
                teacherName = rdr.GetString(5),
                className = rdr.GetString(6),
                summary = rdr.GetString(7),
                keyPoints,
                url = rdr.IsDBNull(9) ? null : rdr.GetString(9),
                fileSize = rdr.GetString(10),
                updatedAt = rdr.GetDateTime(11).ToLocalTime().ToString("dd/MM/yyyy")
            });
        }
        return Ok(list);
    }

    [HttpPost("materials")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> CreateStudyMaterial([FromBody] CreateStudyMaterialInput input, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(input.Title) || string.IsNullOrWhiteSpace(input.Subject))
            return BadRequest(new { error = "Vui lòng nhập tiêu đề và môn học cho tài liệu." });

        await EnsureTablesAsync(ct);
        TryGetUserId(out var teacherUserId);
        var teacherName = GetDisplayName("Giáo viên bộ môn");
        var id = Guid.NewGuid();
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.study_materials
                (id, title, subject, chapter, material_type, teacher_user_id, teacher_name, class_name, summary, key_points, resource_url, file_size, created_at)
            VALUES
                (@id, @title, @subject, @chapter, @type, @tuid, @tname, @cls, @summary, @points, @url, @size, now());";
        AddParam(cmd, "id", id);
        AddParam(cmd, "title", input.Title.Trim());
        AddParam(cmd, "subject", input.Subject.Trim());
        AddParam(cmd, "chapter", string.IsNullOrWhiteSpace(input.Chapter) ? "Tài liệu học tập" : input.Chapter.Trim());
        AddParam(cmd, "type", string.IsNullOrWhiteSpace(input.Type) ? "outline" : input.Type.Trim());
        AddParam(cmd, "tuid", teacherUserId == Guid.Empty ? null : teacherUserId);
        AddParam(cmd, "tname", teacherName);
        AddParam(cmd, "cls", string.IsNullOrWhiteSpace(input.ClassName) ? "11A1" : input.ClassName.Trim());
        AddParam(cmd, "summary", string.IsNullOrWhiteSpace(input.Summary) ? input.Title.Trim() : input.Summary.Trim());
        AddParam(cmd, "points", input.KeyPoints?.Trim());
        AddParam(cmd, "url", input.Url?.Trim());
        AddParam(cmd, "size", string.IsNullOrWhiteSpace(input.Url) ? "Bản tóm tắt" : "Tài liệu đính kèm");
        await cmd.ExecuteNonQueryAsync(ct);

        StudentController.BroadcastStudentEvent(
            null,
            "new_study_material",
            $"Tài liệu mới môn {input.Subject.Trim()}",
            $"{teacherName} vừa đăng tải: {input.Title.Trim()}",
            "/student/materials");

        return Ok(new { id, title = input.Title.Trim(), subject = input.Subject.Trim(), teacherName });
    }

    [HttpDelete("materials/{id:guid}")]
    [Authorize(Roles = "teacher,head_of_department,academic_affairs,school_management,system_admin")]
    public async Task<IActionResult> DeleteStudyMaterial(Guid id, CancellationToken ct)
    {
        await EnsureTablesAsync(ct);
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = "DELETE FROM public.study_materials WHERE id = @id;";
        AddParam(cmd, "id", id);
        await cmd.ExecuteNonQueryAsync(ct);
        return Ok(new { ok = true });
    }
}

public sealed record CreateStudyMaterialInput(
    string Title,
    string Subject,
    string? Chapter,
    string? Type,
    string? ClassName,
    string? Summary,
    string? KeyPoints,
    string? Url
);
