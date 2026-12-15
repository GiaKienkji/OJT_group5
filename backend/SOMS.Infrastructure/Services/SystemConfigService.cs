using Microsoft.EntityFrameworkCore;
using SOMS.Application.Modules.Admin.DTOs;
using SOMS.Application.Modules.Admin.Interfaces;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public class SystemConfigService : ISystemConfigService
{
    private readonly SomsDbContext _dbContext;

    public SystemConfigService(SomsDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<SchoolConfigDto?> GetSchoolConfigAsync(Guid schoolId, CancellationToken cancellationToken = default)
    {
        var s = await _dbContext.Schools.AsNoTracking().FirstOrDefaultAsync(x => x.Id == schoolId, cancellationToken);
        if (s == null) return null;

        return new SchoolConfigDto
        {
            Id = s.Id,
            Code = s.Code,
            Name = s.Name,
            Level = s.Level,
            Email = s.Email,
            Phone = s.Phone,
            Address = s.Address,
            Status = s.Status
        };
    }

    public async Task<List<SchoolConfigDto>> GetAllSchoolsAsync(CancellationToken cancellationToken = default)
    {
        var schools = await _dbContext.Schools.AsNoTracking().ToListAsync(cancellationToken);
        return schools.Select(s => new SchoolConfigDto
        {
            Id = s.Id,
            Code = s.Code,
            Name = s.Name,
            Level = s.Level,
            Email = s.Email,
            Phone = s.Phone,
            Address = s.Address,
            Status = s.Status
        }).ToList();
    }

    public async Task<SchoolConfigDto?> UpdateSchoolConfigAsync(Guid schoolId, UpdateSchoolConfigRequest request, CancellationToken cancellationToken = default)
    {
        var s = await _dbContext.Schools.FirstOrDefaultAsync(x => x.Id == schoolId, cancellationToken);
        if (s == null) return null;

        s.Name = request.Name.Trim();
        s.Level = request.Level?.Trim().ToUpperInvariant() switch
        {
            "THPT" or "HIGH" => "high",
            "THCS" or "SECONDARY" or "MIDDLE" => "middle",
            "TIEU_HOC" or "PRIMARY" => "primary",
            _ => string.IsNullOrWhiteSpace(request.Level) ? s.Level : request.Level.Trim().ToLowerInvariant()
        };
        s.Email = request.Email;
        s.Phone = request.Phone;
        s.Address = request.Address;

        await _dbContext.SaveChangesAsync(cancellationToken);
        return await GetSchoolConfigAsync(schoolId, cancellationToken);
    }

    public async Task<List<AcademicYearDto>> GetAcademicYearsAsync(Guid schoolId, CancellationToken cancellationToken = default)
    {
        var list = await _dbContext.AcademicYears
            .Include(y => y.Semesters)
            .Where(y => y.SchoolId == schoolId)
            .OrderByDescending(y => y.StartDate)
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        return list.Select(ToAcademicYearDto).ToList();
    }

    private static AcademicYearDto ToAcademicYearDto(AcademicYear year) => new()
    {
        Id = year.Id,
        SchoolId = year.SchoolId,
        Code = $"{year.StartDate.Year}-{year.EndDate.Year}",
        Name = year.Name,
        StartDate = year.StartDate,
        EndDate = year.EndDate,
        IsActive = year.Status == "active",
        Semesters = year.Semesters.OrderBy(semester => semester.Ordinal).Select(semester => new SemesterDto
        {
            Id = semester.Id,
            AcademicYearId = semester.AcademicYearId,
            Code = $"HK{semester.Ordinal}",
            Name = semester.Name,
            TermNumber = semester.Ordinal,
            StartDate = semester.StartDate,
            EndDate = semester.EndDate,
            IsCurrent = semester.Status == "active"
        }).ToList()
    };

    public async Task<AcademicYearDto> CreateAcademicYearAsync(CreateAcademicYearRequest request, CancellationToken cancellationToken = default)
    {
        var year = new AcademicYear
        {
            Id = Guid.NewGuid(),
            SchoolId = request.SchoolId,
            Name = request.Name,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            Status = request.IsActive ? "active" : "planned"
        };

        var semesters = request.Semesters;
        if (semesters.Count == 0)
        {
            var firstEnd = year.StartDate.AddMonths(5);
            if (firstEnd >= year.EndDate)
                firstEnd = year.EndDate.AddDays(-1);

            semesters =
            [
                new() { Name = "Học kỳ 1", TermNumber = 1, StartDate = year.StartDate, EndDate = firstEnd, IsCurrent = true },
                new() { Name = "Học kỳ 2", TermNumber = 2, StartDate = firstEnd.AddDays(1), EndDate = year.EndDate }
            ];
        }

        foreach (var semester in semesters)
        {
            year.Semesters.Add(new Semester
            {
                Id = Guid.NewGuid(),
                AcademicYearId = year.Id,
                Name = semester.Name,
                Ordinal = semester.TermNumber,
                StartDate = semester.StartDate,
                EndDate = semester.EndDate,
                Status = request.IsActive && semester.IsCurrent ? "active" : "planned"
            });
        }

        await LockSchoolAsync(request.SchoolId, cancellationToken);
        if (request.IsActive)
            await CloseOtherActiveYearsAsync(request.SchoolId, year.Id, cancellationToken);
        _dbContext.AcademicYears.Add(year);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return ToAcademicYearDto(year);
    }

    // All year and semester writes participate in the controller transaction.
    private Task LockSchoolAsync(Guid schoolId, CancellationToken ct) =>
        _dbContext.Database.SqlQuery<Guid>($"SELECT id AS \"Value\" FROM public.schools WHERE id={schoolId} FOR UPDATE").ToListAsync(ct);

    public async Task<bool> SetActiveAcademicYearAsync(Guid schoolId, Guid academicYearId, CancellationToken cancellationToken = default)
    {
        await LockSchoolAsync(schoolId, cancellationToken);
        var target = _dbContext.AcademicYears.Where(y => y.SchoolId == schoolId && y.Id == academicYearId);
        if (!await target.AnyAsync(cancellationToken)) return false;
        await CloseOtherActiveYearsAsync(schoolId, academicYearId, cancellationToken);
        return await target.ExecuteUpdateAsync(set => set.SetProperty(y => y.Status, "active"), cancellationToken) == 1;
    }

    private Task<int> CloseOtherActiveYearsAsync(Guid schoolId, Guid academicYearId, CancellationToken cancellationToken) =>
        _dbContext.AcademicYears
            .Where(year => year.SchoolId == schoolId && year.Id != academicYearId && year.Status == "active")
            .ExecuteUpdateAsync(setters => setters.SetProperty(year => year.Status, "closed"), cancellationToken);
}
