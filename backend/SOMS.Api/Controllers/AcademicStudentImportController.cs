using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.VisualBasic.FileIO;
using Npgsql;
using SOMS.Application.Common.Security;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Api.Controllers;

[Route("api/academic/students/import")]
public sealed class AcademicStudentImportController(SomsDbContext db, TimeProvider clock) : AcademicControllerBase(db, clock)
{
    public record ImportInput(string Csv);
    public record ImportRow(long Line, string Code, string Name, DateOnly? Birth, DateOnly? Admitted, string Status, string? Error);
    private static readonly string[] Header = ["student_code", "full_name", "date_of_birth", "admitted_on", "status"];
    private static readonly string[] Statuses = ["enrolled", "transferred", "graduated", "withdrawn"];

    [HttpPost("preview")]
    [RequestSizeLimit(1_000_000)]
    public Task<IActionResult> Preview(ImportInput input, Guid? schoolId, CancellationToken ct) => Import(input, schoolId, false, ct);

    [HttpPost]
    [RequestSizeLimit(1_000_000)]
    public Task<IActionResult> Commit(ImportInput input, Guid? schoolId, CancellationToken ct) => Import(input, schoolId, true, ct);

    private async Task<IActionResult> Import(ImportInput input, Guid? schoolId, bool commit, CancellationToken ct)
    {
        var (school, error) = await ResolveSchool(schoolId, PermissionCodes.StudentsManage, ct);
        if (error != null) return error;
        if (string.IsNullOrWhiteSpace(input.Csv) || input.Csv.Length > 200_000)
            return Problem(statusCode: 400, title: "Chọn CSV hợp lệ (tối đa 200.000 ký tự).");
        List<ImportRow> rows;
        try { rows = Parse(input.Csv, await SchoolToday(school, ct)); }
        catch (FormatException ex) { return Problem(statusCode: 400, title: ex.Message); }
        catch (MalformedLineException ex) { return Problem(statusCode: 400, title: $"CSV không hợp lệ tại dòng {ex.LineNumber}."); }
        if (rows.Count == 0) return Problem(statusCode: 400, title: "CSV chưa có học sinh.");

        async Task<IActionResult> ValidateAndSave()
        {
            if (commit) await LockSchoolSchedule(school, ct);
            var codes = rows.Where(row => row.Error == null).Select(row => row.Code).Distinct().ToArray();
            var existing = (await Db.Set<Student>().Where(student => student.SchoolId == school
                && codes.Contains(student.StudentCode.ToUpper())).Select(student => student.StudentCode.ToUpper()).ToListAsync(ct)).ToHashSet();
            var validated = rows.Select(row => row.Error == null && existing.Contains(row.Code)
                ? row with { Error = "Mã đã tồn tại trong trường." } : row).ToList();
            var valid = validated.All(row => row.Error == null);
            if (!commit) return Ok(new { Valid = valid, Rows = validated });
            if (!valid) return Conflict(new { Title = "Lô có lỗi. Hãy xem lại từng dòng.", Rows = validated });
            Db.AddRange(validated.Select(row => new Student { Id = Guid.NewGuid(), SchoolId = school,
                StudentCode = row.Code, FullName = row.Name, DateOfBirth = row.Birth, AdmittedOn = row.Admitted, Status = row.Status }));
            try { await Db.SaveChangesAsync(ct); }
            catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
            {
                return Problem(statusCode: 409, title: "Có mã vừa được tạo. Hãy xem trước lại.");
            }
            return Ok(new { Imported = validated.Count });
        }
        return commit ? await InTransaction(ValidateAndSave, ct) : await ValidateAndSave();
    }

    private static List<ImportRow> Parse(string content, DateOnly today)
    {
        using var parser = new TextFieldParser(new StringReader(content.TrimStart('\uFEFF')));
        parser.SetDelimiters(",");
        if (!(parser.ReadFields() ?? []).SequenceEqual(Header, StringComparer.OrdinalIgnoreCase))
            throw new FormatException("Tiêu đề CSV phải đúng theo mẫu.");
        var rows = new List<ImportRow>();
        while (!parser.EndOfData)
        {
            if (rows.Count >= 500) throw new FormatException("Mỗi lần nhập tối đa 500 học sinh.");
            var line = parser.LineNumber;
            var fields = parser.ReadFields() ?? [];
            if (fields.Length != Header.Length)
            {
                rows.Add(new(line, "", "", null, null, "", "Dòng phải có đúng 5 cột."));
                continue;
            }
            var code = fields[0].Trim().ToUpperInvariant();
            var name = fields[1].Trim();
            var status = fields[4].Trim().ToLowerInvariant();
            if (status == "") status = "enrolled";
            var birthOk = TryDate(fields[2], out var birth);
            var admittedOk = TryDate(fields[3], out var admitted);
            string? error = string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(name)
                ? "Thiếu mã hoặc họ tên." : !birthOk || !admittedOk || birth > today || admitted < birth
                ? "Ngày không hợp lệ. Dùng yyyy-MM-dd." : !Statuses.Contains(status) ? "Trạng thái không hợp lệ." : null;
            rows.Add(new(line, code, name, birth, admitted, status, error));
        }
        var duplicates = rows.Where(row => row.Code.Length > 0).GroupBy(row => row.Code)
            .Where(group => group.Count() > 1).Select(group => group.Key).ToHashSet();
        return rows.Select(row => duplicates.Contains(row.Code) ? row with { Error = "Mã trùng trong tệp." } : row).ToList();
    }

    private static bool TryDate(string value, out DateOnly? date)
    {
        date = null;
        if (string.IsNullOrWhiteSpace(value)) return true;
        if (!DateOnly.TryParseExact(value.Trim(), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed))
            return false;
        date = parsed;
        return true;
    }
}
