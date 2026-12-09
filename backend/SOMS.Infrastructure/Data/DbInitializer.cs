using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SOMS.Application.Common.Security;
using SOMS.Domain.Entities;

namespace SOMS.Infrastructure.Data;

public static class DbInitializer
{
    public static async Task SeedAsync(SomsDbContext context, ILogger logger)
    {
        try
        {
            // 1. Seed Roles nếu chưa có
            if (!await context.Roles.AnyAsync())
            {
                logger.LogInformation("Seeding initial 9 Roles...");
                var roles = new List<Role>
                {
                    new() { Code = RoleCodes.SystemAdmin, NameVi = "Quản trị hệ thống", Description = "Quản trị toàn bộ người dùng, phân quyền RBAC và cấu hình hệ thống" },
                    new() { Code = RoleCodes.SchoolManagement, NameVi = "Ban giám hiệu", Description = "Điều hành toàn diện trường học, phê duyệt thời khóa biểu, đơn từ và báo cáo" },
                    new() { Code = RoleCodes.AcademicAffairs, NameVi = "Giáo vụ", Description = "Quản lý học sinh, lớp học, phân công giảng dạy, thời khóa biểu và thi cử" },
                    new() { Code = RoleCodes.HeadOfDepartment, NameVi = "Tổ trưởng chuyên môn", Description = "Quản lý hoạt động chuyên môn tổ, phân công bài dạy và đề xuất dạy thay" },
                    new() { Code = RoleCodes.Teacher, NameVi = "Giáo viên", Description = "Giảng dạy, ghi nhận điểm danh, nhập sổ điểm điện tử và công tác chủ nhiệm" },
                    new() { Code = RoleCodes.Accountant, NameVi = "Kế toán", Description = "Quản lý thu học phí, công nợ học sinh, đối soát giao dịch ngân hàng" },
                    new() { Code = RoleCodes.FacilityStaff, NameVi = "Nhân viên CSVC", Description = "Quản lý phòng học, cơ sở vật chất, thiết bị dạy học và xử lý sự cố" },
                    new() { Code = RoleCodes.Student, NameVi = "Học sinh", Description = "Tra cứu thời khóa biểu, bảng điểm, lịch thi và điểm danh cá nhân" },
                    new() { Code = RoleCodes.Parent, NameVi = "Phụ huynh", Description = "Theo dõi tình hình học tập của con, nộp đơn xin phép nghỉ và tra cứu học phí" }
                };
                context.Roles.AddRange(roles);
                await context.SaveChangesAsync();
            }

            // 2. Seed Permissions nếu chưa có
            if (!await context.Permissions.AnyAsync())
            {
                logger.LogInformation("Seeding 56 Permissions...");
                var permissions = new List<Permission>
                {
                    // Admin
                    new() { Code = PermissionCodes.UsersRead, Description = "Xem danh sách tài khoản" },
                    new() { Code = PermissionCodes.UsersCreate, Description = "Tạo mới tài khoản người dùng" },
                    new() { Code = PermissionCodes.UsersUpdate, Description = "Cập nhật tài khoản người dùng" },
                    new() { Code = PermissionCodes.UsersDeactivate, Description = "Khóa hoặc mở khóa tài khoản" },
                    new() { Code = PermissionCodes.UsersResetPassword, Description = "Đặt lại mật khẩu người dùng" },
                    new() { Code = PermissionCodes.RolesManage, Description = "Quản lý vai trò và phân quyền" },
                    new() { Code = PermissionCodes.SystemConfigure, Description = "Cấu hình hệ thống" },
                    new() { Code = PermissionCodes.AuditLogsRead, Description = "Xem nhật ký kiểm toán" },
                    new() { Code = PermissionCodes.HealthView, Description = "Xem tình trạng hệ thống" },
                    new() { Code = PermissionCodes.SchoolConfigure, Description = "Cấu hình trường và năm học" },

                    // BGH
                    new() { Code = PermissionCodes.OperationsView, Description = "Xem vận hành toàn trường" },
                    new() { Code = PermissionCodes.AnalyticsView, Description = "Xem báo cáo phân tích" },
                    new() { Code = PermissionCodes.AcademicPlansReview, Description = "Duyệt kế hoạch giảng dạy" },
                    new() { Code = PermissionCodes.TimetablesApprove, Description = "Phê duyệt thời khóa biểu" },
                    new() { Code = PermissionCodes.LeaveRequestsApprove, Description = "Phê duyệt đơn nghỉ phép" },
                    new() { Code = PermissionCodes.FacilitiesApprovePurchase, Description = "Phê duyệt mua sắm CSVC" },
                    new() { Code = PermissionCodes.FinanceSummaryView, Description = "Xem tổng hợp tài chính" },
                    new() { Code = PermissionCodes.WorkflowApprove, Description = "Thẩm quyền phê duyệt hồ sơ" },
                    new() { Code = PermissionCodes.SchedulingApprove, Description = "Phê duyệt đổi tiết, dạy thay" }
                };
                context.Permissions.AddRange(permissions);
                await context.SaveChangesAsync();

                // Gán quyền cho Admin
                var adminPerms = permissions.Select(p => new RolePermission
                {
                    RoleCode = RoleCodes.SystemAdmin,
                    PermissionCode = p.Code
                });
                context.RolePermissions.AddRange(adminPerms);

                // Gán quyền cho BGH
                var bghPermCodes = new[]
                {
                    PermissionCodes.OperationsView,
                    PermissionCodes.AnalyticsView,
                    PermissionCodes.AcademicPlansReview,
                    PermissionCodes.TimetablesApprove,
                    PermissionCodes.LeaveRequestsApprove,
                    PermissionCodes.FacilitiesApprovePurchase,
                    PermissionCodes.FinanceSummaryView,
                    PermissionCodes.WorkflowApprove,
                    PermissionCodes.SchedulingApprove
                };
                context.RolePermissions.AddRange(bghPermCodes.Select(code => new RolePermission
                {
                    RoleCode = RoleCodes.SchoolManagement,
                    PermissionCode = code
                }));

                await context.SaveChangesAsync();
            }

            // 3. Seed Trường mẫu nếu chưa có
            var school = await context.Schools.FirstOrDefaultAsync();
            if (school == null)
            {
                logger.LogInformation("Seeding default School...");
                school = new School
                {
                    Id = Guid.Parse("a0000000-0000-0000-0000-000000000001"),
                    Code = "SOMS-HN-001",
                    Name = "Trường THPT Chuyên Thực Nghiệm SOMS",
                    Level = "THPT",
                    Email = "contact@soms.edu.vn",
                    Phone = "024.3856.9999",
                    Address = "Số 50 Đường Liễu Giai, Ba Đình, Hà Nội",
                    Status = "active"
                };
                context.Schools.Add(school);
                await context.SaveChangesAsync();
            }

            // 4. Seed Niên khóa & Học kỳ nếu chưa có
            if (!await context.AcademicYears.AnyAsync())
            {
                logger.LogInformation("Seeding Academic Year 2025-2026...");
                var year = new AcademicYear
                {
                    Id = Guid.Parse("b0000000-0000-0000-0000-000000000001"),
                    SchoolId = school.Id,
                    Code = "2025-2026",
                    Name = "Năm học 2025 - 2026",
                    StartDate = new DateOnly(2025, 9, 1),
                    EndDate = new DateOnly(2026, 5, 31),
                    IsActive = true,
                    CreatedAt = DateTimeOffset.UtcNow
                };

                year.Semesters.Add(new Semester
                {
                    Id = Guid.NewGuid(),
                    AcademicYearId = year.Id,
                    Code = "HK1",
                    Name = "Học kỳ 1",
                    TermNumber = 1,
                    StartDate = new DateOnly(2025, 9, 1),
                    EndDate = new DateOnly(2026, 1, 15),
                    IsCurrent = true,
                    CreatedAt = DateTimeOffset.UtcNow
                });

                year.Semesters.Add(new Semester
                {
                    Id = Guid.NewGuid(),
                    AcademicYearId = year.Id,
                    Code = "HK2",
                    Name = "Học kỳ 2",
                    TermNumber = 2,
                    StartDate = new DateOnly(2026, 1, 16),
                    EndDate = new DateOnly(2026, 5, 31),
                    IsCurrent = false,
                    CreatedAt = DateTimeOffset.UtcNow
                });

                context.AcademicYears.Add(year);
                await context.SaveChangesAsync();
            }
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "DbInitializer warning: Data seeding encountered an exception (possibly tables exist or read-only connection). Continuing application startup.");
        }
    }
}

