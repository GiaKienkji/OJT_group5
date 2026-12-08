using System.ComponentModel.DataAnnotations;

namespace SOMS.Api.Controllers;

public sealed record TeachingMeetingInput([Required, StringLength(150)] string Title,
    DateTimeOffset StartsAt, DateTimeOffset EndsAt, [StringLength(200)] string? Location)
{
    public bool HasValidTime => StartsAt > DateTimeOffset.UtcNow && EndsAt > StartsAt;
}

public sealed record TeachingMeetingRow(Guid Id, string Title, DateTimeOffset StartsAt, DateTimeOffset EndsAt,
    string? Location, int Invited, int Accepted, int Declined, int Tentative);
