namespace SOMS.Domain.Entities;

public class School
{
    public Guid Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Level { get; set; } = "combined";
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string Timezone { get; set; } = "Asia/Ho_Chi_Minh";
    public string Status { get; set; } = "active";

    public ICollection<SchoolMembership> Memberships { get; set; } = new List<SchoolMembership>();

    public int[] GradeNumbers() => Level switch
    {
        "primary" => [1, 2, 3, 4, 5],
        "middle" => [6, 7, 8, 9],
        "high" => [10, 11, 12],
        "primary_middle" => [1, 2, 3, 4, 5, 6, 7, 8, 9],
        "primary_high" => [1, 2, 3, 4, 5, 10, 11, 12],
        "combined" => [6, 7, 8, 9, 10, 11, 12],
        "primary_middle_high" => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        _ => []
    };
}
