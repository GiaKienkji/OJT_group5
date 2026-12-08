namespace SOMS.Domain.Entities;

/// <summary>
/// Danh mục phân loại các khoản thu học đường (Học phí, BHYT, Dịch vụ, Ngoại khóa...)
/// </summary>
public class FeeCategory
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid? SchoolId { get; set; }
    public string Code { get; set; } = string.Empty; // BHYT, DICH_VU, TRAI_NGHIEM, HOC_PHI
    public string Name { get; set; } = string.Empty; // Tên hiển thị
    public string Type { get; set; } = "service"; // insurance, service, activity, tuition
    public bool IsMandatory { get; set; } = true;
    public string? Description { get; set; }
    public int OrderIndex { get; set; } = 0;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
