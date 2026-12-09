using SOMS.Application.Common.Models;

namespace SOMS.Application.Common.Interfaces;

public interface IDatabaseHealthService
{
    Task<DatabaseHealthResult> CheckHealthAsync(CancellationToken cancellationToken = default);
    Task<List<object>> GetTableColumnsAsync(string[] tables, CancellationToken cancellationToken = default);
}
