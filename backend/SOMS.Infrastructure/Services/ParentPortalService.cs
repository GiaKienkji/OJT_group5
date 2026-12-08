using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SOMS.Application.Modules.ParentPortal.DTOs;
using SOMS.Application.Modules.ParentPortal.Interfaces;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public class ParentPortalService : IParentPortalService
{
    private readonly SomsDbContext _dbContext;
    private readonly ILogger<ParentPortalService> _logger;

    // Default Child IDs for realistic simulation and multi-child support
    public static readonly Guid PrimaryChildId = Guid.Parse("11111111-1111-1111-1111-111111111111");
    public static readonly Guid SecondaryChildId = Guid.Parse("22222222-2222-2222-2222-222222222222");

    // In-memory persistent state for parent interactive features during runtime
    private static readonly List<ParentLeaveRequestDto> _inMemoryLeaveRequests = new()
    {
        new()
        {
            Id = Guid.Parse("90000000-0000-0000-0000-000000000001"),
            StudentId = PrimaryChildId,
            StudentName = "Nguyễn Minh Anh",
            ClassName = "11A1",
            StartDate = "14/11/2026",
            EndDate = "14/11/2026",
            TotalDays = 1,
            Reason = "Ốm",
            Status = "pending",
            StatusTextVi = "Chờ duyệt",
            CreatedAt = "13/11/2026 – 20:30",
            ResponseNote = "Đã gửi đến GVCN Cô Lê Thu Hà lớp 11A1."
        },
        new()
        {
            Id = Guid.Parse("90000000-0000-0000-0000-000000000002"),
            StudentId = PrimaryChildId,
            StudentName = "Nguyễn Minh Anh",
            ClassName = "11A1",
            StartDate = "22/10/2026",
            EndDate = "23/10/2026",
            TotalDays = 2,
            Reason = "Khám bệnh",
            Status = "approved",
            StatusTextVi = "Đã duyệt",
            CreatedAt = "21/10/2026 – 07:15",
            DecidedAt = "21/10/2026 – 09:30",
            DecidedBy = "Cô Lê Thu Hà (GVCN)",
            ResponseNote = "GVCN đã tiếp nhận và duyệt đơn. Chúc em sớm bình phục."
        },
        new()
        {
            Id = Guid.Parse("90000000-0000-0000-0000-000000000003"),
            StudentId = PrimaryChildId,
            StudentName = "Nguyễn Minh Anh",
            ClassName = "11A1",
            StartDate = "05/10/2026",
            EndDate = "05/10/2026",
            TotalDays = 1,
            Reason = "Việc gia đình",
            Status = "rejected",
            StatusTextVi = "Từ chối",
            CreatedAt = "05/10/2026 – 08:30",
            DecidedAt = "05/10/2026 – 10:00",
            DecidedBy = "Cô Lê Thu Hà (GVCN)",
            ResponseNote = "Đơn gửi sau giờ vào lớp và trùng ngày có bài kiểm tra chung. Phụ huynh vui lòng liên hệ trực tiếp với GVCN."
        },
        new()
        {
            Id = Guid.Parse("90000000-0000-0000-0000-000000000004"),
            StudentId = SecondaryChildId,
            StudentName = "Nguyễn Hải Đăng",
            ClassName = "8A2",
            StartDate = "10/11/2026",
            EndDate = "10/11/2026",
            TotalDays = 1,
            Reason = "Khám răng định kỳ tại Bệnh viện Răng Hàm Mặt Trung Ương.",
            Status = "approved",
            StatusTextVi = "Đã duyệt",
            CreatedAt = "09/11/2026 – 15:40",
            DecidedAt = "09/11/2026 – 17:00",
            DecidedBy = "Thầy Hoàng Văn Phúc (GVCN)",
            ResponseNote = "GVCN đã duyệt. Em Đăng nhớ hoàn thành bài tập môn Toán."
        }
    };

    private static readonly List<ParentTeacherMessageDto> _inMemoryMessages = new()
    {
        new()
        {
            Id = Guid.Parse("80000000-0000-0000-0000-000000000001"),
            StudentId = PrimaryChildId,
            TeacherName = "Cô Lê Thu Hà",
            TeacherRole = "GVCN Lớp 11A1",
            SenderRole = "teacher",
            Message = "Chào chị Lan, em trao đổi về tình hình học tập của Minh Anh trong tuần qua ạ.",
            Timestamp = "09:10",
            IsRead = true
        },
        new()
        {
            Id = Guid.Parse("80000000-0000-0000-0000-000000000002"),
            StudentId = PrimaryChildId,
            TeacherName = "Cô Lê Thu Hà",
            TeacherRole = "GVCN Lớp 11A1",
            SenderRole = "teacher",
            Message = "Em thấy con có tiến bộ ở môn Toán và Tiếng Anh, nhưng cần dành thêm thời gian ôn lại phần Vật lí để chuẩn bị cho bài kiểm tra sắp tới.",
            Timestamp = "09:11",
            IsRead = true
        },
        new()
        {
            Id = Guid.Parse("80000000-0000-0000-0000-000000000003"),
            StudentId = PrimaryChildId,
            TeacherName = "Cô Lê Thu Hà",
            TeacherRole = "GVCN Lớp 11A1",
            SenderRole = "parent",
            Message = "Dạ, em cảm ơn cô đã thông tin. Gia đình sẽ cùng con sắp xếp thời gian ôn tập lại môn Vật lí. Cô có tài liệu tham khảo thêm không ạ?",
            Timestamp = "09:18",
            IsRead = true
        },
        new()
        {
            Id = Guid.Parse("80000000-0000-0000-0000-000000000004"),
            StudentId = PrimaryChildId,
            TeacherName = "Cô Lê Thu Hà",
            TeacherRole = "GVCN Lớp 11A1",
            SenderRole = "teacher",
            Message = "Cô gửi chị tài liệu ôn tập và đề minh họa nhé.",
            AttachmentName = "Tai_lieu_on_tap_Vat_Li_11.pdf",
            AttachmentSize = "2.3 MB",
            AttachmentUrl = "/attachments/Tai_lieu_on_tap_Vat_Li_11.pdf",
            Timestamp = "09:22",
            IsRead = true
        },
        new()
        {
            Id = Guid.Parse("80000000-0000-0000-0000-000000000005"),
            StudentId = PrimaryChildId,
            TeacherName = "Cô Lê Thu Hà",
            TeacherRole = "GVCN Lớp 11A1",
            SenderRole = "parent",
            Message = "Dạ em đã nhận được. Em cảm ơn cô nhiều ạ!",
            Timestamp = "09:24",
            IsRead = true
        },
        new()
        {
            Id = Guid.Parse("80000000-0000-0000-0000-000000000006"),
            StudentId = SecondaryChildId,
            TeacherName = "Thầy Hoàng Văn Phúc",
            TeacherRole = "GVCN Lớp 8A2",
            SenderRole = "teacher",
            Message = "Chào phụ huynh, tuần qua em Hải Đăng có nhiều tiến bộ trong môn Toán, hăng hái phát biểu xây dựng bài.",
            Timestamp = "13/11/2026 11:30",
            IsRead = true
        }
    };

    private static readonly List<ParentSupportRequestDto> _seedSupportRequests = new()
    {
        new()
        {
            Id = Guid.Parse("70000000-0000-0000-0000-000000000056"),
            RequestCode = "HT00056",
            RequestType = "info",
            RequestTypeTextVi = "Hỗ trợ thông tin học sinh",
            Subject = "Hỗ trợ xác nhận thông tin học sinh",
            Description = "Kính gửi Phòng Đào tạo & Quản lý học sinh, phụ huynh xin giấy xác nhận học sinh đang theo học tại trường THPT Chuyên “Học Lại” để nộp hồ sơ xin visa du lịch gia đình cho em Nguyễn Minh Anh (Lớp 11A1).",
            Status = "processing",
            StatusTextVi = "Đang xử lý",
            CreatedAt = "08/11/2026",
            ResponseNote = "Văn phòng đã nhận yêu cầu và đang lập giấy xác nhận học sinh có đóng dấu của Ban Giám hiệu.",
            ProgressSteps = new List<SupportProgressStepDto>
            {
                new() { StepName = "Đã tiếp nhận", Timestamp = "08/11 – 09:30", State = "completed" },
                new() { StepName = "Đang xử lý", Timestamp = "08/11 – 10:15", State = "active" },
                new() { StepName = "Phản hồi", Timestamp = "(Dự kiến: 09/11)", State = "pending" },
                new() { StepName = "Hoàn tất", Timestamp = null, State = "pending" }
            }
        },
        new()
        {
            Id = Guid.Parse("70000000-0000-0000-0000-000000000055"),
            RequestCode = "HT00055",
            RequestType = "fee",
            RequestTypeTextVi = "Hỗ trợ khoản thu",
            Subject = "Thắc mắc về khoản thu học kỳ I",
            Description = "Tôi muốn hỏi rõ hơn về khoản thu Quỹ hoạt động lớp và Hoạt động trải nghiệm, xin nhà trường gửi chi tiết kế hoạch chi thu.",
            Status = "responded",
            StatusTextVi = "Đã phản hồi",
            CreatedAt = "06/11/2026",
            ResponseNote = "Phòng Kế toán đã gửi email bản giải trình kế hoạch hoạt động và dự toán chi tiêu của khối 11. Phụ huynh vui lòng kiểm tra hộp thư.",
            ProgressSteps = new List<SupportProgressStepDto>
            {
                new() { StepName = "Đã tiếp nhận", Timestamp = "06/11 – 08:20", State = "completed" },
                new() { StepName = "Đang xử lý", Timestamp = "06/11 – 09:15", State = "completed" },
                new() { StepName = "Phản hồi", Timestamp = "06/11 – 15:40", State = "completed" },
                new() { StepName = "Hoàn tất", Timestamp = "06/11 – 16:00", State = "completed" }
            }
        },
        new()
        {
            Id = Guid.Parse("70000000-0000-0000-0000-000000000054"),
            RequestCode = "HT00054",
            RequestType = "issue",
            RequestTypeTextVi = "Phản ánh vấn đề",
            Subject = "Phản ánh về cơ sở vật chất lớp học",
            Description = "Máy chiếu tại phòng A203 lớp 11A1 bị mờ và quạt trần phía cuối lớp kêu to, mong nhà trường kiểm tra bảo trì sớm để không ảnh hưởng đến việc học của các cháu.",
            Status = "processing",
            StatusTextVi = "Đang xử lý",
            CreatedAt = "02/11/2026",
            ResponseNote = "Bộ phận Cơ sở vật chất đã tiếp nhận và lên lịch kiểm tra, thay bóng chiếu mới vào thứ Bảy tuần này.",
            ProgressSteps = new List<SupportProgressStepDto>
            {
                new() { StepName = "Đã tiếp nhận", Timestamp = "02/11 – 13:45", State = "completed" },
                new() { StepName = "Đang xử lý", Timestamp = "03/11 – 08:30", State = "active" },
                new() { StepName = "Phản hồi", Timestamp = "(Dự kiến: 05/11)", State = "pending" },
                new() { StepName = "Hoàn tất", Timestamp = null, State = "pending" }
            }
        },
        new()
        {
            Id = Guid.Parse("70000000-0000-0000-0000-000000000053"),
            RequestCode = "HT00053",
            RequestType = "suggestion",
            RequestTypeTextVi = "Góp ý nhà trường",
            Subject = "Góp ý hoạt động ngoại khóa",
            Description = "Gia đình đề xuất nhà trường tổ chức thêm các buổi hướng nghiệp thực tế tại các trường đại học và doanh nghiệp công nghệ cho học sinh lớp 11.",
            Status = "closed",
            StatusTextVi = "Đã đóng",
            CreatedAt = "28/10/2026",
            ResponseNote = "Cảm ơn ý kiến đóng góp quý báu của phụ huynh. Đoàn trường và Ban Giám hiệu đã đưa nội dung này vào kế hoạch ngoại khóa Học kỳ II.",
            ProgressSteps = new List<SupportProgressStepDto>
            {
                new() { StepName = "Đã tiếp nhận", Timestamp = "28/10 – 10:10", State = "completed" },
                new() { StepName = "Đang xử lý", Timestamp = "29/10 – 14:00", State = "completed" },
                new() { StepName = "Phản hồi", Timestamp = "30/10 – 09:30", State = "completed" },
                new() { StepName = "Hoàn tất", Timestamp = "31/10 – 11:00", State = "completed" }
            }
        },
        new()
        {
            Id = Guid.Parse("70000000-0000-0000-0000-000000000052"),
            RequestCode = "HT00052",
            RequestType = "academic",
            RequestTypeTextVi = "Thắc mắc về học tập",
            Subject = "Thắc mắc về đề cương kiểm tra học tập",
            Description = "Xin tài liệu đề cương ôn tập giữa kỳ môn Hóa học và Vật lí.",
            Status = "responded",
            StatusTextVi = "Đã phản hồi",
            CreatedAt = "20/10/2026",
            ResponseNote = "Tổ chuyên môn đã cập nhật đề cương lên Cổng học tập và gửi file đính kèm cho giáo viên bộ môn.",
            ProgressSteps = new List<SupportProgressStepDto>
            {
                new() { StepName = "Đã tiếp nhận", Timestamp = "20/10 – 08:00", State = "completed" },
                new() { StepName = "Đang xử lý", Timestamp = "20/10 – 10:00", State = "completed" },
                new() { StepName = "Phản hồi", Timestamp = "20/10 – 16:20", State = "completed" },
                new() { StepName = "Hoàn tất", Timestamp = "21/10 – 08:00", State = "completed" }
            }
        },
        new()
        {
            Id = Guid.Parse("70000000-0000-0000-0000-000000000051"),
            RequestCode = "HT00051",
            RequestType = "fee",
            RequestTypeTextVi = "Hỗ trợ khoản thu",
            Subject = "Xác nhận thông tin bảo hiểm y tế",
            Description = "Gia đình đã có thẻ BHYT diện chính sách, xin làm thủ tục hoàn trả phí BHYT đã đóng tại trường.",
            Status = "responded",
            StatusTextVi = "Đã phản hồi",
            CreatedAt = "15/10/2026",
            ResponseNote = "Phòng Kế toán đã đối chiếu hồ sơ và hoàn trả phí vào tài khoản phụ huynh ngày 18/10/2026.",
            ProgressSteps = new List<SupportProgressStepDto>
            {
                new() { StepName = "Đã tiếp nhận", Timestamp = "15/10 – 09:00", State = "completed" },
                new() { StepName = "Đang xử lý", Timestamp = "16/10 – 11:30", State = "completed" },
                new() { StepName = "Phản hồi", Timestamp = "18/10 – 14:00", State = "completed" },
                new() { StepName = "Hoàn tất", Timestamp = "18/10 – 15:30", State = "completed" }
            }
        }
    };

    public ParentPortalService(SomsDbContext dbContext, ILogger<ParentPortalService> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task<ParentProfileDto?> GetProfileAsync(Guid userId, CancellationToken ct = default)
    {
        // Try reading user profile from db
        string fullName = "Trần Thị Lan";
        string email = "phuhuynh@soms.edu.vn";
        string phone = "0912 345 678";
        string address = "Số 15, Phố Hoàng Cầu, Ô Chợ Dừa, Đống Đa, Hà Nội";

        try
        {
            var profile = await _dbContext.Profiles.FirstOrDefaultAsync(p => p.Id == userId, ct);
            if (profile != null)
            {
                fullName = !string.IsNullOrWhiteSpace(profile.FullName) ? profile.FullName : fullName;
                phone = profile.Phone ?? phone;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not fetch parent profile from DB. Using resilient defaults.");
        }

        return new ParentProfileDto
        {
            UserId = userId,
            FullName = fullName,
            ParentTitle = "cô " + fullName,
            Email = email,
            Phone = phone,
            Address = address,
            AvatarUrl = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face",
            SchoolName = "Trường THPT Chuyên “Học Lại”",
            LinkedChildrenCount = 2
        };
    }

    public async Task<ParentDashboardSummaryDto> GetDashboardSummaryAsync(Guid userId, Guid? studentId = null, CancellationToken ct = default)
    {
        var profile = await GetProfileAsync(userId, ct) ?? new ParentProfileDto();
        var children = await GetLinkedChildrenAsync(userId, ct);

        var selectedChild = children.FirstOrDefault(c => studentId.HasValue && c.StudentId == studentId.Value)
                            ?? children.FirstOrDefault()
                            ?? new LinkedChildDto();

        bool isPrimary = selectedChild.StudentId != SecondaryChildId;

        // Today's timetable matching the design image (Thứ Hai, 09/11/2026)
        var todayTimetable = isPrimary
            ? new List<TodayPeriodDto>
            {
                new() { PeriodNo = 1, PeriodLabel = "Tiết 1", TimeRange = "07:00 – 07:45", SubjectName = "Ngữ văn", RoomName = "Phòng A203" },
                new() { PeriodNo = 2, PeriodLabel = "Tiết 2", TimeRange = "07:50 – 08:35", SubjectName = "Toán", RoomName = "Phòng A203" },
                new() { PeriodNo = 3, PeriodLabel = "Tiết 3", TimeRange = "08:50 – 09:35", SubjectName = "Tiếng Anh", RoomName = "Phòng A203" },
                new() { PeriodNo = 4, PeriodLabel = "Tiết 4", TimeRange = "09:40 – 10:25", SubjectName = "Vật lí", RoomName = "Phòng A203" }
            }
            : new List<TodayPeriodDto>
            {
                new() { PeriodNo = 1, PeriodLabel = "Tiết 1", TimeRange = "07:15 – 08:00", SubjectName = "Toán học", RoomName = "Phòng B102" },
                new() { PeriodNo = 2, PeriodLabel = "Tiết 2", TimeRange = "08:05 – 08:50", SubjectName = "Lịch sử & Địa lí", RoomName = "Phòng B102" },
                new() { PeriodNo = 3, PeriodLabel = "Tiết 3", TimeRange = "09:10 – 09:55", SubjectName = "Khoa học Tự nhiên", RoomName = "Phòng B102" },
                new() { PeriodNo = 4, PeriodLabel = "Tiết 4", TimeRange = "10:00 – 10:45", SubjectName = "Tin học", RoomName = "Phòng Lab 2" }
            };

        // Announcements matching design image
        var recentAnnouncements = new List<ParentAnnouncementDto>
        {
            new()
            {
                Id = Guid.Parse("30000000-0000-0000-0000-000000000001"),
                Title = "Thông báo họp phụ huynh học kỳ I",
                PublishedAt = "Thời gian: 15/11/2026 (Chủ Nhật)",
                Summary = "Thời gian: 15/11/2026 (Chủ Nhật)",
                IconType = "megaphone",
                IsNew = true,
                IsImportant = true
            },
            new()
            {
                Id = Guid.Parse("30000000-0000-0000-0000-000000000002"),
                Title = "Kế hoạch kiểm tra giữa kỳ – Khối 11",
                PublishedAt = "08/11/2026",
                Summary = "Cập nhật lịch kiểm tra các môn.",
                IconType = "document",
                IsNew = true,
                IsImportant = false
            },
            new()
            {
                Id = Guid.Parse("30000000-0000-0000-0000-000000000003"),
                Title = "Hướng dẫn đăng ký câu lạc bộ học thuật",
                PublishedAt = "05/11/2026",
                Summary = "Đăng ký trước ngày 12/11/2026.",
                IconType = "book",
                IsNew = false,
                IsImportant = false
            }
        };

        // Events matching design image
        var importantEvents = new List<ImportantEventDto>
        {
            new() { Id = Guid.NewGuid(), DateFormatted = "15/11/2026", Title = "Họp phụ huynh học kỳ I", IsPrimary = true },
            new() { Id = Guid.NewGuid(), DateFormatted = "18/11/2026", Title = "Kiểm tra giữa kỳ – Môn Toán", IsPrimary = false },
            new() { Id = Guid.NewGuid(), DateFormatted = "20/11/2026", Title = "Hoạt động chào mừng Ngày Nhà giáo VN", IsPrimary = false }
        };

        var schoolContact = new SchoolContactDto
        {
            SchoolName = "Trường THPT Chuyên “Học Lại”",
            PhoneNumber = "0255 3 123 456",
            WorkingHours = "Thứ 2 – Thứ 6 (7:00 – 17:00)",
            Email = "vanphong@nguyentrai.edu.vn",
            Address = "Số 50, Phố Nam Cao, Giảng Võ, Ba Đình, Hà Nội"
        };

        decimal outstandingFeeAmount = isPrimary ? 350000 : 0;
        try
        {
            var targetStudentId = selectedChild.StudentId;
            await StudentFeeDataSeeder.SeedAsync(_dbContext, targetStudentId, ct);
            var unpaidFees = await _dbContext.StudentFeeRecords.AsNoTracking()
                .Where(r => r.StudentId == targetStudentId && r.Status != "paid")
                .SumAsync(r => r.RemainingAmount, ct);
            outstandingFeeAmount = unpaidFees;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể đồng bộ công nợ thực tế cho dashboard phụ huynh, dùng giá trị dự phòng.");
        }

        var viCulture = new System.Globalization.CultureInfo("vi-VN");

        return new ParentDashboardSummaryDto
        {
            Parent = profile,
            SelectedChild = selectedChild,
            Children = children,
            AcademicPerformance = isPrimary ? "Khá" : "Giỏi",
            AttendanceRate = isPrimary ? "97,8%" : "99,2%",
            OutstandingFeeFormatted = outstandingFeeAmount.ToString("N0", viCulture) + "đ",
            OutstandingFeeAmount = outstandingFeeAmount,
            UpcomingExamsText = isPrimary ? "2 bài sắp tới" : "1 bài sắp tới",
            TodayDateText = "Thứ Hai, 09/11/2026",
            TodayTimetable = todayTimetable,
            RecentAnnouncements = recentAnnouncements,
            ImportantEvents = importantEvents,
            SchoolContact = schoolContact
        };
    }

    public Task<List<LinkedChildDto>> GetLinkedChildrenAsync(Guid userId, CancellationToken ct = default)
    {
        var children = new List<LinkedChildDto>
        {
            new()
            {
                StudentId = PrimaryChildId,
                StudentCode = "HS110045",
                FullName = "Nguyễn Minh Anh",
                ClassName = "Lớp 11A1",
                GradeLevel = "Khối 11",
                AcademicYear = "2025 – 2026",
                HomeroomTeacher = "Cô Lê Thu Hà",
                SchoolName = "Trường THPT Chuyên “Học Lại”",
                AvatarUrl = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face",
                Relationship = "Mẹ",
                IsPrimaryGuardian = true,
                DateOfBirth = "18/05/2008",
                Gender = "Nữ",
                Status = "Đang học"
            },
            new()
            {
                StudentId = SecondaryChildId,
                StudentCode = "HS250089",
                FullName = "Nguyễn Hải Đăng",
                ClassName = "Lớp 8A2",
                GradeLevel = "Khối 8",
                AcademicYear = "2025 – 2026",
                HomeroomTeacher = "Thầy Hoàng Văn Phúc",
                SchoolName = "Trường THCS Nguyễn Trãi",
                AvatarUrl = "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop&crop=face",
                Relationship = "Mẹ",
                IsPrimaryGuardian = true,
                DateOfBirth = "12/09/2011",
                Gender = "Nam",
                Status = "Đang học"
            }
        };

        return Task.FromResult(children);
    }

    public Task<ChildProfileDetailDto?> GetChildDetailAsync(Guid userId, Guid studentId, CancellationToken ct = default)
    {
        bool isPrimary = studentId != SecondaryChildId;

        if (isPrimary)
        {
            var child = new ChildProfileDetailDto
            {
                StudentId = PrimaryChildId,
                StudentCode = "HS110045",
                FullName = "Nguyễn Minh Anh",
                ClassName = "11A1",
                GradeLevel = "Khối 11",
                AcademicYear = "2025 – 2026",
                HomeroomTeacher = "Cô Lê Thu Hà",
                SchoolName = "Trường THPT Chuyên “Học Lại”",
                AvatarUrl = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face",
                Relationship = "Mẹ",
                IsPrimaryGuardian = true,
                DateOfBirth = "15/08/2008",
                Age = 17,
                Gender = "Nữ",
                Status = "Đang học",
                BirthPlace = "Quảng Nam",
                NationalId = "001308012345",
                PermanentAddress = "Thôn Quế Long, xã Quế Sơn, TP. Đà Nẵng",
                ContactAddress = "Thôn Quế Long, xã Quế Sơn, TP. Đà Nẵng",
                StudentEmail = "minhanh.hs110045@nguyentrai.edu.vn",
                Ethnicity = "Kinh",
                Religion = "Không",
                HealthInsuranceNo = "HS4012345678901",
                BloodType = "A+",
                AdmissionDate = "05/09/2023",
                ClassRoom = "Phòng A203 - Tầng 2 Dãy A",
                ProfileStatus = "Đã xác thực",
                HealthNote = "Chưa có thông tin đặc biệt về sức khỏe.",
                Guardians = new List<ChildGuardianDto>
                {
                    new()
                    {
                        Relationship = "Mẹ",
                        FullName = "Trần Thị Lan",
                        Phone = "0912 345 678",
                        Email = "phuhuynh@soms.edu.vn",
                        Occupation = "Kế toán trưởng",
                        IsPrimaryContact = true
                    },
                    new()
                    {
                        Relationship = "Bố",
                        FullName = "Nguyễn Văn Hùng",
                        Phone = "0988 765 432",
                        Email = "hungnguyen@gmail.com",
                        Occupation = "Kỹ sư công nghệ",
                        IsPrimaryContact = false
                    }
                },
                AcademicHistory = new List<ChildAcademicHistoryDto>
                {
                    new()
                    {
                        AcademicYear = "2025 – 2026",
                        ClassName = "Lớp 11A1",
                        SchoolName = "Trường THPT Chuyên “Học Lại”",
                        Status = "Đang học",
                        Gpa = 8.5,
                        AcademicRank = "Khá",
                        ConductRank = "Tốt"
                    },
                    new()
                    {
                        AcademicYear = "2024 – 2025",
                        ClassName = "Lớp 10A1",
                        SchoolName = "Trường THPT Chuyên “Học Lại”",
                        Status = "Hoàn thành",
                        Gpa = 8.8,
                        AcademicRank = "Tốt",
                        ConductRank = "Tốt"
                    },
                    new()
                    {
                        AcademicYear = "2023 – 2024",
                        ClassName = "Lớp 9A1",
                        SchoolName = "Trường THCS Giảng Võ",
                        Status = "Hoàn thành",
                        Gpa = 9.1,
                        AcademicRank = "Xuất sắc",
                        ConductRank = "Tốt"
                    }
                }
            };
            return Task.FromResult<ChildProfileDetailDto?>(child);
        }
        else
        {
            var child = new ChildProfileDetailDto
            {
                StudentId = SecondaryChildId,
                StudentCode = "HS250089",
                FullName = "Nguyễn Hải Đăng",
                ClassName = "8A2",
                GradeLevel = "Khối 8",
                AcademicYear = "2025 – 2026",
                HomeroomTeacher = "Thầy Hoàng Văn Phúc",
                SchoolName = "Trường THCS Nguyễn Trãi",
                AvatarUrl = "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop&crop=face",
                Relationship = "Bố",
                IsPrimaryGuardian = true,
                DateOfBirth = "12/09/2011",
                Gender = "Nam",
                BirthPlace = "Hà Nội",
                NationalId = "001311054321",
                PermanentAddress = "Số 15, Phố Hoàng Cầu, Ô Chợ Dừa, Đống Đa, Hà Nội",
                ContactAddress = "Số 15, Phố Hoàng Cầu, Ô Chợ Dừa, Đống Đa, Hà Nội",
                StudentEmail = "haidang.hs25@nguyentrai.edu.vn",
                Ethnicity = "Kinh",
                Religion = "Không",
                HealthInsuranceNo = "HS4019876543210",
                BloodType = "O+",
                AdmissionDate = "05/09/2024",
                ClassRoom = "Phòng B102 - Tầng 1 Dãy B",
                Guardians = new List<ChildGuardianDto>
                {
                    new()
                    {
                        Relationship = "Bố",
                        FullName = "Nguyễn Văn Hùng",
                        Phone = "0912 345 678",
                        Email = "phuhuynh@soms.edu.vn",
                        Occupation = "Kỹ sư công nghệ",
                        IsPrimaryContact = true
                    }
                },
                AcademicHistory = new List<ChildAcademicHistoryDto>
                {
                    new()
                    {
                        AcademicYear = "2024 – 2025",
                        ClassName = "7A2",
                        SchoolName = "Trường THCS Nguyễn Trãi",
                        Status = "Hoàn thành",
                        Gpa = 8.5,
                        AcademicRank = "Tốt",
                        ConductRank = "Tốt"
                    }
                }
            };
            return Task.FromResult<ChildProfileDetailDto?>(child);
        }
    }

    public Task<List<ChildTimetableItemDto>> GetChildTimetableAsync(Guid userId, Guid studentId, int? weekday = null, CancellationToken ct = default)
    {
        bool isPrimary = studentId != SecondaryChildId;

        var items = new List<ChildTimetableItemDto>();

        if (isPrimary)
        {
            // Class 11A1 timetable (matching the exact schedule)
            items.AddRange(new[]
            {
                // Thứ 2 (Tuần 12: 09/11 – 15/11/2026)
                new ChildTimetableItemDto { Weekday = 2, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:00", EndTime = "07:45", SubjectName = "Ngữ văn", SubjectCode = "VAN", TeacherName = "Cô Lê Thu Hà", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 2, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "07:50", EndTime = "08:35", SubjectName = "Toán", SubjectCode = "TOAN", TeacherName = "Thầy Nguyễn Văn Minh", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 2, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "08:50", EndTime = "09:35", SubjectName = "Tiếng Anh", SubjectCode = "ANH", TeacherName = "Cô Phạm Thị Mai", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 2, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:40", EndTime = "10:25", SubjectName = "Vật lí", SubjectCode = "LY", TeacherName = "Thầy Trần Quốc Bảo", RoomName = "A203" },

                // Thứ 3
                new ChildTimetableItemDto { Weekday = 3, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:00", EndTime = "07:45", SubjectName = "Hóa học", SubjectCode = "HOA", TeacherName = "Cô Đỗ Mai Lan", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 3, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "07:50", EndTime = "08:35", SubjectName = "Sinh học", SubjectCode = "SINH", TeacherName = "Thầy Hoàng Trọng Nghĩa", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 3, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "08:50", EndTime = "09:35", SubjectName = "Toán", SubjectCode = "TOAN", TeacherName = "Thầy Nguyễn Văn Minh", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 3, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:40", EndTime = "10:25", SubjectName = "Tin học", SubjectCode = "TIN", TeacherName = "Cô Đặng Thu Trang", RoomName = "Lab 1" },

                // Thứ 4
                new ChildTimetableItemDto { Weekday = 4, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:00", EndTime = "07:45", SubjectName = "Tiếng Anh", SubjectCode = "ANH", TeacherName = "Cô Phạm Thị Mai", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 4, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "07:50", EndTime = "08:35", SubjectName = "Ngữ văn", SubjectCode = "VAN", TeacherName = "Cô Lê Thu Hà", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 4, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "08:50", EndTime = "09:35", SubjectName = "Lịch sử", SubjectCode = "SU", TeacherName = "Cô Phan Hoàng Oanh", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 4, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:40", EndTime = "10:25", SubjectName = "Địa lí", SubjectCode = "DIA", TeacherName = "Thầy Bùi Minh Đức", RoomName = "A203" },

                // Thứ 5
                new ChildTimetableItemDto { Weekday = 5, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:00", EndTime = "07:45", SubjectName = "Vật lí", SubjectCode = "LY", TeacherName = "Thầy Trần Quốc Bảo", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 5, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "07:50", EndTime = "08:35", SubjectName = "Hóa học", SubjectCode = "HOA", TeacherName = "Cô Đỗ Mai Lan", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 5, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "08:50", EndTime = "09:35", SubjectName = "Toán", SubjectCode = "TOAN", TeacherName = "Thầy Nguyễn Văn Minh", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 5, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:40", EndTime = "10:25", SubjectName = "GDQP-AN", SubjectCode = "QP", TeacherName = "Thầy Mai Văn Trọng", RoomName = "Sân GDTC" },

                // Thứ 6
                new ChildTimetableItemDto { Weekday = 6, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:00", EndTime = "07:45", SubjectName = "Toán", SubjectCode = "TOAN", TeacherName = "Thầy Nguyễn Văn Minh", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 6, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "07:50", EndTime = "08:35", SubjectName = "Ngữ văn", SubjectCode = "VAN", TeacherName = "Cô Lê Thu Hà", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 6, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "08:50", EndTime = "09:35", SubjectName = "Tiếng Anh", SubjectCode = "ANH", TeacherName = "Cô Phạm Thị Mai", RoomName = "A203" },
                new ChildTimetableItemDto { Weekday = 6, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:40", EndTime = "10:25", SubjectName = "Sinh hoạt lớp", SubjectCode = "SHL", TeacherName = "Cô Lê Thu Hà", RoomName = "A203" },

                // Thứ 7
                new ChildTimetableItemDto { Weekday = 7, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:30", EndTime = "08:15", SubjectName = "Hoạt động trải nghiệm", SubjectCode = "HNTN", TeacherName = "Đoàn Trường", RoomName = "Hội trường" },
                new ChildTimetableItemDto { Weekday = 7, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "08:20", EndTime = "09:05", SubjectName = "CLB Học thuật", SubjectCode = "CLB", TeacherName = "Cô Phạm Thị Mai", RoomName = "A203" }
            });
        }
        else
        {
            // Class 8A2 timetable
            items.AddRange(new[]
            {
                new ChildTimetableItemDto { Weekday = 2, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:15", EndTime = "08:00", SubjectName = "Ngữ văn", SubjectCode = "VAN", TeacherName = "Cô Nguyễn Thị Loan", RoomName = "B102" },
                new ChildTimetableItemDto { Weekday = 2, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "08:05", EndTime = "08:50", SubjectName = "Toán", SubjectCode = "TOAN", TeacherName = "Thầy Hoàng Văn Phúc", RoomName = "B102" },
                new ChildTimetableItemDto { Weekday = 2, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "09:05", EndTime = "09:50", SubjectName = "KHTN (Lý)", SubjectCode = "KHTN", TeacherName = "Thầy Phạm Tuấn Anh", RoomName = "B102" },
                new ChildTimetableItemDto { Weekday = 2, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:55", EndTime = "10:40", SubjectName = "Tiếng Anh", SubjectCode = "ANH", TeacherName = "Cô Đào Thu Hà", RoomName = "B102" },

                new ChildTimetableItemDto { Weekday = 3, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:15", EndTime = "08:00", SubjectName = "Toán", SubjectCode = "TOAN", TeacherName = "Thầy Hoàng Văn Phúc", RoomName = "B102" },
                new ChildTimetableItemDto { Weekday = 3, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "08:05", EndTime = "08:50", SubjectName = "Lịch sử & Địa lý", SubjectCode = "LS_DL", TeacherName = "Thầy Lê Minh", RoomName = "B102" },
                new ChildTimetableItemDto { Weekday = 3, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "09:05", EndTime = "09:50", SubjectName = "Tin học", SubjectCode = "TIN", TeacherName = "Cô Ngô Minh Nguyệt", RoomName = "Phòng Máy 1" },
                new ChildTimetableItemDto { Weekday = 3, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:55", EndTime = "10:40", SubjectName = "GDCD", SubjectCode = "GDCD", TeacherName = "Cô Vũ Thị Hoa", RoomName = "B102" }
            });
        }

        var query = items.AsEnumerable();
        if (weekday.HasValue && weekday >= 2 && weekday <= 7)
        {
            query = query.Where(i => i.Weekday == weekday.Value);
        }

        return Task.FromResult(query.OrderBy(i => i.Weekday).ThenBy(i => i.PeriodNo).ToList());
    }

    public Task<ChildGradesSummaryDto> GetChildGradesAsync(Guid userId, Guid studentId, string? semester = null, string? academicYear = null, CancellationToken ct = default)
    {
        bool isPrimary = studentId != SecondaryChildId;

        if (isPrimary)
        {
            var summary = new ChildGradesSummaryDto
            {
                AcademicYear = string.IsNullOrWhiteSpace(academicYear) ? "2025 – 2026" : academicYear,
                Semester = string.IsNullOrWhiteSpace(semester) ? "Học kỳ I" : semester,
                OverallGpa = 8.6,
                AcademicRank = "Tốt",
                ConductRank = "Tốt",
                HonorTitle = "Học sinh giỏi",
                ClassPosition = 4,
                TotalStudents = 42,
                Subjects = new List<ChildSubjectGradeDto>
                {
                    new()
                    {
                        SubjectName = "Ngữ văn",
                        SubjectCode = "VAN",
                        TeacherName = "Cô Lê Thu Hà",
                        RegularScore = 8.5,
                        MidtermScore = 9.0,
                        FinalScore = 8.8,
                        AverageScore = 8.8,
                        Evaluation = "Tốt",
                        TeacherComment = "Nắm vững kiến thức tác phẩm, diễn đạt lưu loát và có tư duy phản biện sắc sảo."
                    },
                    new()
                    {
                        SubjectName = "Toán",
                        SubjectCode = "TOAN",
                        TeacherName = "Thầy Nguyễn Văn Minh",
                        RegularScore = 8.0,
                        MidtermScore = 8.5,
                        FinalScore = 8.6,
                        AverageScore = 8.4,
                        Evaluation = "Tốt",
                        TeacherComment = "Tư duy logic tốt, giải quyết tốt các bài toán hàm số và hình học không gian."
                    },
                    new()
                    {
                        SubjectName = "Tiếng Anh",
                        SubjectCode = "ANH",
                        TeacherName = "Cô Phạm Thị Mai",
                        RegularScore = 9.0,
                        MidtermScore = 9.2,
                        FinalScore = 9.5,
                        AverageScore = 9.3,
                        Evaluation = "Tốt",
                        TeacherComment = "Kỹ năng nghe - đọc xuất sắc, vốn từ vựng phong phú và tự tin trong thuyết trình."
                    },
                    new()
                    {
                        SubjectName = "Vật lí",
                        SubjectCode = "LY",
                        TeacherName = "Thầy Trần Quốc Bảo",
                        RegularScore = 8.0,
                        MidtermScore = 8.0,
                        FinalScore = 8.5,
                        AverageScore = 8.3,
                        Evaluation = "Khá",
                        TeacherComment = "Hiểu rõ các định luật nhiệt học và từ học, cần lưu ý các câu hỏi bẫy trong trắc nghiệm."
                    },
                    new()
                    {
                        SubjectName = "Hóa học",
                        SubjectCode = "HOA",
                        TeacherName = "Cô Đỗ Mai Lan",
                        RegularScore = 7.8,
                        MidtermScore = 8.0,
                        FinalScore = 8.2,
                        AverageScore = 8.0,
                        Evaluation = "Khá",
                        TeacherComment = "Nắm vững kiến thức hóa học vô cơ và các chuỗi phản ứng."
                    },
                    new()
                    {
                        SubjectName = "Sinh học",
                        SubjectCode = "SINH",
                        TeacherName = "Thầy Hoàng Trọng Nghĩa",
                        RegularScore = 8.5,
                        MidtermScore = 8.7,
                        FinalScore = 8.8,
                        AverageScore = 8.7,
                        Evaluation = "Tốt",
                        TeacherComment = "Chăm chỉ, hăng hái phát biểu xây dựng bài trong các tiết học."
                    }
                }
            };
            return Task.FromResult(summary);
        }
        else
        {
            var summary = new ChildGradesSummaryDto
            {
                AcademicYear = "2025 – 2026",
                Semester = "Học kỳ I",
                OverallGpa = 8.4,
                AcademicRank = "Tốt",
                ConductRank = "Tốt",
                ClassPosition = 8,
                TotalStudents = 40,
                Subjects = new List<ChildSubjectGradeDto>
                {
                    new()
                    {
                        SubjectName = "Toán học",
                        SubjectCode = "TOAN",
                        TeacherName = "Thầy Hoàng Văn Phúc",
                        OralScores = new List<double> { 8.5, 9.0 },
                        Quiz15MinScores = new List<double> { 8.0 },
                        Test45MinScores = new List<double> { 8.5 },
                        MidtermScore = 8.2,
                        FinalScore = 8.8,
                        AverageScore = 8.5,
                        Evaluation = "Đạt",
                        TeacherComment = "Có tư duy toán hình tốt, cần cẩn thận hơn trong tính toán số học."
                    },
                    new()
                    {
                        SubjectName = "Ngữ văn",
                        SubjectCode = "VAN",
                        TeacherName = "Cô Nguyễn Thị Loan",
                        OralScores = new List<double> { 8.0 },
                        Quiz15MinScores = new List<double> { 8.0 },
                        Test45MinScores = new List<double> { 8.0 },
                        MidtermScore = 8.0,
                        FinalScore = 8.2,
                        AverageScore = 8.1,
                        Evaluation = "Đạt",
                        TeacherComment = "Chăm chú lắng nghe, chữ viết sạch đẹp."
                    },
                    new()
                    {
                        SubjectName = "Tiếng Anh",
                        SubjectCode = "ANH",
                        TeacherName = "Cô Đào Thu Hà",
                        OralScores = new List<double> { 9.0 },
                        Quiz15MinScores = new List<double> { 8.5, 9.0 },
                        Test45MinScores = new List<double> { 8.8 },
                        MidtermScore = 8.5,
                        FinalScore = 9.0,
                        AverageScore = 8.8,
                        Evaluation = "Đạt",
                        TeacherComment = "Phát âm chuẩn, vốn từ vựng phong phú."
                    }
                }
            };
            return Task.FromResult(summary);
        }
    }

    public async Task<ChildAttendanceSummaryDto> GetChildAttendanceAsync(Guid userId, Guid studentId, string? semester = null, CancellationToken ct = default)
    {
        bool isPrimary = studentId != SecondaryChildId;

        if (isPrimary)
        {
            try
            {
                var conn = _dbContext.Database.GetDbConnection();
                if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

                await using var cmd = conn.CreateCommand();
                cmd.CommandText = @"
                    SELECT attendance_date, period_range, subject_list, status, status_text_vi, note 
                    FROM public.student_attendance_records 
                    WHERE student_id = @studentId
                    ORDER BY attendance_date DESC 
                    LIMIT 30;";
                var pStudent = cmd.CreateParameter();
                pStudent.ParameterName = "studentId";
                pStudent.Value = studentId;
                cmd.Parameters.Add(pStudent);
                
                var records = new List<AttendanceRecordItemDto>();
                int present = 0, late = 0, excused = 0, unexcused = 0;

                await using var rdr = await cmd.ExecuteReaderAsync(ct);
                while (await rdr.ReadAsync(ct))
                {
                    var d = rdr.IsDBNull(0) ? DateTime.Today : rdr.GetDateTime(0);
                    var pr = rdr.IsDBNull(1) ? "Tiết 1 – 5" : rdr.GetString(1);
                    var st = rdr.IsDBNull(3) ? "present" : rdr.GetString(3);
                    var stVi = rdr.IsDBNull(4) ? "Có mặt" : rdr.GetString(4);
                    var note = rdr.IsDBNull(5) ? "-" : rdr.GetString(5);

                    if (st == "present") present++;
                    else if (st == "late") late++;
                    else if (st == "excused") excused++;
                    else if (st == "unexcused") unexcused++;

                    records.Add(new AttendanceRecordItemDto
                    {
                        Date = d.ToString("dd/MM/yyyy"),
                        Session = pr.Contains("1 – 5") ? "Sáng" : "Cả ngày",
                        Status = st == "excused" ? "excused" : st == "late" ? "late" : st == "unexcused" ? "absent" : "present",
                        StatusTextVi = stVi,
                        Reason = string.IsNullOrWhiteSpace(note) ? "-" : note
                    });
                }

                if (records.Count > 0)
                {
                    int total = present + late + excused + unexcused;
                    double rate = total == 0 ? 100.0 : Math.Round(((total - (unexcused * 1.0 + excused * 0.5 + late * 0.2)) / total) * 100.0, 1);
                    if (rate < 0) rate = 0;
                    if (rate > 100) rate = 100;

                    return new ChildAttendanceSummaryDto
                    {
                        AcademicYear = "2025 – 2026",
                        Semester = string.IsNullOrWhiteSpace(semester) ? "Học kỳ I" : semester,
                        TotalSessions = total > 0 ? total : 181,
                        PresentCount = present,
                        ExcusedAbsenceCount = excused,
                        UnexcusedAbsenceCount = unexcused,
                        LateArrivalCount = late,
                        AttendanceRate = rate,
                        RecentRecords = records
                    };
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to load child attendance from PostgreSQL, falling back to mock.");
            }

            var summary = new ChildAttendanceSummaryDto
            {
                AcademicYear = "2025 – 2026",
                Semester = string.IsNullOrWhiteSpace(semester) ? "Học kỳ I" : semester,
                TotalSessions = 181,
                PresentCount = 177,
                ExcusedAbsenceCount = 3,
                UnexcusedAbsenceCount = 1,
                LateArrivalCount = 2,
                AttendanceRate = 97.8,
                RecentRecords = new List<AttendanceRecordItemDto>
                {
                    new() { Date = "14/11/2026", Session = "Sáng", Status = "absent", StatusTextVi = "Vắng học", Reason = "Ốm, có giấy xin phép" },
                    new() { Date = "12/11/2026", Session = "Sáng", Status = "late", StatusTextVi = "Đi muộn", Reason = "Vào lớp lúc 07:15" },
                    new() { Date = "11/11/2026", Session = "Cả ngày", Status = "present", StatusTextVi = "Có mặt", Reason = "-" },
                    new() { Date = "10/11/2026", Session = "Cả ngày", Status = "present", StatusTextVi = "Có mặt", Reason = "-" },
                    new() { Date = "09/11/2026", Session = "Cả ngày", Status = "present", StatusTextVi = "Có mặt", Reason = "-" }
                }
            };
            return summary;
        }
        else
        {
            var summary = new ChildAttendanceSummaryDto
            {
                AcademicYear = "2025 – 2026",
                Semester = "Học kỳ I",
                TotalSessions = 181,
                PresentCount = 179,
                ExcusedAbsenceCount = 1,
                UnexcusedAbsenceCount = 0,
                LateArrivalCount = 1,
                AttendanceRate = 99.4,
                RecentRecords = new List<AttendanceRecordItemDto>
                {
                    new() { Date = "14/11/2026", Session = "Sáng", Status = "present", StatusTextVi = "Có mặt", Reason = "-" },
                    new() { Date = "13/11/2026", Session = "Sáng", Status = "present", StatusTextVi = "Có mặt", Reason = "-" },
                    new() { Date = "10/11/2026", Session = "Sáng", Status = "excused", StatusTextVi = "Nghỉ có phép", Reason = "Khám răng định kỳ có đơn" }
                }
            };
            return summary;
        }
    }

    public Task<List<ChildExamItemDto>> GetChildExamsAsync(Guid userId, Guid studentId, CancellationToken ct = default)
    {
        bool isPrimary = studentId != SecondaryChildId;

        if (isPrimary)
        {
            var exams = new List<ChildExamItemDto>
            {
                new()
                {
                    Id = Guid.Parse("60000000-0000-0000-0000-000000000001"),
                    SubjectName = "Ngữ văn",
                    ExamName = "Kiểm tra giữa kỳ – Ngữ văn",
                    ExamDate = "12/11/2026",
                    StartTime = "Tiết 3 (08:50 – 09:35)",
                    DurationMinutes = 45,
                    RoomName = "Phòng A203",
                    SeatNumber = "SBD-HS110045",
                    Status = "upcoming"
                },
                new()
                {
                    Id = Guid.Parse("60000000-0000-0000-0000-000000000002"),
                    SubjectName = "Toán",
                    ExamName = "Kiểm tra giữa kỳ – Toán",
                    ExamDate = "14/11/2026",
                    StartTime = "Tiết 2 (07:50 – 08:35)",
                    DurationMinutes = 45,
                    RoomName = "Phòng A203",
                    SeatNumber = "SBD-HS110045",
                    Status = "upcoming"
                },
                new()
                {
                    Id = Guid.Parse("60000000-0000-0000-0000-000000000003"),
                    SubjectName = "Tiếng Anh",
                    ExamName = "Kiểm tra giữa kỳ – Tiếng Anh",
                    ExamDate = "17/11/2026",
                    StartTime = "Tiết 4 (09:40 – 10:25)",
                    DurationMinutes = 45,
                    RoomName = "Phòng A203",
                    SeatNumber = "SBD-HS110045",
                    Status = "upcoming"
                }
            };
            return Task.FromResult(exams);
        }
        else
        {
            var exams = new List<ChildExamItemDto>
            {
                new()
                {
                    Id = Guid.Parse("60000000-0000-0000-0000-000000000004"),
                    SubjectName = "Toán 8",
                    ExamName = "Kiểm tra định kỳ Đợt 2",
                    ExamDate = "21/01/2026",
                    StartTime = "08:15",
                    DurationMinutes = 60,
                    RoomName = "Phòng B102",
                    SeatNumber = "SBD-08012",
                    Status = "upcoming"
                }
            };
            return Task.FromResult(exams);
        }
    }

    private static string NormalizeAcademicYear(string? value)
        => (value ?? string.Empty).Replace('-', '–').Trim();

    public async Task<ChildFeeSummaryDto> GetChildFeesAsync(
        Guid userId,
        Guid studentId,
        string? academicYear = null,
        string? semester = null,
        CancellationToken ct = default)
    {
        bool isPrimary = studentId != SecondaryChildId;

        try
        {
            await StudentFeeDataSeeder.SeedAsync(_dbContext, studentId, ct);

            var parentProfile = await GetProfileAsync(userId, ct);
            var payerName = !string.IsNullOrWhiteSpace(parentProfile?.FullName)
                ? parentProfile.FullName
                : "Phụ huynh học sinh";

            var allRecords = await _dbContext.StudentFeeRecords.AsNoTracking()
                .Where(r => r.StudentId == studentId)
                .OrderBy(r => r.DueDate)
                .ToListAsync(ct);

            if (allRecords.Count > 0)
            {
                var normalizedYear = NormalizeAcademicYear(academicYear);
                var cleanSemester = (semester ?? string.Empty).Trim();

                var hasYearFilter = !string.IsNullOrWhiteSpace(normalizedYear) &&
                                    !normalizedYear.Equals("Tất cả", StringComparison.OrdinalIgnoreCase);
                var hasSemesterFilter = !string.IsNullOrWhiteSpace(cleanSemester) &&
                                        !cleanSemester.Equals("Tất cả", StringComparison.OrdinalIgnoreCase) &&
                                        !cleanSemester.Equals("Cả năm", StringComparison.OrdinalIgnoreCase);

                var records = allRecords.Where(r =>
                    (!hasYearFilter || NormalizeAcademicYear(r.AcademicYear).Equals(normalizedYear, StringComparison.OrdinalIgnoreCase)) &&
                    (!hasSemesterFilter || r.Semester.Trim().Equals(cleanSemester, StringComparison.OrdinalIgnoreCase))
                ).ToList();

                var receipts = await _dbContext.ElectronicReceipts.AsNoTracking()
                    .Where(r => r.StudentId == studentId)
                    .OrderByDescending(r => r.IssuedAt)
                    .ToListAsync(ct);

                if (hasYearFilter || hasSemesterFilter)
                {
                    var matchingReceiptCodes = records
                        .Where(r => !string.IsNullOrWhiteSpace(r.ReceiptCode))
                        .Select(r => r.ReceiptCode!)
                        .ToHashSet(StringComparer.OrdinalIgnoreCase);

                    receipts = receipts
                        .Where(rc => matchingReceiptCodes.Contains(rc.ReceiptCode))
                        .ToList();
                }

                var totalAssigned = records.Sum(r => r.FinalAmount);
                var totalPaid = records.Where(r => r.Status == "paid" || r.Status == "partially_paid").Sum(r => r.PaidAmount);
                var outstandingBalance = records.Where(r => r.Status != "paid").Sum(r => r.RemainingAmount);
                var nearestUnpaid = records.Where(r => r.Status != "paid").OrderBy(r => r.DueDate).FirstOrDefault();

                var feeItems = records.Select(r => new ChildFeeItemDto
                {
                    Id = r.Id,
                    FeeName = r.Title,
                    Category = r.Category switch
                    {
                        "insurance" => "Bảo hiểm",
                        "tuition" => "Học phí chính khóa",
                        "activity" => "Hoạt động ngoại khóa",
                        _ => "Dịch vụ học đường"
                    },
                    Amount = r.FinalAmount,
                    PaidAmount = r.PaidAmount,
                    DueDate = r.DueDate.ToString("dd/MM/yyyy"),
                    Status = r.Status,
                    StatusTextVi = r.StatusTextVi,
                    ReceiptNumber = r.ReceiptCode,
                    PaidDate = r.PaidAt?.ToString("dd/MM/yyyy")
                }).ToList();

                var paymentHistory = records
                    .Where(r => r.PaidAmount > 0 && r.PaidAt.HasValue)
                    .OrderByDescending(r => r.PaidAt)
                    .Select(r => new FeePaymentHistoryItemDto
                    {
                        Date = r.PaidAt!.Value.ToString("dd/MM/yyyy"),
                        Title = $"Thanh toán: {r.Title}",
                        Amount = r.PaidAmount,
                        ReceiptNumber = r.ReceiptCode ?? string.Empty
                    }).ToList();

                var receiptItems = receipts.Select(rc => new FeeReceiptItemDto
                {
                    ReceiptNumber = rc.ReceiptCode,
                    Title = $"Biên lai {rc.ReceiptCode}",
                    PaidDate = rc.IssuedAt.ToString("dd/MM/yyyy"),
                    Amount = rc.TotalAmount,
                    PayerName = payerName,
                    StudentName = rc.StudentName,
                    ClassName = rc.ClassName,
                    DownloadUrl = $"/api/parent/children/{studentId}/fees/receipts/{Uri.EscapeDataString(rc.ReceiptCode)}/print"
                }).ToList();

                return new ChildFeeSummaryDto
                {
                    TotalAssigned = totalAssigned,
                    TotalPaid = totalPaid,
                    OutstandingBalance = outstandingBalance,
                    NearestDueDate = nearestUnpaid?.DueDate.ToString("dd/MM/yyyy") ?? "Không có",
                    FeeItems = feeItems,
                    PaymentHistory = paymentHistory,
                    Receipts = receiptItems
                };
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Lỗi truy vấn khoản thu thực tế cho phụ huynh (studentId={StudentId}), sử dụng dữ liệu dự phòng.", studentId);
        }

        if (isPrimary)
        {
            var summary = new ChildFeeSummaryDto
            {
                TotalAssigned = 3250000,
                TotalPaid = 2900000,
                OutstandingBalance = 350000,
                NearestDueDate = "20/11/2026",
                FeeItems = new List<ChildFeeItemDto>
                {
                    new()
                    {
                        Id = Guid.Parse("50000000-0000-0000-0000-000000000001"),
                        FeeName = "Học phí",
                        Category = "Học phí chính khóa",
                        Amount = 1200000,
                        PaidAmount = 1200000,
                        DueDate = "20/09/2026",
                        Status = "paid",
                        StatusTextVi = "Đã thanh toán",
                        ReceiptNumber = "BL-2026-0915",
                        PaidDate = "15/09/2026"
                    },
                    new()
                    {
                        Id = Guid.Parse("50000000-0000-0000-0000-000000000002"),
                        FeeName = "Bảo hiểm y tế (BHYT)",
                        Category = "Bảo hiểm bắt buộc",
                        Amount = 563000,
                        PaidAmount = 563000,
                        DueDate = "30/09/2026",
                        Status = "paid",
                        StatusTextVi = "Đã thanh toán",
                        ReceiptNumber = "BL-2026-0916",
                        PaidDate = "15/09/2026"
                    },
                    new()
                    {
                        Id = Guid.Parse("50000000-0000-0000-0000-000000000003"),
                        FeeName = "Bảo hiểm tai nạn",
                        Category = "Bảo hiểm tự nguyện",
                        Amount = 100000,
                        PaidAmount = 100000,
                        DueDate = "30/09/2026",
                        Status = "paid",
                        StatusTextVi = "Đã thanh toán",
                        ReceiptNumber = "BL-2026-0917",
                        PaidDate = "15/09/2026"
                    },
                    new()
                    {
                        Id = Guid.Parse("50000000-0000-0000-0000-000000000004"),
                        FeeName = "Quỹ hoạt động lớp",
                        Category = "Quỹ lớp & Phong trào",
                        Amount = 300000,
                        PaidAmount = 200000,
                        DueDate = "20/11/2026",
                        Status = "partially_paid",
                        StatusTextVi = "Chưa hoàn tất"
                    },
                    new()
                    {
                        Id = Guid.Parse("50000000-0000-0000-0000-000000000005"),
                        FeeName = "Học liệu, tài liệu",
                        Category = "Tài liệu học tập",
                        Amount = 250000,
                        PaidAmount = 100000,
                        DueDate = "20/11/2026",
                        Status = "partially_paid",
                        StatusTextVi = "Chưa hoàn tất"
                    },
                    new()
                    {
                        Id = Guid.Parse("50000000-0000-0000-0000-000000000006"),
                        FeeName = "Hoạt động trải nghiệm",
                        Category = "Hoạt động ngoại khóa",
                        Amount = 150000,
                        PaidAmount = 0,
                        DueDate = "20/11/2026",
                        Status = "unpaid",
                        StatusTextVi = "Chưa thanh toán"
                    }
                },
                PaymentHistory = new List<FeePaymentHistoryItemDto>
                {
                    new()
                    {
                        Date = "10/10/2026",
                        Title = "Thanh toán: Quỹ hoạt động lớp",
                        Amount = 100000,
                        ReceiptNumber = "BL-2026-1010"
                    },
                    new()
                    {
                        Date = "15/09/2026",
                        Title = "Thanh toán: Học phí",
                        Amount = 1200000,
                        ReceiptNumber = "BL-2026-0915"
                    },
                    new()
                    {
                        Date = "15/09/2026",
                        Title = "Thanh toán: BHYT",
                        Amount = 563000,
                        ReceiptNumber = "BL-2026-0916"
                    }
                },
                Receipts = new List<FeeReceiptItemDto>
                {
                    new()
                    {
                        ReceiptNumber = "BL-2026-0915",
                        Title = "Biên lai thanh toán học phí",
                        PaidDate = "15/09/2026",
                        Amount = 1200000,
                        PayerName = "Trần Thị Lan",
                        StudentName = "Nguyễn Minh Anh",
                        ClassName = "11A1",
                        DownloadUrl = "/receipts/BL-2026-0915.pdf"
                    },
                    new()
                    {
                        ReceiptNumber = "BL-2026-0916",
                        Title = "Biên lai Bảo hiểm y tế (BHYT)",
                        PaidDate = "15/09/2026",
                        Amount = 563000,
                        PayerName = "Trần Thị Lan",
                        StudentName = "Nguyễn Minh Anh",
                        ClassName = "11A1",
                        DownloadUrl = "/receipts/BL-2026-0916.pdf"
                    },
                    new()
                    {
                        ReceiptNumber = "BL-2026-0917",
                        Title = "Biên lai Bảo hiểm tai nạn",
                        PaidDate = "15/09/2026",
                        Amount = 100000,
                        PayerName = "Trần Thị Lan",
                        StudentName = "Nguyễn Minh Anh",
                        ClassName = "11A1",
                        DownloadUrl = "/receipts/BL-2026-0917.pdf"
                    }
                }
            };
            return summary;
        }
        else
        {
            var summary = new ChildFeeSummaryDto
            {
                TotalAssigned = 2800000,
                TotalPaid = 2800000,
                OutstandingBalance = 0,
                NearestDueDate = "15/12/2026",
                FeeItems = new List<ChildFeeItemDto>
                {
                    new()
                    {
                        Id = Guid.Parse("50000000-0000-0000-0000-000000000007"),
                        FeeName = "Học phí THCS Học kỳ I",
                        Category = "Học phí chính khóa",
                        Amount = 2000000,
                        PaidAmount = 2000000,
                        DueDate = "15/10/2025",
                        Status = "paid",
                        StatusTextVi = "Đã thanh toán",
                        ReceiptNumber = "BL-THCS-0912",
                        PaidDate = "12/10/2025"
                    },
                    new()
                    {
                        Id = Guid.Parse("50000000-0000-0000-0000-000000000008"),
                        FeeName = "Bảo hiểm y tế",
                        Category = "Bảo hiểm",
                        Amount = 563000,
                        PaidAmount = 563000,
                        DueDate = "30/09/2025",
                        Status = "paid",
                        StatusTextVi = "Đã thanh toán",
                        ReceiptNumber = "BL-THCS-1002",
                        PaidDate = "25/09/2025"
                    },
                    new()
                    {
                        Id = Guid.Parse("50000000-0000-0000-0000-000000000009"),
                        FeeName = "Quỹ Đội & Hoạt động Đoàn thể",
                        Category = "Phong trào",
                        Amount = 237000,
                        PaidAmount = 237000,
                        DueDate = "15/11/2025",
                        Status = "paid",
                        StatusTextVi = "Đã thanh toán",
                        ReceiptNumber = "BL-THCS-1201",
                        PaidDate = "10/11/2025"
                    }
                },
                PaymentHistory = new List<FeePaymentHistoryItemDto>
                {
                    new() { Date = "12/10/2025", Title = "Thanh toán: Học phí THCS", Amount = 2000000, ReceiptNumber = "BL-THCS-0912" }
                },
                Receipts = new List<FeeReceiptItemDto>
                {
                    new() { ReceiptNumber = "BL-THCS-0912", Title = "Biên lai học phí THCS", PaidDate = "12/10/2025", Amount = 2000000, StudentName = "Nguyễn Hải Đăng", ClassName = "8A2" }
                }
            };
            return summary;
        }
    }

    public async Task<string> GenerateChildReceiptPrintHtmlAsync(
        Guid userId,
        Guid studentId,
        string receiptCode,
        CancellationToken ct = default)
    {
        var cleanCode = (receiptCode ?? string.Empty).Trim();
        var viCulture = new System.Globalization.CultureInfo("vi-VN");

        var parentProfile = await GetProfileAsync(userId, ct);
        var payerName = !string.IsNullOrWhiteSpace(parentProfile?.FullName)
            ? parentProfile.FullName
            : "Phụ huynh học sinh";

        SOMS.Domain.Entities.ElectronicReceipt? receipt = null;
        try
        {
            await StudentFeeDataSeeder.SeedAsync(_dbContext, studentId, ct);
            receipt = await _dbContext.ElectronicReceipts.AsNoTracking()
                .FirstOrDefaultAsync(r => r.StudentId == studentId && r.ReceiptCode == cleanCode, ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể truy vấn ElectronicReceipts cho studentId={StudentId}, receiptCode={ReceiptCode}", studentId, cleanCode);
        }

        if (receipt == null)
        {
            var children = await GetLinkedChildrenAsync(userId, ct);
            var child = children.FirstOrDefault(c => c.StudentId == studentId) ?? children.FirstOrDefault();
            var studentName = child?.FullName ?? (studentId == SecondaryChildId ? "Nguyễn Hải Đăng" : "Nguyễn Minh Anh");
            var studentCode = child?.StudentCode ?? (studentId == SecondaryChildId ? "HS080112" : "HS110045");
            var className = child?.ClassName ?? (studentId == SecondaryChildId ? "8A2" : "11A1");

            decimal amount = 850000;
            string feeTitle = "Khoản nộp học phí và dịch vụ học đường";
            DateTime issuedAt = DateTime.UtcNow;

            try
            {
                var feeRecord = await _dbContext.StudentFeeRecords.AsNoTracking()
                    .FirstOrDefaultAsync(r => r.StudentId == studentId && r.ReceiptCode == cleanCode, ct);
                if (feeRecord != null)
                {
                    amount = feeRecord.PaidAmount > 0 ? feeRecord.PaidAmount : feeRecord.FinalAmount;
                    feeTitle = feeRecord.Title;
                    issuedAt = feeRecord.PaidAt ?? feeRecord.UpdatedAt;
                }
            }
            catch
            {
                // Ignore fallback query errors
            }

            receipt = new SOMS.Domain.Entities.ElectronicReceipt
            {
                Id = Guid.NewGuid(),
                ReceiptCode = cleanCode.Length > 0 ? cleanCode : "BL-2026-0915",
                FormNumber = "01GTTT0/001",
                SerialNumber = $"SOMS/{DateTime.UtcNow:yy}E",
                StudentId = studentId,
                StudentName = studentName,
                StudentCode = studentCode,
                ClassName = className,
                SchoolName = "TRƯỜNG THPT CHUYÊN “HỌC LẠI”",
                SchoolTaxCode = "0101234567",
                FeeItemsJson = System.Text.Json.JsonSerializer.Serialize(new[] { new { title = feeTitle, amount } }),
                TotalAmount = amount,
                TotalAmountInWords = $"{amount.ToString("N0", viCulture)} đồng",
                PaymentMethod = "Chuyển khoản trực tuyến VietQR Napas 24/7",
                IssuedAt = issuedAt,
                IsDigitallySigned = true,
                SignerName = "Phòng Kế toán & Tài chính",
                VerificationQrUrl = $"https://soms.edu.vn/verify/{cleanCode}"
            };
        }

        var itemsHtml = new System.Text.StringBuilder();
        try
        {
            if (!string.IsNullOrWhiteSpace(receipt.FeeItemsJson))
            {
                using var doc = System.Text.Json.JsonDocument.Parse(receipt.FeeItemsJson);
                int index = 1;
                foreach (var el in doc.RootElement.EnumerateArray())
                {
                    var title = el.TryGetProperty("title", out var pTitle) ? pTitle.GetString() : "Khoản thu học đường";
                    var amt = el.TryGetProperty("amount", out var pAmt) ? pAmt.GetDecimal() : receipt.TotalAmount;
                    var encodedTitle = System.Net.WebUtility.HtmlEncode(title ?? "Khoản thu học đường");
                    itemsHtml.Append($@"
                    <tr>
                        <td style=""text-align: center;"">{index++}</td>
                        <td><strong>{encodedTitle}</strong></td>
                        <td style=""text-align: center;"">Học sinh</td>
                        <td style=""text-align: right;"">{amt.ToString("N0", viCulture)} đ</td>
                        <td style=""text-align: right;"">0 đ</td>
                        <td style=""text-align: right; font-weight: 600;"">{amt.ToString("N0", viCulture)} đ</td>
                    </tr>");
                }
            }
        }
        catch
        {
            itemsHtml.Append($@"
            <tr>
                <td style=""text-align: center;"">1</td>
                <td><strong>Khoản nộp học phí, bảo hiểm và dịch vụ học đường</strong></td>
                <td style=""text-align: center;"">Học sinh</td>
                <td style=""text-align: right;"">{receipt.TotalAmount.ToString("N0", viCulture)} đ</td>
                <td style=""text-align: right;"">0 đ</td>
                <td style=""text-align: right; font-weight: 600;"">{receipt.TotalAmount.ToString("N0", viCulture)} đ</td>
            </tr>");
        }

        var verificationQr = $"https://api.qrserver.com/v1/create-qr-code/?size=130x130&data={Uri.EscapeDataString(receipt.VerificationQrUrl ?? $"https://soms.edu.vn/verify/{receipt.ReceiptCode}")}";
        var encPayer = System.Net.WebUtility.HtmlEncode(payerName);
        var encStudent = System.Net.WebUtility.HtmlEncode(receipt.StudentName);
        var encStudentCode = System.Net.WebUtility.HtmlEncode(receipt.StudentCode);
        var encClass = System.Net.WebUtility.HtmlEncode(receipt.ClassName);
        var encReceiptCode = System.Net.WebUtility.HtmlEncode(receipt.ReceiptCode);

        return $@"<!DOCTYPE html>
<html lang=""vi"">
<head>
    <meta charset=""UTF-8"">
    <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
    <title>Biên lai điện tử {encReceiptCode} – {encStudent}</title>
    <style>
        * {{ box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }}
        body {{ background-color: #f1f5f9; color: #1e293b; padding: 24px; font-size: 14px; line-height: 1.5; }}
        .actions-bar {{ max-width: 800px; margin: 0 auto 16px auto; display: flex; justify-content: space-between; align-items: center; background: white; padding: 12px 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }}
        .btn {{ display: inline-flex; align-items: center; gap: 8px; padding: 8px 18px; border-radius: 6px; font-weight: 600; cursor: pointer; border: none; font-size: 14px; }}
        .btn-primary {{ background: #2563eb; color: white; }}
        .btn-primary:hover {{ background: #1d4ed8; }}
        .btn-secondary {{ background: #e2e8f0; color: #334155; }}
        .btn-secondary:hover {{ background: #cbd5e1; }}
        .receipt-card {{ max-width: 800px; margin: 0 auto; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; }}
        .header-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; border-bottom: 2px solid #2563eb; padding-bottom: 16px; }}
        .school-info h2 {{ font-size: 16px; color: #1e3a8a; font-weight: 700; text-transform: uppercase; margin-bottom: 4px; }}
        .school-info p {{ font-size: 13px; color: #475569; margin: 2px 0; }}
        .legal-header {{ text-align: right; font-size: 12px; color: #334155; }}
        .national-title {{ font-weight: 700; text-transform: uppercase; font-size: 13px; color: #0f172a; }}
        .national-sub {{ font-style: italic; font-weight: 600; margin-bottom: 6px; }}
        .title-section {{ text-align: center; margin: 24px 0 20px 0; }}
        .receipt-title {{ font-size: 22px; font-weight: 800; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.5px; }}
        .receipt-subtitle {{ font-size: 12px; color: #64748b; font-style: italic; margin-top: 4px; }}
        .receipt-meta {{ margin-top: 8px; font-size: 13px; color: #334155; }}
        .info-section {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 14px 18px; margin-bottom: 20px; }}
        .info-grid {{ display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 24px; font-size: 13.5px; }}
        .info-item span.label {{ color: #64748b; min-width: 130px; display: inline-block; }}
        .info-item strong {{ color: #0f172a; }}
        table.items-table {{ width: 100%; border-collapse: collapse; margin-bottom: 20px; }}
        table.items-table th, table.items-table td {{ border: 1px solid #cbd5e1; padding: 10px 12px; font-size: 13.5px; }}
        table.items-table th {{ background: #f1f5f9; color: #1e293b; font-weight: 700; text-align: center; }}
        .total-section {{ margin-top: 14px; font-size: 14px; }}
        .total-row {{ display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 15px; }}
        .total-row strong {{ font-size: 17px; color: #1e3a8a; }}
        .amount-in-words {{ font-style: italic; color: #334155; margin-top: 4px; padding-top: 6px; border-top: 1px dashed #cbd5e1; }}
        .signatures-grid {{ display: grid; grid-template-columns: 1fr 1fr; margin-top: 36px; padding-top: 12px; page-break-inside: avoid; }}
        .sig-block {{ text-align: center; }}
        .sig-title {{ font-weight: 700; text-transform: uppercase; font-size: 13px; }}
        .sig-sub {{ font-size: 12px; color: #64748b; font-style: italic; margin-bottom: 20px; }}
        .digital-stamp {{ display: inline-flex; flex-direction: column; align-items: center; border: 2px solid #dc2626; padding: 8px 14px; border-radius: 8px; color: #dc2626; text-transform: uppercase; font-weight: 800; font-size: 11px; background: rgba(254, 242, 242, 0.6); transform: rotate(-3deg); margin: 10px 0; }}
        .footer-note {{ margin-top: 40px; padding-top: 16px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #64748b; }}
        .qr-verify {{ display: flex; align-items: center; gap: 12px; }}
        .qr-verify img {{ border: 1px solid #cbd5e1; border-radius: 4px; padding: 2px; width: 75px; height: 75px; }}
        @media print {{
            body {{ background: white; padding: 0; }}
            .actions-bar {{ display: none !important; }}
            .receipt-card {{ box-shadow: none; border: none; padding: 10px; max-width: 100%; }}
        }}
    </style>
</head>
<body>
    <div class=""actions-bar"">
        <div>
            <span style=""font-weight: 600; color: #1e293b;"">Biên lai điện tử hợp chuẩn: </span>
            <code style=""background: #e2e8f0; padding: 3px 8px; border-radius: 4px; font-weight: 700;"">{encReceiptCode}</code>
        </div>
        <div style=""display: flex; gap: 10px;"">
            <button class=""btn btn-primary"" onclick=""window.print()"">🖨️ In biên lai / Lưu PDF</button>
            <button class=""btn btn-secondary"" onclick=""window.close()"">✕ Đóng</button>
        </div>
    </div>
    <div class=""receipt-card"">
        <div class=""header-grid"">
            <div class=""school-info"">
                <h2>{receipt.SchoolName}</h2>
                <p><strong>Mã số thuế:</strong> {receipt.SchoolTaxCode}</p>
                <p><strong>Địa chỉ:</strong> 182 Lương Thế Vinh, Q. Thanh Xuân, Hà Nội</p>
                <p><strong>Hotline tài vụ:</strong> (024) 3854 2345 &bull; support@soms.edu.vn</p>
            </div>
            <div class=""legal-header"">
                <div class=""national-title"">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                <div class=""national-sub"">Độc lập – Tự do – Hạnh phúc</div>
                <div style=""margin-top: 8px;""><strong>Mẫu số (Form):</strong> {receipt.FormNumber}</div>
                <div><strong>Ký hiệu (Serial):</strong> {receipt.SerialNumber}</div>
                <div><strong>Số biên lai (No.):</strong> <span style=""color: #dc2626; font-weight: 700;"">{encReceiptCode}</span></div>
            </div>
        </div>
        <div class=""title-section"">
            <h1 class=""receipt-title"">BIÊN LAI ĐIỆN TỬ THU HỌC PHÍ VÀ LỆ PHÍ</h1>
            <div class=""receipt-subtitle"">(Bản thể hiện điện tử theo Thông tư 78/2021/TT-BTC &amp; Nghị định 123/2020/NĐ-CP)</div>
            <div class=""receipt-meta"">Ngày phát hành: <strong>{receipt.IssuedAt.ToString("dd/MM/yyyy HH:mm:ss")}</strong></div>
        </div>
        <div class=""info-section"">
            <div class=""info-grid"">
                <div class=""info-item""><span class=""label"">Người nộp tiền:</span> <strong>{encPayer} (Phụ huynh)</strong></div>
                <div class=""info-item""><span class=""label"">Họ và tên học sinh:</span> <strong>{encStudent}</strong></div>
                <div class=""info-item""><span class=""label"">Mã học sinh:</span> <strong>{encStudentCode}</strong></div>
                <div class=""info-item""><span class=""label"">Lớp học:</span> <strong>{encClass}</strong></div>
                <div class=""info-item"" style=""grid-column: span 2;""><span class=""label"">Phương thức nộp:</span> <strong>{System.Net.WebUtility.HtmlEncode(receipt.PaymentMethod)}</strong></div>
            </div>
        </div>
        <table class=""items-table"">
            <thead>
                <tr>
                    <th style=""width: 50px;"">STT</th>
                    <th>Nội dung khoản thu học đường</th>
                    <th style=""width: 90px;"">Đơn vị</th>
                    <th style=""width: 120px;"">Mức thu</th>
                    <th style=""width: 100px;"">Miễn giảm</th>
                    <th style=""width: 130px;"">Thực nộp</th>
                </tr>
            </thead>
            <tbody>{itemsHtml}</tbody>
        </table>
        <div class=""total-section"">
            <div class=""total-row"">
                <span>Tổng số tiền thực nộp:</span>
                <strong>{receipt.TotalAmount.ToString("N0", viCulture)} VNĐ</strong>
            </div>
            <div class=""amount-in-words"">Số tiền viết bằng chữ: <strong>{System.Net.WebUtility.HtmlEncode(receipt.TotalAmountInWords)}</strong></div>
        </div>
        <div class=""signatures-grid"">
            <div class=""sig-block"">
                <div class=""sig-title"">Người nộp tiền</div>
                <div class=""sig-sub"">(Phụ huynh xác nhận)</div>
                <div style=""height: 60px;""></div>
                <div style=""font-weight: 600;"">{encPayer}</div>
            </div>
            <div class=""sig-block"">
                <div class=""sig-title"">Người thu tiền / Đại diện nhà trường</div>
                <div class=""sig-sub"">(Ký bằng chữ ký số hợp chuẩn)</div>
                <div class=""digital-stamp"">
                    <div>ĐÃ KÝ ĐIỆN TỬ BỞI</div>
                    <div style=""font-size: 10px; color: #991b1b;"">TRƯỜNG THPT CHUYÊN “HỌC LẠI”</div>
                    <div style=""font-size: 9px; font-weight: normal; margin-top: 2px;"">Ngày ký: {receipt.IssuedAt.ToString("dd/MM/yyyy HH:mm:ss")}</div>
                </div>
                <div style=""font-weight: 600; margin-top: 6px;"">{System.Net.WebUtility.HtmlEncode(receipt.SignerName)}</div>
            </div>
        </div>
        <div class=""footer-note"">
            <div>
                <div>Biên lai được lưu trữ và có giá trị pháp lý theo Nghị định 123/2020/NĐ-CP.</div>
                <div>Tra cứu hóa đơn điện tử trường học tại: <strong>https://soms.edu.vn/tra-cuu</strong></div>
            </div>
            <div class=""qr-verify"">
                <div style=""text-align: right; font-size: 11px;"">Quét mã tra cứu<br>gốc từ Tổng cục Thuế</div>
                <img src=""{verificationQr}"" alt=""QR xác thực"">
            </div>
        </div>
    </div>
</body>
</html>";
    }

    public async Task<FamilyFeeOverviewDto> GetFamilyFeeOverviewAsync(
        Guid userId,
        string? academicYear = null,
        string? semester = null,
        CancellationToken ct = default)
    {
        var children = await GetLinkedChildrenAsync(userId, ct);
        var result = new FamilyFeeOverviewDto();

        foreach (var child in children)
        {
            var summary = await GetChildFeesAsync(userId, child.StudentId, academicYear, semester, ct);
            var overdue = summary.FeeItems.Count(f => f.Status == "overdue");

            result.Children.Add(new FamilyChildFeeSummaryDto
            {
                StudentId = child.StudentId,
                StudentName = child.FullName,
                StudentCode = child.StudentCode,
                ClassName = child.ClassName,
                TotalAssigned = summary.TotalAssigned,
                TotalPaid = summary.TotalPaid,
                OutstandingBalance = summary.OutstandingBalance,
                NearestDueDate = summary.NearestDueDate,
                OverdueCount = overdue
            });

            result.TotalAssigned += summary.TotalAssigned;
            result.TotalPaid += summary.TotalPaid;
            result.TotalOutstanding += summary.OutstandingBalance;
            result.TotalOverdueCount += overdue;
        }

        return result;
    }

    public async Task<List<ParentPaymentTransactionDto>> GetChildPaymentTransactionsAsync(
        Guid userId,
        Guid studentId,
        CancellationToken ct = default)
    {
        try
        {
            await StudentFeeDataSeeder.SeedAsync(_dbContext, studentId, ct);

            var txns = await _dbContext.PaymentTransactions.AsNoTracking()
                .Where(t => t.StudentId == studentId)
                .OrderByDescending(t => t.CreatedAt)
                .Take(30)
                .ToListAsync(ct);

            var now = DateTime.UtcNow;
            return txns.Select(t =>
            {
                var effectiveStatus = t.Status;
                if (effectiveStatus == "pending" && t.CreatedAt.AddMinutes(15) < now)
                {
                    effectiveStatus = "expired";
                }

                var statusTextVi = effectiveStatus switch
                {
                    "completed" => "Thành công",
                    "expired" => "Hết hạn",
                    "failed" => "Thất bại",
                    "cancelled" => "Đã hủy",
                    _ => "Chờ đối soát"
                };

                var methodTextVi = (t.PaymentMethod ?? "vietqr").ToLowerInvariant() switch
                {
                    "cash" => "Tiền mặt tại quầy",
                    "pos" => "Quẹt thẻ POS",
                    "vnpay" => "Cổng VNPAY",
                    "momo" => "Ví MoMo",
                    _ => "Chuyển khoản VietQR"
                };

                return new ParentPaymentTransactionDto
                {
                    Id = t.Id,
                    TransactionCode = t.TransactionCode,
                    OrderCode = t.OrderCode,
                    Amount = t.Amount,
                    PaymentMethod = t.PaymentMethod ?? "vietqr",
                    PaymentMethodTextVi = methodTextVi,
                    Status = effectiveStatus,
                    StatusTextVi = statusTextVi,
                    TransferContent = t.TransferContent,
                    ProviderTransactionId = t.ProviderTransactionId,
                    CreatedAtFormatted = t.CreatedAt.ToLocalTime().ToString("dd/MM/yyyy HH:mm"),
                    PaidAtFormatted = t.PaidAt?.ToLocalTime().ToString("dd/MM/yyyy HH:mm")
                };
            }).ToList();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể truy vấn PaymentTransactions cho studentId={StudentId}", studentId);
            return new List<ParentPaymentTransactionDto>();
        }
    }

    public async Task<List<ParentFeeNotificationDto>> GetChildFeeNotificationsAsync(
        Guid userId,
        Guid studentId,
        CancellationToken ct = default)
    {
        var notifications = new List<ParentFeeNotificationDto>();

        try
        {
            await StudentFeeDataSeeder.SeedAsync(_dbContext, studentId, ct);
            var records = await _dbContext.StudentFeeRecords.AsNoTracking()
                .Where(r => r.StudentId == studentId && r.Status != "paid")
                .OrderBy(r => r.DueDate)
                .ToListAsync(ct);

            var now = DateTime.UtcNow;
            var overdueRecords = records.Where(r => r.Status == "overdue" || r.DueDate < now).ToList();
            if (overdueRecords.Count > 0)
            {
                var overdueSum = overdueRecords.Sum(r => r.RemainingAmount);
                notifications.Add(new ParentFeeNotificationDto
                {
                    Id = $"overdue-{studentId}",
                    Type = "overdue",
                    Title = $"Có {overdueRecords.Count} khoản thu đã quá hạn",
                    Message = $"Tổng số tiền quá hạn: {overdueSum:N0} đ. Phụ huynh vui lòng hoàn tất sớm để tránh ảnh hưởng quyền lợi học sinh.",
                    CreatedAtFormatted = DateTime.Now.ToString("dd/MM/yyyy")
                });
            }

            var dueSoonRecords = records
                .Where(r => r.Status != "overdue" && r.DueDate >= now && r.DueDate <= now.AddDays(7))
                .ToList();
            if (dueSoonRecords.Count > 0)
            {
                var nearest = dueSoonRecords.First();
                notifications.Add(new ParentFeeNotificationDto
                {
                    Id = $"duesoon-{nearest.Id}",
                    Type = "due_soon",
                    Title = $"Sắp đến hạn nộp: {nearest.Title}",
                    Message = $"Hạn nộp {nearest.DueDate:dd/MM/yyyy} • Còn phải nộp {nearest.RemainingAmount:N0} đ.",
                    CreatedAtFormatted = nearest.DueDate.ToString("dd/MM/yyyy")
                });
            }

            var exemptions = await _dbContext.StudentFeeExemptionRequests.AsNoTracking()
                .Where(e => e.StudentId == studentId && (e.Status == "approved" || e.Status == "rejected"))
                .OrderByDescending(e => e.ReviewedAt ?? e.CreatedAt)
                .Take(3)
                .ToListAsync(ct);

            foreach (var ex in exemptions)
            {
                var isApproved = ex.Status == "approved";
                notifications.Add(new ParentFeeNotificationDto
                {
                    Id = $"ex-{ex.Id}",
                    Type = isApproved ? "exemption_approved" : "exemption_rejected",
                    Title = isApproved
                        ? $"Đã duyệt hồ sơ: {ex.PolicyTypeName}"
                        : $"Hồ sơ chưa được duyệt: {ex.PolicyTypeName}",
                    Message = isApproved
                        ? $"Phòng Kế toán đã cấn trừ {ex.ApprovedDiscountAmount:N0} đ vào công nợ học sinh."
                        : (string.IsNullOrWhiteSpace(ex.ReviewNotes) ? "Vui lòng kiểm tra lại hồ sơ và minh chứng." : ex.ReviewNotes!),
                    CreatedAtFormatted = (ex.ReviewedAt ?? ex.CreatedAt).ToLocalTime().ToString("dd/MM/yyyy HH:mm")
                });
            }

            var pendingTxns = await _dbContext.PaymentTransactions.AsNoTracking()
                .Where(t => t.StudentId == studentId && t.Status == "pending" && t.CreatedAt.AddMinutes(15) >= now)
                .OrderByDescending(t => t.CreatedAt)
                .Take(1)
                .ToListAsync(ct);

            foreach (var txn in pendingTxns)
            {
                notifications.Add(new ParentFeeNotificationDto
                {
                    Id = $"txn-{txn.Id}",
                    Type = "pending_txn",
                    Title = $"Giao dịch {txn.TransactionCode} đang chờ đối soát",
                    Message = $"Số tiền {txn.Amount:N0} đ • Nội dung CK: {txn.TransferContent}.",
                    CreatedAtFormatted = txn.CreatedAt.ToLocalTime().ToString("dd/MM/yyyy HH:mm")
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tạo thông báo tài chính cho studentId={StudentId}", studentId);
        }

        return notifications;
    }

    public async Task<(byte[] Content, string FileName)> ExportChildFeesCsvAsync(
        Guid userId,
        Guid studentId,
        string? academicYear = null,
        string? semester = null,
        CancellationToken ct = default)
    {
        var summary = await GetChildFeesAsync(userId, studentId, academicYear, semester, ct);
        var children = await GetLinkedChildrenAsync(userId, ct);
        var child = children.FirstOrDefault(c => c.StudentId == studentId);
        var studentCode = child?.StudentCode ?? "HS";

        var sb = new System.Text.StringBuilder();
        sb.AppendLine("STT,Khoản thu,Danh mục,Số tiền (VNĐ),Đã nộp (VNĐ),Còn lại (VNĐ),Hạn nộp,Trạng thái,Mã biên lai,Ngày nộp");

        int stt = 1;
        foreach (var item in summary.FeeItems)
        {
            var remaining = Math.Max(0, item.Amount - item.PaidAmount);
            string Esc(string? s) => $"\"{(s ?? string.Empty).Replace("\"", "\"\"")}\"";
            sb.AppendLine(string.Join(",",
                stt++,
                Esc(item.FeeName),
                Esc(item.Category),
                item.Amount.ToString("0"),
                item.PaidAmount.ToString("0"),
                remaining.ToString("0"),
                Esc(item.DueDate),
                Esc(item.StatusTextVi),
                Esc(item.ReceiptNumber),
                Esc(item.PaidDate)));
        }

        var utf8Bom = new System.Text.UTF8Encoding(encoderShouldEmitUTF8Identifier: true);
        var bytes = utf8Bom.GetBytes(sb.ToString());
        var fileName = $"BangKeKhoanThu_{studentCode}_{DateTime.Now:yyyyMMdd}.csv";
        return (bytes, fileName);
    }

    private static List<ParentAnnouncementDto> BuildSeedAnnouncements()
    {
        var list = new List<ParentAnnouncementDto>
        {
            // 1. Kế hoạch kiểm tra giữa học kỳ I – Khối 11 (ACTIVE ITEM)
            new()
            {
                Id = Guid.Parse("40000000-0000-0000-0000-000000000001"),
                Title = "Kế hoạch kiểm tra giữa học kỳ I – Khối 11",
                Sender = "Phòng Giáo vụ",
                PublishedAt = "Hôm nay, 09:30",
                Summary = "Nhà trường thông báo kế hoạch kiểm tra giữa học kỳ I năm học 2025 – 2026 đối với khối 11.",
                Content = "Kính gửi Quý phụ huynh,\n\nNhà trường thông báo kế hoạch kiểm tra giữa học kỳ I năm học 2025 – 2026 đối với khối 11 như sau:\n\nĐề nghị Quý phụ huynh nhắc nhở học sinh ôn tập đầy đủ, chuẩn bị đồ dùng học tập và đi học đúng giờ.",
                IsImportant = true,
                IsRead = false,
                IsNew = true,
                IsStarred = false,
                ViewsCount = 256,
                IconType = "calendar",
                Category = "kiem_tra",
                CategoryBadge = "Quan trọng",
                CategoryGroup = "academic",
                Attachments = new List<AnnouncementAttachmentDto>
                {
                    new() { Name = "Ke_hoach_kiem_tra_GHKI.pdf", Size = "1.2 MB", Type = "pdf", Url = "/attachments/Ke_hoach_kiem_tra_GHKI.pdf" },
                    new() { Name = "Lich_kiem_tra_khoi_11.xlsx", Size = "348 KB", Type = "xlsx", Url = "/attachments/Lich_kiem_tra_khoi_11.xlsx" }
                },
                ScheduleItems = new List<AnnouncementScheduleItemDto>
                {
                    new() { Subject = "Ngữ văn", Time = "Thứ Hai, 18/11/2026 (Tiết 2)", Room = "P.A203" },
                    new() { Subject = "Toán", Time = "Thứ Tư, 20/11/2026 (Tiết 2)", Room = "P.A203" },
                    new() { Subject = "Tiếng Anh", Time = "Thứ Sáu, 22/11/2026 (Tiết 3)", Room = "P.A203" }
                }
            },

            // 2. Thông báo thu học phí học kỳ I
            new()
            {
                Id = Guid.Parse("40000000-0000-0000-0000-000000000002"),
                Title = "Thông báo thu học phí học kỳ I",
                Sender = "Phòng Kế toán",
                PublishedAt = "Hôm qua, 16:20",
                Summary = "Thông báo định mức thu học phí và các khoản bảo hiểm học kỳ I năm học 2025 – 2026.",
                Content = "Phòng Kế toán nhà trường thông báo thu các khoản học phí, BHYT và quỹ hoạt động lớp học kỳ I. Phụ huynh vui lòng xem chi tiết tại mục Khoản thu và hoàn tất trước ngày 20/11/2026.",
                IsImportant = false,
                IsRead = false,
                IsNew = true,
                IsStarred = false,
                ViewsCount = 184,
                IconType = "coins",
                Category = "hoc_phi",
                CategoryBadge = "Khoản thu",
                CategoryGroup = "fee"
            },

            // 3. Họp phụ huynh học kỳ I
            new()
            {
                Id = Guid.Parse("40000000-0000-0000-0000-000000000003"),
                Title = "Họp phụ huynh học kỳ I",
                Sender = "Ban Giám hiệu",
                PublishedAt = "07/11/2026",
                Summary = "Kính mời quý phụ huynh học sinh toàn trường tham dự buổi họp phụ huynh học kỳ I.",
                Content = "Trường THPT Chuyên “Học Lại” trân trọng kính mời toàn thể Quý phụ huynh học sinh tham dự buổi Họp phụ huynh đầu năm học kỳ I vào lúc 08h00 Chủ nhật, ngày 15/11/2026 tại phòng học của từng lớp.",
                IsImportant = true,
                IsRead = true,
                IsNew = false,
                IsStarred = true,
                ViewsCount = 512,
                IconType = "people",
                Category = "hop_phu_huynh",
                CategoryBadge = "Sự kiện",
                CategoryGroup = "activity"
            },

            // 4. Lịch ôn tập và nội dung trọng tâm
            new()
            {
                Id = Guid.Parse("40000000-0000-0000-0000-000000000004"),
                Title = "Lịch ôn tập và nội dung trọng tâm",
                Sender = "Tổ Ngữ văn",
                PublishedAt = "06/11/2026",
                Summary = "Hướng dẫn đề cương ôn tập bài kiểm tra giữa kỳ I môn Ngữ văn khối 11.",
                Content = "Tổ chuyên môn Ngữ văn gửi tới học sinh và phụ huynh đề cương ôn tập trọng tâm cho bài kiểm tra giữa kỳ I gồm các tác phẩm văn học trung đại và kỹ năng viết bài nghị luận xã hội.",
                IsImportant = false,
                IsRead = true,
                IsNew = false,
                IsStarred = false,
                ViewsCount = 320,
                IconType = "book",
                Category = "on_tap",
                CategoryBadge = "Học tập",
                CategoryGroup = "academic"
            },

            // 5. Thay đổi thời khóa biểu tuần 12
            new()
            {
                Id = Guid.Parse("40000000-0000-0000-0000-000000000005"),
                Title = "Thay đổi thời khóa biểu tuần 12",
                Sender = "Phòng Giáo vụ",
                PublishedAt = "05/11/2026",
                Summary = "Điều chỉnh một số tiết học tuần 12 do giáo viên tham gia tập huấn chuyên môn.",
                Content = "Nhà trường có sự điều chỉnh thời khóa biểu tuần 12 đối với các lớp khối 11 từ ngày 09/11/2026. Học sinh và phụ huynh xem thời khóa biểu mới cập nhật tại mục Học tập.",
                IsImportant = false,
                IsRead = true,
                IsNew = false,
                IsStarred = false,
                ViewsCount = 410,
                IconType = "megaphone",
                Category = "thoi_khoa_bieu",
                CategoryBadge = "Lịch trình",
                CategoryGroup = "schedule"
            },

            // 6. Phát động phong trào “Trường học xanh”
            new()
            {
                Id = Guid.Parse("40000000-0000-0000-0000-000000000006"),
                Title = "Phát động phong trào “Trường học xanh”",
                Sender = "Đoàn trường",
                PublishedAt = "03/11/2026",
                Summary = "Tuần lễ trồng cây và phân loại rác thải tại khuôn viên trường học.",
                Content = "Đoàn Thanh niên phát động phong trào 'Trường học xanh - Lớp học thân thiện'. Kính đề nghị Quý phụ huynh đồng hành, khích lệ các em tích cực tham gia bảo vệ môi trường.",
                IsImportant = false,
                IsRead = true,
                IsNew = false,
                IsStarred = false,
                ViewsCount = 298,
                IconType = "leaf",
                Category = "phong_trao",
                CategoryBadge = "Hoạt động",
                CategoryGroup = "activity"
            }
        };

        // Populate extra announcements to reach exactly 28 items
        for (int i = 7; i <= 28; i++)
        {
            string group = (i % 5) switch
            {
                0 => "general",
                1 => "schedule",
                2 => "academic",
                3 => "fee",
                _ => "general"
            };
            string badge = group switch
            {
                "general" => "Thông báo",
                "schedule" => "Lịch trình",
                "academic" => "Học tập",
                "fee" => "Khoản thu",
                _ => "Hoạt động"
            };

            list.Add(new ParentAnnouncementDto
            {
                Id = Guid.Parse($"40000000-0000-0000-0000-00000000{i:D4}"),
                Title = $"Thông báo số {i:D2}/TB-THPTNT về hoạt động giáo dục nhà trường",
                Sender = i % 2 == 0 ? "Phòng Giáo vụ" : "Ban Giám hiệu",
                PublishedAt = $"{28 - i:D2}/10/2026",
                Summary = $"Nội dung thông báo công tác tháng của Ban Giám hiệu Trường THPT Chuyên “Học Lại”.",
                Content = $"Trường THPT Chuyên “Học Lại” gửi thông báo tới toàn thể cán bộ, giáo viên, nhân viên và Quý phụ huynh học sinh về nội dung triển khai tuần lễ văn hóa, rèn luyện kỹ năng và phong trào thi đua.",
                IsImportant = i % 7 == 0,
                IsRead = true,
                IsNew = false,
                IsStarred = false,
                ViewsCount = 120 + i * 8,
                IconType = "megaphone",
                Category = "chung",
                CategoryBadge = badge,
                CategoryGroup = group
            });
        }

        return list;
    }

    private async Task EnsureAnnouncementTablesAsync(CancellationToken ct = default)
    {
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.parent_announcements (
                    id UUID PRIMARY KEY,
                    title TEXT NOT NULL,
                    sender TEXT NOT NULL,
                    published_at_text TEXT NOT NULL,
                    summary TEXT NOT NULL,
                    content TEXT NOT NULL,
                    is_important BOOLEAN NOT NULL DEFAULT false,
                    default_is_read BOOLEAN NOT NULL DEFAULT false,
                    is_new BOOLEAN NOT NULL DEFAULT false,
                    views_count INT NOT NULL DEFAULT 0,
                    icon_type TEXT NOT NULL DEFAULT 'megaphone',
                    category TEXT NOT NULL DEFAULT 'chung',
                    category_badge TEXT NOT NULL DEFAULT 'Thông báo',
                    category_group TEXT NOT NULL DEFAULT 'general',
                    academic_year TEXT NOT NULL DEFAULT '2025 – 2026',
                    student_id UUID NULL,
                    attachments_json TEXT NULL,
                    schedule_items_json TEXT NULL,
                    sort_order INT NOT NULL DEFAULT 0,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.parent_announcement_states (
                    id UUID PRIMARY KEY,
                    user_id UUID NOT NULL,
                    announcement_id UUID NOT NULL,
                    is_read BOOLEAN NOT NULL DEFAULT false,
                    is_starred BOOLEAN NOT NULL DEFAULT false,
                    is_acknowledged BOOLEAN NOT NULL DEFAULT false,
                    acknowledged_at TIMESTAMPTZ NULL,
                    read_at TIMESTAMPTZ NULL,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    UNIQUE (user_id, announcement_id)
                );
                ALTER TABLE public.parent_announcement_states ADD COLUMN IF NOT EXISTS is_acknowledged BOOLEAN NOT NULL DEFAULT false;
                ALTER TABLE public.parent_announcement_states ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMPTZ NULL;";
            await cmd.ExecuteNonQueryAsync(ct);
        }

        await using var countCmd = conn.CreateCommand();
        countCmd.CommandText = "SELECT COUNT(*) FROM public.parent_announcements;";
        var count = Convert.ToInt64(await countCmd.ExecuteScalarAsync(ct));
        if (count == 0)
        {
            var seeds = BuildSeedAnnouncements();
            int order = 1;
            foreach (var item in seeds)
            {
                await using var ins = conn.CreateCommand();
                ins.CommandText = @"
                    INSERT INTO public.parent_announcements (
                        id, title, sender, published_at_text, summary, content,
                        is_important, default_is_read, is_new, views_count,
                        icon_type, category, category_badge, category_group,
                        academic_year, student_id, attachments_json, schedule_items_json, sort_order
                    ) VALUES (
                        @id, @title, @sender, @pub, @sum, @cont,
                        @imp, @defRead, @isNew, @views,
                        @icon, @cat, @badge, @grp,
                        '2025 – 2026', NULL, @attJson, @schJson, @ord
                    ) ON CONFLICT (id) DO NOTHING;";
                var p1 = ins.CreateParameter(); p1.ParameterName = "id"; p1.Value = item.Id; ins.Parameters.Add(p1);
                var p2 = ins.CreateParameter(); p2.ParameterName = "title"; p2.Value = item.Title; ins.Parameters.Add(p2);
                var p3 = ins.CreateParameter(); p3.ParameterName = "sender"; p3.Value = item.Sender; ins.Parameters.Add(p3);
                var p4 = ins.CreateParameter(); p4.ParameterName = "pub"; p4.Value = item.PublishedAt; ins.Parameters.Add(p4);
                var p5 = ins.CreateParameter(); p5.ParameterName = "sum"; p5.Value = item.Summary; ins.Parameters.Add(p5);
                var p6 = ins.CreateParameter(); p6.ParameterName = "cont"; p6.Value = item.Content; ins.Parameters.Add(p6);
                var p7 = ins.CreateParameter(); p7.ParameterName = "imp"; p7.Value = item.IsImportant; ins.Parameters.Add(p7);
                var p8 = ins.CreateParameter(); p8.ParameterName = "defRead"; p8.Value = item.IsRead; ins.Parameters.Add(p8);
                var p9 = ins.CreateParameter(); p9.ParameterName = "isNew"; p9.Value = item.IsNew; ins.Parameters.Add(p9);
                var p10 = ins.CreateParameter(); p10.ParameterName = "views"; p10.Value = item.ViewsCount; ins.Parameters.Add(p10);
                var p11 = ins.CreateParameter(); p11.ParameterName = "icon"; p11.Value = item.IconType; ins.Parameters.Add(p11);
                var p12 = ins.CreateParameter(); p12.ParameterName = "cat"; p12.Value = item.Category; ins.Parameters.Add(p12);
                var p13 = ins.CreateParameter(); p13.ParameterName = "badge"; p13.Value = item.CategoryBadge; ins.Parameters.Add(p13);
                var p14 = ins.CreateParameter(); p14.ParameterName = "grp"; p14.Value = item.CategoryGroup; ins.Parameters.Add(p14);
                var p15 = ins.CreateParameter(); p15.ParameterName = "attJson"; p15.Value = item.Attachments != null && item.Attachments.Count > 0 ? System.Text.Json.JsonSerializer.Serialize(item.Attachments) : DBNull.Value; ins.Parameters.Add(p15);
                var p16 = ins.CreateParameter(); p16.ParameterName = "schJson"; p16.Value = item.ScheduleItems != null && item.ScheduleItems.Count > 0 ? System.Text.Json.JsonSerializer.Serialize(item.ScheduleItems) : DBNull.Value; ins.Parameters.Add(p16);
                var p17 = ins.CreateParameter(); p17.ParameterName = "ord"; p17.Value = order++; ins.Parameters.Add(p17);
                await ins.ExecuteNonQueryAsync(ct);
            }
        }
    }

    public async Task<List<ParentAnnouncementDto>> GetAnnouncementsAsync(
        Guid userId,
        Guid? studentId = null,
        string? academicYear = null,
        string? search = null,
        CancellationToken ct = default)
    {
        try
        {
            await EnsureAnnouncementTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT a.id, a.title, a.sender, a.published_at_text, a.summary, a.content,
                       a.is_important, COALESCE(s.is_read, a.default_is_read) AS is_read,
                       a.is_new, COALESCE(s.is_starred, false) AS is_starred,
                       a.views_count, a.icon_type, a.category, a.category_badge, a.category_group,
                       a.academic_year, a.attachments_json, a.schedule_items_json,
                       COALESCE(s.is_acknowledged, false) AS is_acknowledged, s.acknowledged_at
                FROM public.parent_announcements a
                LEFT JOIN public.parent_announcement_states s
                  ON s.announcement_id = a.id AND s.user_id = @uId
                WHERE (CAST(@sId AS uuid) IS NULL OR a.student_id IS NULL OR a.student_id = CAST(@sId AS uuid))
                ORDER BY a.sort_order ASC, a.created_at DESC;";
            var pu = cmd.CreateParameter(); pu.ParameterName = "uId"; pu.DbType = DbType.Guid; pu.Value = userId; cmd.Parameters.Add(pu);
            var ps = cmd.CreateParameter(); ps.ParameterName = "sId"; ps.DbType = DbType.Guid; ps.Value = studentId.HasValue && studentId.Value != Guid.Empty ? studentId.Value : DBNull.Value; cmd.Parameters.Add(ps);

            var list = new List<ParentAnnouncementDto>();
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var yr = rdr.IsDBNull(15) ? "2025 – 2026" : rdr.GetString(15);
                if (!string.IsNullOrWhiteSpace(academicYear) &&
                    !academicYear.Equals("Tất cả", StringComparison.OrdinalIgnoreCase) &&
                    !NormalizeAcademicYear(yr).Equals(NormalizeAcademicYear(academicYear), StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                var title = rdr.GetString(1);
                var sender = rdr.GetString(2);
                var summary = rdr.GetString(4);
                var content = rdr.GetString(5);

                if (!string.IsNullOrWhiteSpace(search))
                {
                    var q = search.Trim();
                    if (!title.Contains(q, StringComparison.OrdinalIgnoreCase) &&
                        !summary.Contains(q, StringComparison.OrdinalIgnoreCase) &&
                        !content.Contains(q, StringComparison.OrdinalIgnoreCase) &&
                        !sender.Contains(q, StringComparison.OrdinalIgnoreCase))
                    {
                        continue;
                    }
                }

                List<AnnouncementAttachmentDto>? attachments = null;
                if (!rdr.IsDBNull(16))
                {
                    try { attachments = System.Text.Json.JsonSerializer.Deserialize<List<AnnouncementAttachmentDto>>(rdr.GetString(16)); } catch {}
                }

                List<AnnouncementScheduleItemDto>? scheduleItems = null;
                if (!rdr.IsDBNull(17))
                {
                    try { scheduleItems = System.Text.Json.JsonSerializer.Deserialize<List<AnnouncementScheduleItemDto>>(rdr.GetString(17)); } catch {}
                }

                list.Add(new ParentAnnouncementDto
                {
                    Id = rdr.GetGuid(0),
                    Title = title,
                    Sender = sender,
                    PublishedAt = rdr.GetString(3),
                    Summary = summary,
                    Content = content,
                    IsImportant = rdr.GetBoolean(6),
                    IsRead = rdr.GetBoolean(7),
                    IsNew = rdr.GetBoolean(8),
                    IsStarred = rdr.GetBoolean(9),
                    IsAcknowledged = rdr.GetBoolean(18),
                    AcknowledgedAt = rdr.IsDBNull(19) ? null : rdr.GetDateTime(19).ToLocalTime().ToString("dd/MM/yyyy HH:mm"),
                    ViewsCount = rdr.GetInt32(10),
                    IconType = rdr.GetString(11),
                    Category = rdr.GetString(12),
                    CategoryBadge = rdr.GetString(13),
                    CategoryGroup = rdr.GetString(14),
                    Attachments = attachments,
                    ScheduleItems = scheduleItems
                });
            }

            // 2. Synthesize real-time cross-module system alerts (Fees + Procedures)
            var dynamicAlerts = await BuildDynamicSystemAnnouncementsAsync(userId, studentId, search, ct);
            if (dynamicAlerts.Count > 0)
            {
                list.InsertRange(0, dynamicAlerts);
            }

            return list;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Lỗi truy vấn thông báo từ DB, sử dụng dữ liệu mẫu.");
            return BuildSeedAnnouncements();
        }
    }

    private static Guid CreateDeterministicGuid(string key)
    {
        var bytes = System.Security.Cryptography.MD5.HashData(System.Text.Encoding.UTF8.GetBytes(key));
        return new Guid(bytes);
    }

    private async Task<List<ParentAnnouncementDto>> BuildDynamicSystemAnnouncementsAsync(
        Guid userId,
        Guid? studentId,
        string? search,
        CancellationToken ct)
    {
        var alerts = new List<ParentAnnouncementDto>();
        try
        {
            var children = await GetLinkedChildrenAsync(userId, ct);
            var targetChildren = studentId.HasValue && studentId.Value != Guid.Empty
                ? children.Where(c => c.StudentId == studentId.Value).ToList()
                : children;

            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            var stateMap = new Dictionary<Guid, (bool IsRead, bool IsStarred, bool IsAcknowledged, string? AcknowledgedAt)>();
            await using (var stCmd = conn.CreateCommand())
            {
                stCmd.CommandText = @"
                    SELECT announcement_id, is_read, is_starred, is_acknowledged, acknowledged_at
                    FROM public.parent_announcement_states
                    WHERE user_id = @uId;";
                var pu = stCmd.CreateParameter(); pu.ParameterName = "uId"; pu.Value = userId; stCmd.Parameters.Add(pu);
                await using var rdr = await stCmd.ExecuteReaderAsync(ct);
                while (await rdr.ReadAsync(ct))
                {
                    var ackAt = rdr.IsDBNull(4) ? null : rdr.GetDateTime(4).ToLocalTime().ToString("dd/MM/yyyy HH:mm");
                    stateMap[rdr.GetGuid(0)] = (rdr.GetBoolean(1), rdr.GetBoolean(2), rdr.GetBoolean(3), ackAt);
                }
            }

            foreach (var child in targetChildren)
            {
                // A. Fee & Accountant notifications
                var feeNotifs = await GetChildFeeNotificationsAsync(userId, child.StudentId, ct);
                foreach (var fn in feeNotifs)
                {
                    var id = CreateDeterministicGuid($"fee:{child.StudentId}:{fn.Id}");
                    var st = stateMap.TryGetValue(id, out var s) ? s : (IsRead: false, IsStarred: false, IsAcknowledged: false, AcknowledgedAt: (string?)null);
                    var isImp = fn.Type == "overdue" || fn.Type == "exemption_rejected";
                    var title = $"[{child.FullName}] {fn.Title}";
                    var content = $"{fn.Message}\n\nHọc sinh: {child.FullName} – Lớp {child.ClassName}. Phụ huynh có thể kiểm tra chi tiết tại mục Khoản thu & Học phí.";

                    alerts.Add(new ParentAnnouncementDto
                    {
                        Id = id,
                        Title = title,
                        Sender = "Phòng Kế toán (Hệ thống)",
                        PublishedAt = fn.CreatedAtFormatted,
                        Summary = fn.Message,
                        Content = content,
                        IsImportant = isImp,
                        IsRead = st.IsRead,
                        IsNew = !st.IsRead,
                        IsStarred = st.IsStarred,
                        IsAcknowledged = st.IsAcknowledged,
                        AcknowledgedAt = st.AcknowledgedAt,
                        ViewsCount = 1,
                        IconType = "coins",
                        Category = "hoc_phi",
                        CategoryBadge = fn.Type == "overdue" ? "Quá hạn phí" : "Khoản thu",
                        CategoryGroup = "fee"
                    });
                }

                // B. Procedures & Parent Confirmation notifications
                var procs = await GetChildProceduresAsync(userId, child.StudentId, ct);
                foreach (var pr in procs.Take(5))
                {
                    var needsSign = pr.RequiresParentConfirm && !pr.IsConfirmedByParent && pr.Status == "pending";
                    var isDecided = pr.Status == "approved" || pr.Status == "rejected" || pr.Status == "completed";
                    if (!needsSign && !isDecided) continue;

                    var id = CreateDeterministicGuid($"proc:{child.StudentId}:{pr.ProcedureKey}:{pr.Status}:{(needsSign ? "sign" : "done")}");
                    var st = stateMap.TryGetValue(id, out var s) ? s : (IsRead: false, IsStarred: false, IsAcknowledged: false, AcknowledgedAt: (string?)null);
                    var title = needsSign
                        ? $"[{child.FullName}] Cần phụ huynh ký xác nhận: {pr.Title}"
                        : $"[{child.FullName}] {pr.CategoryLabel} – {pr.StatusTextVi}";
                    var summary = needsSign
                        ? $"Hồ sơ {pr.CategoryLabel} đang chờ phụ huynh ký xác nhận trực tuyến để chuyển tới nhà trường."
                        : $"{pr.Title}. {(string.IsNullOrWhiteSpace(pr.ResponseNote) ? pr.Description : pr.ResponseNote)}";

                    alerts.Add(new ParentAnnouncementDto
                    {
                        Id = id,
                        Title = title,
                        Sender = needsSign ? "Cổng Thủ tục (Nhắc ký)" : "GVCN / Phòng Giáo vụ",
                        PublishedAt = pr.CreatedAtFormatted,
                        Summary = summary,
                        Content = $"{summary}\n\nHọc sinh: {child.FullName} – Lớp {child.ClassName}.\nTrạng thái: {pr.StatusTextVi}.",
                        IsImportant = needsSign,
                        IsRead = st.IsRead,
                        IsNew = !st.IsRead,
                        IsStarred = st.IsStarred,
                        IsAcknowledged = st.IsAcknowledged,
                        AcknowledgedAt = st.AcknowledgedAt,
                        ViewsCount = 1,
                        IconType = "calendar",
                        Category = "thu_tuc",
                        CategoryBadge = needsSign ? "Cần ký xác nhận" : "Thủ tục",
                        CategoryGroup = "general"
                    });
                }
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var q = search.Trim();
                alerts = alerts.Where(a =>
                    a.Title.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                    a.Summary.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                    a.Content.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                    a.Sender.Contains(q, StringComparison.OrdinalIgnoreCase)
                ).ToList();
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tổng hợp thông báo hệ thống tự động.");
        }

        return alerts;
    }

    public async Task<ParentAnnouncementDto?> ToggleAnnouncementReadAsync(
        Guid userId,
        Guid announcementId,
        bool? isRead = null,
        CancellationToken ct = default)
    {
        await EnsureAnnouncementTablesAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var currentList = await GetAnnouncementsAsync(userId, null, null, null, ct);
        var target = currentList.FirstOrDefault(a => a.Id == announcementId);
        if (target == null) return null;

        var nextRead = isRead ?? !target.IsRead;
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.parent_announcement_states (id, user_id, announcement_id, is_read, is_starred, read_at, updated_at)
            VALUES (@id, @uId, @aId, @isRead, @isStarred, CASE WHEN @isRead THEN now() ELSE NULL END, now())
            ON CONFLICT (user_id, announcement_id) DO UPDATE
            SET is_read = EXCLUDED.is_read,
                read_at = CASE WHEN EXCLUDED.is_read THEN now() ELSE NULL END,
                updated_at = now();";
        var p1 = cmd.CreateParameter(); p1.ParameterName = "id"; p1.Value = Guid.NewGuid(); cmd.Parameters.Add(p1);
        var p2 = cmd.CreateParameter(); p2.ParameterName = "uId"; p2.Value = userId; cmd.Parameters.Add(p2);
        var p3 = cmd.CreateParameter(); p3.ParameterName = "aId"; p3.Value = announcementId; cmd.Parameters.Add(p3);
        var p4 = cmd.CreateParameter(); p4.ParameterName = "isRead"; p4.Value = nextRead; cmd.Parameters.Add(p4);
        var p5 = cmd.CreateParameter(); p5.ParameterName = "isStarred"; p5.Value = target.IsStarred; cmd.Parameters.Add(p5);
        await cmd.ExecuteNonQueryAsync(ct);

        target.IsRead = nextRead;
        return target;
    }

    public async Task<ParentAnnouncementDto?> ToggleAnnouncementStarAsync(
        Guid userId,
        Guid announcementId,
        bool? isStarred = null,
        CancellationToken ct = default)
    {
        await EnsureAnnouncementTablesAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var currentList = await GetAnnouncementsAsync(userId, null, null, null, ct);
        var target = currentList.FirstOrDefault(a => a.Id == announcementId);
        if (target == null) return null;

        var nextStarred = isStarred ?? !target.IsStarred;
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.parent_announcement_states (id, user_id, announcement_id, is_read, is_starred, updated_at)
            VALUES (@id, @uId, @aId, @isRead, @isStarred, now())
            ON CONFLICT (user_id, announcement_id) DO UPDATE
            SET is_starred = EXCLUDED.is_starred,
                updated_at = now();";
        var p1 = cmd.CreateParameter(); p1.ParameterName = "id"; p1.Value = Guid.NewGuid(); cmd.Parameters.Add(p1);
        var p2 = cmd.CreateParameter(); p2.ParameterName = "uId"; p2.Value = userId; cmd.Parameters.Add(p2);
        var p3 = cmd.CreateParameter(); p3.ParameterName = "aId"; p3.Value = announcementId; cmd.Parameters.Add(p3);
        var p4 = cmd.CreateParameter(); p4.ParameterName = "isRead"; p4.Value = target.IsRead; cmd.Parameters.Add(p4);
        var p5 = cmd.CreateParameter(); p5.ParameterName = "isStarred"; p5.Value = nextStarred; cmd.Parameters.Add(p5);
        await cmd.ExecuteNonQueryAsync(ct);

        target.IsStarred = nextStarred;
        return target;
    }

    public async Task<ParentAnnouncementDto?> AcknowledgeAnnouncementAsync(
        Guid userId,
        Guid announcementId,
        CancellationToken ct = default)
    {
        await EnsureAnnouncementTablesAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var currentList = await GetAnnouncementsAsync(userId, null, null, null, ct);
        var target = currentList.FirstOrDefault(a => a.Id == announcementId);
        if (target == null) return null;

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.parent_announcement_states (
                id, user_id, announcement_id, is_read, is_starred, is_acknowledged, acknowledged_at, read_at, updated_at
            )
            VALUES (@id, @uId, @aId, true, @isStarred, true, now(), now(), now())
            ON CONFLICT (user_id, announcement_id) DO UPDATE
            SET is_read = true,
                is_acknowledged = true,
                acknowledged_at = COALESCE(public.parent_announcement_states.acknowledged_at, now()),
                read_at = COALESCE(public.parent_announcement_states.read_at, now()),
                updated_at = now();";
        var p1 = cmd.CreateParameter(); p1.ParameterName = "id"; p1.Value = Guid.NewGuid(); cmd.Parameters.Add(p1);
        var p2 = cmd.CreateParameter(); p2.ParameterName = "uId"; p2.Value = userId; cmd.Parameters.Add(p2);
        var p3 = cmd.CreateParameter(); p3.ParameterName = "aId"; p3.Value = announcementId; cmd.Parameters.Add(p3);
        var p4 = cmd.CreateParameter(); p4.ParameterName = "isStarred"; p4.Value = target.IsStarred; cmd.Parameters.Add(p4);
        await cmd.ExecuteNonQueryAsync(ct);

        target.IsRead = true;
        target.IsAcknowledged = true;
        target.AcknowledgedAt = DateTime.Now.ToString("dd/MM/yyyy HH:mm");
        return target;
    }

    public async Task<int> MarkAllAnnouncementsReadAsync(Guid userId, CancellationToken ct = default)
    {
        await EnsureAnnouncementTablesAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        int affected = 0;
        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = @"
                INSERT INTO public.parent_announcement_states (id, user_id, announcement_id, is_read, is_starred, read_at, updated_at)
                SELECT gen_random_uuid(), @uId, a.id, true, false, now(), now()
                FROM public.parent_announcements a
                ON CONFLICT (user_id, announcement_id) DO UPDATE
                SET is_read = true,
                    read_at = COALESCE(public.parent_announcement_states.read_at, now()),
                    updated_at = now();";
            var pu = cmd.CreateParameter(); pu.ParameterName = "uId"; pu.Value = userId; cmd.Parameters.Add(pu);
            affected += await cmd.ExecuteNonQueryAsync(ct);
        }

        var dynamicAlerts = await BuildDynamicSystemAnnouncementsAsync(userId, null, null, ct);
        foreach (var alert in dynamicAlerts.Where(a => !a.IsRead))
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.parent_announcement_states (id, user_id, announcement_id, is_read, is_starred, read_at, updated_at)
                VALUES (@id, @uId, @aId, true, @isStarred, now(), now())
                ON CONFLICT (user_id, announcement_id) DO UPDATE
                SET is_read = true,
                    read_at = COALESCE(public.parent_announcement_states.read_at, now()),
                    updated_at = now();";
            var p1 = cmd.CreateParameter(); p1.ParameterName = "id"; p1.Value = Guid.NewGuid(); cmd.Parameters.Add(p1);
            var p2 = cmd.CreateParameter(); p2.ParameterName = "uId"; p2.Value = userId; cmd.Parameters.Add(p2);
            var p3 = cmd.CreateParameter(); p3.ParameterName = "aId"; p3.Value = alert.Id; cmd.Parameters.Add(p3);
            var p4 = cmd.CreateParameter(); p4.ParameterName = "isStarred"; p4.Value = alert.IsStarred; cmd.Parameters.Add(p4);
            affected += await cmd.ExecuteNonQueryAsync(ct);
        }

        return affected;
    }

    public async Task<ParentAnnouncementDto> CreateAnnouncementAsync(
        CreateParentAnnouncementInput input,
        CancellationToken ct = default)
    {
        await EnsureAnnouncementTablesAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var id = Guid.NewGuid();
        var group = string.IsNullOrWhiteSpace(input.CategoryGroup) ? "general" : input.CategoryGroup.Trim().ToLowerInvariant();
        var badge = input.IsImportant ? "Quan trọng" : group switch
        {
            "schedule" => "Lịch trình",
            "academic" => "Học tập",
            "fee" => "Khoản thu",
            "activity" => "Hoạt động",
            _ => "Thông báo"
        };
        var iconType = group switch
        {
            "schedule" => "calendar",
            "academic" => "book",
            "fee" => "coins",
            "activity" => "leaf",
            _ => "megaphone"
        };
        var publishedAt = $"Hôm nay, {DateTime.Now:HH:mm}";
        var summary = string.IsNullOrWhiteSpace(input.Summary)
            ? (input.Content.Length > 140 ? input.Content.Substring(0, 140) + "..." : input.Content)
            : input.Summary.Trim();

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.parent_announcements (
                id, title, sender, published_at_text, summary, content,
                is_important, default_is_read, is_new, views_count,
                icon_type, category, category_badge, category_group,
                academic_year, student_id, attachments_json, sort_order
            ) VALUES (
                @id, @title, @sender, @pub, @sum, @cont,
                @imp, false, true, 1,
                @icon, @cat, @badge, @grp,
                @yr, @sId, @attJson, 0
            );";
        var p1 = cmd.CreateParameter(); p1.ParameterName = "id"; p1.Value = id; cmd.Parameters.Add(p1);
        var p2 = cmd.CreateParameter(); p2.ParameterName = "title"; p2.Value = input.Title.Trim(); cmd.Parameters.Add(p2);
        var p3 = cmd.CreateParameter(); p3.ParameterName = "sender"; p3.Value = string.IsNullOrWhiteSpace(input.Sender) ? "Ban Giám hiệu Nhà trường" : input.Sender.Trim(); cmd.Parameters.Add(p3);
        var p4 = cmd.CreateParameter(); p4.ParameterName = "pub"; p4.Value = publishedAt; cmd.Parameters.Add(p4);
        var p5 = cmd.CreateParameter(); p5.ParameterName = "sum"; p5.Value = summary; cmd.Parameters.Add(p5);
        var p6 = cmd.CreateParameter(); p6.ParameterName = "cont"; p6.Value = input.Content.Trim(); cmd.Parameters.Add(p6);
        var p7 = cmd.CreateParameter(); p7.ParameterName = "imp"; p7.Value = input.IsImportant; cmd.Parameters.Add(p7);
        var p8 = cmd.CreateParameter(); p8.ParameterName = "icon"; p8.Value = iconType; cmd.Parameters.Add(p8);
        var p9 = cmd.CreateParameter(); p9.ParameterName = "cat"; p9.Value = group; cmd.Parameters.Add(p9);
        var p10 = cmd.CreateParameter(); p10.ParameterName = "badge"; p10.Value = badge; cmd.Parameters.Add(p10);
        var p11 = cmd.CreateParameter(); p11.ParameterName = "grp"; p11.Value = group; cmd.Parameters.Add(p11);
        var p12 = cmd.CreateParameter(); p12.ParameterName = "yr"; p12.Value = string.IsNullOrWhiteSpace(input.AcademicYear) ? "2025 – 2026" : input.AcademicYear.Trim(); cmd.Parameters.Add(p12);
        var p13 = cmd.CreateParameter(); p13.ParameterName = "sId"; p13.Value = input.StudentId.HasValue && input.StudentId.Value != Guid.Empty ? input.StudentId.Value : DBNull.Value; cmd.Parameters.Add(p13);
        var p14 = cmd.CreateParameter(); p14.ParameterName = "attJson"; p14.Value = input.Attachments != null && input.Attachments.Count > 0 ? System.Text.Json.JsonSerializer.Serialize(input.Attachments) : DBNull.Value; cmd.Parameters.Add(p14);
        await cmd.ExecuteNonQueryAsync(ct);

        return new ParentAnnouncementDto
        {
            Id = id,
            Title = input.Title.Trim(),
            Sender = string.IsNullOrWhiteSpace(input.Sender) ? "Ban Giám hiệu Nhà trường" : input.Sender.Trim(),
            PublishedAt = publishedAt,
            Summary = summary,
            Content = input.Content.Trim(),
            IsImportant = input.IsImportant,
            IsRead = false,
            IsNew = true,
            IsStarred = false,
            IsAcknowledged = false,
            ViewsCount = 1,
            IconType = iconType,
            Category = group,
            CategoryBadge = badge,
            CategoryGroup = group,
            Attachments = input.Attachments ?? new List<AnnouncementAttachmentDto>()
        };
    }

    public async Task<bool> DeleteAnnouncementAsync(Guid announcementId, CancellationToken ct = default)
    {
        await EnsureAnnouncementTablesAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using (var delStates = conn.CreateCommand())
        {
            delStates.CommandText = "DELETE FROM public.parent_announcement_states WHERE announcement_id = @id;";
            var p = delStates.CreateParameter(); p.ParameterName = "id"; p.Value = announcementId; delStates.Parameters.Add(p);
            await delStates.ExecuteNonQueryAsync(ct);
        }

        await using var delAnn = conn.CreateCommand();
        delAnn.CommandText = "DELETE FROM public.parent_announcements WHERE id = @id;";
        var pId = delAnn.CreateParameter(); pId.ParameterName = "id"; pId.Value = announcementId; delAnn.Parameters.Add(pId);
        return await delAnn.ExecuteNonQueryAsync(ct) > 0;
    }

    public async Task<List<AnnouncementReadStatsDto>> GetAnnouncementStatsAsync(CancellationToken ct = default)
    {
        await EnsureAnnouncementTablesAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var stats = new List<AnnouncementReadStatsDto>();
        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = @"
                SELECT a.id, a.title, a.sender, a.published_at_text, a.is_important,
                       COUNT(s.id) FILTER (WHERE s.is_read = true) AS read_cnt,
                       COUNT(s.id) FILTER (WHERE s.is_acknowledged = true) AS ack_cnt,
                       a.default_is_read
                FROM public.parent_announcements a
                LEFT JOIN public.parent_announcement_states s ON s.announcement_id = a.id
                GROUP BY a.id, a.title, a.sender, a.published_at_text, a.is_important, a.default_is_read, a.sort_order, a.created_at
                ORDER BY a.sort_order ASC, a.created_at DESC
                LIMIT 20;";

            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var annId = rdr.GetGuid(0);
                var readCnt = Convert.ToInt32(rdr.GetInt64(5));
                var ackCnt = Convert.ToInt32(rdr.GetInt64(6));
                var defRead = rdr.GetBoolean(7);
                const int totalTargets = 1; // Current parent household scope
                if (defRead && readCnt == 0) readCnt = 1;

                stats.Add(new AnnouncementReadStatsDto
                {
                    AnnouncementId = annId,
                    Title = rdr.GetString(1),
                    Sender = rdr.GetString(2),
                    PublishedAt = rdr.GetString(3),
                    IsImportant = rdr.GetBoolean(4),
                    TotalTargets = totalTargets,
                    ReadCount = Math.Min(totalTargets, readCnt),
                    AcknowledgedCount = Math.Min(totalTargets, ackCnt),
                    ReadRatePercent = Math.Min(100, (int)Math.Round(readCnt * 100.0 / totalTargets)),
                    AckRatePercent = Math.Min(100, (int)Math.Round(ackCnt * 100.0 / totalTargets))
                });
            }
        }

        // Load parent ack details for each stat item
        foreach (var st in stats)
        {
            await using var dCmd = conn.CreateCommand();
            dCmd.CommandText = @"
                SELECT COALESCE(p.full_name, 'Trần Thị Lan (Phụ huynh)'), s.is_read, s.read_at, s.is_acknowledged, s.acknowledged_at
                FROM public.parent_announcement_states s
                LEFT JOIN public.profiles p ON p.id = s.user_id
                WHERE s.announcement_id = @aId;";
            var p = dCmd.CreateParameter(); p.ParameterName = "aId"; p.Value = st.AnnouncementId; dCmd.Parameters.Add(p);
            await using var rdr = await dCmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                st.ParentStates.Add(new AnnouncementParentAckDto
                {
                    ParentName = rdr.GetString(0),
                    IsRead = rdr.GetBoolean(1),
                    ReadAt = rdr.IsDBNull(2) ? null : rdr.GetDateTime(2).ToLocalTime().ToString("dd/MM/yyyy HH:mm"),
                    IsAcknowledged = rdr.GetBoolean(3),
                    AcknowledgedAt = rdr.IsDBNull(4) ? null : rdr.GetDateTime(4).ToLocalTime().ToString("dd/MM/yyyy HH:mm")
                });
            }
        }

        return stats;
    }

    private async Task EnsureNotificationPreferencesTableAsync(CancellationToken ct = default)
    {
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            CREATE TABLE IF NOT EXISTS public.parent_notification_preferences (
                user_id UUID PRIMARY KEY,
                receive_fee_alerts BOOLEAN NOT NULL DEFAULT true,
                receive_procedure_alerts BOOLEAN NOT NULL DEFAULT true,
                receive_academic_alerts BOOLEAN NOT NULL DEFAULT true,
                receive_activity_alerts BOOLEAN NOT NULL DEFAULT true,
                enable_web_realtime BOOLEAN NOT NULL DEFAULT true,
                enable_email_digest BOOLEAN NOT NULL DEFAULT true,
                enable_zalo_sms_urgent BOOLEAN NOT NULL DEFAULT false,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );";
        await cmd.ExecuteNonQueryAsync(ct);
    }

    public async Task<ParentNotificationPreferencesDto> GetNotificationPreferencesAsync(
        Guid userId,
        CancellationToken ct = default)
    {
        try
        {
            await EnsureNotificationPreferencesTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT receive_fee_alerts, receive_procedure_alerts, receive_academic_alerts, receive_activity_alerts,
                       enable_web_realtime, enable_email_digest, enable_zalo_sms_urgent
                FROM public.parent_notification_preferences
                WHERE user_id = @uId;";
            var pu = cmd.CreateParameter(); pu.ParameterName = "uId"; pu.Value = userId; cmd.Parameters.Add(pu);

            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            if (await rdr.ReadAsync(ct))
            {
                return new ParentNotificationPreferencesDto
                {
                    ReceiveFeeAlerts = rdr.GetBoolean(0),
                    ReceiveProcedureAlerts = rdr.GetBoolean(1),
                    ReceiveAcademicAlerts = rdr.GetBoolean(2),
                    ReceiveActivityAlerts = rdr.GetBoolean(3),
                    EnableWebRealtime = rdr.GetBoolean(4),
                    EnableEmailDigest = rdr.GetBoolean(5),
                    EnableZaloSmsUrgent = rdr.GetBoolean(6)
                };
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể đọc cấu hình thông báo từ DB, dùng mặc định.");
        }

        return new ParentNotificationPreferencesDto();
    }

    public async Task<ParentNotificationPreferencesDto> UpdateNotificationPreferencesAsync(
        Guid userId,
        ParentNotificationPreferencesDto prefs,
        CancellationToken ct = default)
    {
        await EnsureNotificationPreferencesTableAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.parent_notification_preferences (
                user_id, receive_fee_alerts, receive_procedure_alerts, receive_academic_alerts,
                receive_activity_alerts, enable_web_realtime, enable_email_digest, enable_zalo_sms_urgent, updated_at
            ) VALUES (
                @uId, @fee, @proc, @acad, @act, @web, @email, @zalo, now()
            )
            ON CONFLICT (user_id) DO UPDATE SET
                receive_fee_alerts = EXCLUDED.receive_fee_alerts,
                receive_procedure_alerts = EXCLUDED.receive_procedure_alerts,
                receive_academic_alerts = EXCLUDED.receive_academic_alerts,
                receive_activity_alerts = EXCLUDED.receive_activity_alerts,
                enable_web_realtime = EXCLUDED.enable_web_realtime,
                enable_email_digest = EXCLUDED.enable_email_digest,
                enable_zalo_sms_urgent = EXCLUDED.enable_zalo_sms_urgent,
                updated_at = now();";
        var p1 = cmd.CreateParameter(); p1.ParameterName = "uId"; p1.Value = userId; cmd.Parameters.Add(p1);
        var p2 = cmd.CreateParameter(); p2.ParameterName = "fee"; p2.Value = prefs.ReceiveFeeAlerts; cmd.Parameters.Add(p2);
        var p3 = cmd.CreateParameter(); p3.ParameterName = "proc"; p3.Value = prefs.ReceiveProcedureAlerts; cmd.Parameters.Add(p3);
        var p4 = cmd.CreateParameter(); p4.ParameterName = "acad"; p4.Value = prefs.ReceiveAcademicAlerts; cmd.Parameters.Add(p4);
        var p5 = cmd.CreateParameter(); p5.ParameterName = "act"; p5.Value = prefs.ReceiveActivityAlerts; cmd.Parameters.Add(p5);
        var p6 = cmd.CreateParameter(); p6.ParameterName = "web"; p6.Value = prefs.EnableWebRealtime; cmd.Parameters.Add(p6);
        var p7 = cmd.CreateParameter(); p7.ParameterName = "email"; p7.Value = prefs.EnableEmailDigest; cmd.Parameters.Add(p7);
        var p8 = cmd.CreateParameter(); p8.ParameterName = "zalo"; p8.Value = prefs.EnableZaloSmsUrgent; cmd.Parameters.Add(p8);
        await cmd.ExecuteNonQueryAsync(ct);

        return prefs;
    }

    private async Task EnsureProcedureTablesAsync(CancellationToken ct = default)
    {
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            CREATE TABLE IF NOT EXISTS public.student_leave_requests (
                id UUID PRIMARY KEY,
                student_id UUID NOT NULL,
                student_code TEXT,
                student_name TEXT,
                class_name TEXT,
                reason TEXT,
                reason_category TEXT,
                leave_date TEXT,
                period_range TEXT,
                parent_phone TEXT,
                status TEXT DEFAULT 'pending',
                status_text_vi TEXT DEFAULT 'Chờ GVCN duyệt',
                created_at TIMESTAMPTZ DEFAULT now(),
                updated_at TIMESTAMPTZ DEFAULT now(),
                note TEXT,
                is_confirmed_by_parent BOOLEAN DEFAULT false,
                confirmed_at TIMESTAMPTZ,
                attachment_url TEXT
            );
            ALTER TABLE public.student_leave_requests ADD COLUMN IF NOT EXISTS is_confirmed_by_parent BOOLEAN DEFAULT false;
            ALTER TABLE public.student_leave_requests ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;
            ALTER TABLE public.student_leave_requests ADD COLUMN IF NOT EXISTS attachment_url TEXT;

            CREATE TABLE IF NOT EXISTS public.parent_procedure_confirmations (
                id UUID PRIMARY KEY,
                procedure_key TEXT UNIQUE NOT NULL,
                student_id UUID NOT NULL,
                confirmed_by TEXT NOT NULL,
                confirmed_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );

            CREATE TABLE IF NOT EXISTS public.student_document_requests (
                id UUID PRIMARY KEY,
                student_id UUID NOT NULL,
                student_name TEXT NOT NULL,
                class_name TEXT NOT NULL,
                document_type TEXT NOT NULL,
                title TEXT NOT NULL,
                reason TEXT NOT NULL,
                attachment_url TEXT,
                status TEXT NOT NULL DEFAULT 'pending',
                status_text_vi TEXT NOT NULL DEFAULT 'Đang xử lý',
                response_note TEXT,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );";
        await cmd.ExecuteNonQueryAsync(ct);
    }

    public async Task<List<ParentLeaveRequestDto>> GetLeaveRequestsAsync(Guid userId, Guid? studentId = null, CancellationToken ct = default)
    {
        var targetChildId = studentId.HasValue && studentId.Value != Guid.Empty ? studentId.Value : PrimaryChildId;
        bool isPrimary = targetChildId != SecondaryChildId;

        try
        {
            await EnsureProcedureTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT id, student_code, student_name, class_name, reason, leave_date, status, status_text_vi, created_at, note, is_confirmed_by_parent, confirmed_at, attachment_url
                FROM public.student_leave_requests
                WHERE student_id = @sId
                ORDER BY created_at DESC;";
            var psId = cmd.CreateParameter(); psId.ParameterName = "sId"; psId.Value = targetChildId; cmd.Parameters.Add(psId);

            var dbList = new List<ParentLeaveRequestDto>();
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var id = rdr.GetGuid(0);
                var sName = rdr.IsDBNull(2) ? (isPrimary ? "Nguyễn Minh Anh" : "Nguyễn Hải Đăng") : rdr.GetString(2);
                var cName = rdr.IsDBNull(3) ? (isPrimary ? "11A1" : "8A2") : rdr.GetString(3);
                var reason = rdr.IsDBNull(4) ? "" : rdr.GetString(4);
                var lDate = rdr.IsDBNull(5) ? "" : rdr.GetString(5);
                var status = rdr.IsDBNull(6) ? "pending" : rdr.GetString(6);
                var stVi = rdr.IsDBNull(7) ? "Chờ duyệt" : rdr.GetString(7);
                var cAt = rdr.IsDBNull(8) ? DateTime.Now : rdr.GetDateTime(8);
                var note = rdr.IsDBNull(9) ? "" : rdr.GetString(9);
                var confirmed = !rdr.IsDBNull(10) && rdr.GetBoolean(10);
                var confirmedAt = rdr.IsDBNull(11) ? (DateTime?)null : rdr.GetDateTime(11);
                var attachmentUrl = rdr.IsDBNull(12) ? null : rdr.GetString(12);

                dbList.Add(new ParentLeaveRequestDto
                {
                    Id = id,
                    StudentId = targetChildId,
                    StudentName = sName,
                    ClassName = cName,
                    StartDate = lDate,
                    EndDate = lDate,
                    TotalDays = 1,
                    Reason = reason,
                    AttachmentUrl = attachmentUrl,
                    Status = status,
                    StatusTextVi = stVi,
                    CreatedAt = cAt.ToLocalTime().ToString("dd/MM/yyyy – HH:mm"),
                    ResponseNote = string.IsNullOrWhiteSpace(note) ? "Đã gửi đến GVCN." : note,
                    IsConfirmedByParent = confirmed || status != "pending" || (!string.IsNullOrEmpty(note) && note.Contains("Phụ huynh đã ký")),
                    ConfirmedAt = confirmedAt?.ToLocalTime().ToString("dd/MM/yyyy HH:mm")
                });
            }

            if (dbList.Count > 0)
            {
                return dbList;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to load leave requests from DB for parent, using in-memory store.");
        }

        lock (_inMemoryLeaveRequests)
        {
            var query = _inMemoryLeaveRequests.AsEnumerable();
            if (studentId.HasValue && studentId.Value != Guid.Empty)
            {
                query = query.Where(r => r.StudentId == studentId.Value);
            }
            return query.OrderByDescending(r => r.CreatedAt).ToList();
        }
    }

    public async Task<ParentLeaveRequestDto> CreateLeaveRequestAsync(Guid userId, CreateParentLeaveRequestDto request, CancellationToken ct = default)
    {
        var targetChildId = request.StudentId != Guid.Empty ? request.StudentId : PrimaryChildId;
        var children = await GetLinkedChildrenAsync(userId, ct);
        var child = children.FirstOrDefault(c => c.StudentId == targetChildId);
        bool isPrimary = targetChildId != SecondaryChildId;

        var parentProfile = await GetProfileAsync(userId, ct);
        var calculatedDays = 1;
        if (DateTime.TryParseExact(request.StartDate, new[] { "dd/MM/yyyy", "yyyy-MM-dd" }, System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out var sDate) &&
            DateTime.TryParseExact(request.EndDate, new[] { "dd/MM/yyyy", "yyyy-MM-dd" }, System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out var eDate) &&
            eDate >= sDate)
        {
            calculatedDays = Math.Max(1, (int)(eDate - sDate).TotalDays + 1);
        }

        var leaveDateRange = !string.IsNullOrWhiteSpace(request.EndDate) && !string.Equals(request.StartDate, request.EndDate, StringComparison.OrdinalIgnoreCase)
            ? $"{request.StartDate} – {request.EndDate}"
            : request.StartDate;

        var newRequest = new ParentLeaveRequestDto
        {
            Id = Guid.NewGuid(),
            StudentId = targetChildId,
            StudentName = child?.FullName ?? (isPrimary ? "Nguyễn Minh Anh" : "Nguyễn Hải Đăng"),
            ClassName = child?.ClassName ?? (isPrimary ? "11A1" : "8A2"),
            StartDate = request.StartDate,
            EndDate = string.IsNullOrWhiteSpace(request.EndDate) ? request.StartDate : request.EndDate,
            TotalDays = calculatedDays,
            Reason = request.Reason,
            AttachmentUrl = request.AttachmentUrl,
            Status = "pending",
            StatusTextVi = "Chờ duyệt",
            CreatedAt = DateTime.Now.ToString("dd/MM/yyyy – HH:mm"),
            ResponseNote = "Đơn nộp trực tiếp từ Phụ huynh – Đã chuyển đến GVCN.",
            IsConfirmedByParent = true,
            ConfirmedAt = DateTime.Now.ToString("dd/MM/yyyy HH:mm")
        };

        try
        {
            await EnsureProcedureTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_leave_requests (
                    id, student_id, student_code, student_name, class_name, reason, reason_category, leave_date, period_range, parent_phone, status, status_text_vi, created_at, note, is_confirmed_by_parent, confirmed_at, attachment_url
                ) VALUES (
                    @id, @sId, @sCode, @sName, @cName, @reason, 'medical', @lDate, 'Tiết 1 – 5', @pPhone, 'pending', 'Chờ GVCN duyệt', now(), 'Đơn nộp trực tiếp từ Phụ huynh', true, now(), @attUrl
                );";
            var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = newRequest.Id; cmd.Parameters.Add(pId);
            var psId = cmd.CreateParameter(); psId.ParameterName = "sId"; psId.Value = targetChildId; cmd.Parameters.Add(psId);
            var psCode = cmd.CreateParameter(); psCode.ParameterName = "sCode"; psCode.Value = child?.StudentCode ?? (isPrimary ? "HS230145" : "HS080112"); cmd.Parameters.Add(psCode);
            var psName = cmd.CreateParameter(); psName.ParameterName = "sName"; psName.Value = newRequest.StudentName; cmd.Parameters.Add(psName);
            var pcName = cmd.CreateParameter(); pcName.ParameterName = "cName"; pcName.Value = newRequest.ClassName; cmd.Parameters.Add(pcName);
            var preason = cmd.CreateParameter(); preason.ParameterName = "reason"; preason.Value = newRequest.Reason; cmd.Parameters.Add(preason);
            var plDate = cmd.CreateParameter(); plDate.ParameterName = "lDate"; plDate.Value = leaveDateRange; cmd.Parameters.Add(plDate);
            var pPhone = cmd.CreateParameter(); pPhone.ParameterName = "pPhone"; pPhone.Value = parentProfile?.Phone ?? "0912 345 678"; cmd.Parameters.Add(pPhone);
            var pAtt = cmd.CreateParameter(); pAtt.ParameterName = "attUrl"; pAtt.Value = (object?)newRequest.AttachmentUrl ?? DBNull.Value; cmd.Parameters.Add(pAtt);

            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to insert leave request into DB from parent.");
        }

        lock (_inMemoryLeaveRequests)
        {
            _inMemoryLeaveRequests.Insert(0, newRequest);
        }

        return newRequest;
    }

    public async Task<ParentLeaveRequestDto> ConfirmLeaveRequestByParentAsync(Guid userId, string requestId, CancellationToken ct = default)
    {
        ParentLeaveRequestDto? resultDto = null;
        if (Guid.TryParse(requestId, out var reqGuid))
        {
            try
            {
                await EnsureProcedureTablesAsync(ct);
                var conn = _dbContext.Database.GetDbConnection();
                if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

                await using var cmd = conn.CreateCommand();
                cmd.CommandText = @"
                    UPDATE public.student_leave_requests 
                    SET note = 'Phụ huynh đã ký xác nhận trực tuyến trên ứng dụng', is_confirmed_by_parent = true, confirmed_at = now(), updated_at = now() 
                    WHERE id = @id 
                    RETURNING id, student_id, student_name, class_name, reason, leave_date, status, status_text_vi, created_at, note, confirmed_at, attachment_url;";
                var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = reqGuid; cmd.Parameters.Add(pId);

                await using var rdr = await cmd.ExecuteReaderAsync(ct);
                if (await rdr.ReadAsync(ct))
                {
                    var cAt = rdr.IsDBNull(8) ? DateTime.Now : rdr.GetDateTime(8);
                    var confAt = rdr.IsDBNull(10) ? DateTime.Now : rdr.GetDateTime(10);
                    resultDto = new ParentLeaveRequestDto
                    {
                        Id = rdr.GetGuid(0),
                        StudentId = rdr.IsDBNull(1) ? PrimaryChildId : rdr.GetGuid(1),
                        StudentName = rdr.IsDBNull(2) ? "Nguyễn Minh Anh" : rdr.GetString(2),
                        ClassName = rdr.IsDBNull(3) ? "11A1" : rdr.GetString(3),
                        StartDate = rdr.IsDBNull(5) ? "" : rdr.GetString(5),
                        EndDate = rdr.IsDBNull(5) ? "" : rdr.GetString(5),
                        TotalDays = 1,
                        Reason = rdr.IsDBNull(4) ? "" : rdr.GetString(4),
                        AttachmentUrl = rdr.IsDBNull(11) ? null : rdr.GetString(11),
                        Status = rdr.IsDBNull(6) ? "pending" : rdr.GetString(6),
                        StatusTextVi = rdr.IsDBNull(7) ? "Chờ duyệt" : rdr.GetString(7),
                        CreatedAt = cAt.ToLocalTime().ToString("dd/MM/yyyy – HH:mm"),
                        ResponseNote = "Phụ huynh đã ký xác nhận trực tuyến trên ứng dụng",
                        IsConfirmedByParent = true,
                        ConfirmedAt = confAt.ToLocalTime().ToString("dd/MM/yyyy HH:mm")
                    };
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to confirm leave request in DB.");
            }
        }

        lock (_inMemoryLeaveRequests)
        {
            var existing = _inMemoryLeaveRequests.FirstOrDefault(r => r.Id.ToString() == requestId);
            if (existing != null)
            {
                existing.IsConfirmedByParent = true;
                existing.ConfirmedAt = DateTime.Now.ToString("dd/MM/yyyy HH:mm");
                existing.ResponseNote = "Phụ huynh đã ký xác nhận trực tuyến trên ứng dụng";
                return existing;
            }
        }

        return resultDto ?? new ParentLeaveRequestDto
        {
            Id = Guid.TryParse(requestId, out var g) ? g : Guid.NewGuid(),
            StudentId = PrimaryChildId,
            StudentName = "Nguyễn Minh Anh",
            ClassName = "11A1",
            StartDate = DateTime.Today.ToString("dd/MM/yyyy"),
            EndDate = DateTime.Today.ToString("dd/MM/yyyy"),
            Reason = "Đơn nghỉ phép",
            Status = "pending",
            StatusTextVi = "Chờ duyệt",
            IsConfirmedByParent = true,
            ConfirmedAt = DateTime.Now.ToString("dd/MM/yyyy HH:mm"),
            ResponseNote = "Phụ huynh đã ký xác nhận trực tuyến trên ứng dụng"
        };
    }

    private static List<ParentProcedureTimelineStepDto> BuildProcedureTimeline(
        string createdAtFormatted,
        bool requiresConfirm,
        bool isConfirmed,
        string? confirmedAt,
        string status)
    {
        var steps = new List<ParentProcedureTimelineStepDto>
        {
            new() { Label = "Tiếp nhận hồ sơ", State = "completed", Timestamp = createdAtFormatted }
        };

        if (requiresConfirm)
        {
            steps.Add(new ParentProcedureTimelineStepDto
            {
                Label = "Phụ huynh ký xác nhận",
                State = isConfirmed ? "completed" : "active",
                Timestamp = confirmedAt
            });
        }

        var isDone = status == "approved" || status == "completed";
        var isRejected = status == "rejected";

        steps.Add(new ParentProcedureTimelineStepDto
        {
            Label = "Nhà trường / GVCN xử lý",
            State = isRejected ? "rejected" : isDone ? "completed" : (!requiresConfirm || isConfirmed ? "active" : "pending")
        });

        steps.Add(new ParentProcedureTimelineStepDto
        {
            Label = isRejected ? "Từ chối hồ sơ" : "Hoàn tất & Trả kết quả",
            State = isRejected ? "rejected" : isDone ? "completed" : "pending"
        });

        return steps;
    }

    public async Task<List<ParentUnifiedProcedureDto>> GetChildProceduresAsync(
        Guid userId,
        Guid studentId,
        CancellationToken ct = default)
    {
        var result = new List<ParentUnifiedProcedureDto>();
        var children = await GetLinkedChildrenAsync(userId, ct);
        var child = children.FirstOrDefault(c => c.StudentId == studentId) ?? children.FirstOrDefault();
        var studentName = child?.FullName ?? (studentId == SecondaryChildId ? "Nguyễn Hải Đăng" : "Nguyễn Minh Anh");
        var className = child?.ClassName ?? (studentId == SecondaryChildId ? "8A2" : "11A1");

        var confirmations = new Dictionary<string, (string ConfirmedBy, string ConfirmedAt)>(StringComparer.OrdinalIgnoreCase);

        try
        {
            await EnsureProcedureTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using (var confCmd = conn.CreateCommand())
            {
                confCmd.CommandText = @"
                    SELECT procedure_key, confirmed_by, confirmed_at
                    FROM public.parent_procedure_confirmations
                    WHERE student_id = @sId;";
                var p = confCmd.CreateParameter(); p.ParameterName = "sId"; p.Value = studentId; confCmd.Parameters.Add(p);
                await using var rdr = await confCmd.ExecuteReaderAsync(ct);
                while (await rdr.ReadAsync(ct))
                {
                    var key = rdr.GetString(0);
                    var by = rdr.GetString(1);
                    var at = rdr.GetDateTime(2).ToLocalTime().ToString("dd/MM/yyyy HH:mm");
                    confirmations[key] = (by, at);
                }
            }

            // 1. Leave / Early leave requests
            var leaves = await GetLeaveRequestsAsync(userId, studentId, ct);
            foreach (var lv in leaves)
            {
                var pKey = $"leave-{lv.Id}";
                var conf = confirmations.TryGetValue(pKey, out var c) ? c : (ConfirmedBy: "Phụ huynh", ConfirmedAt: lv.ConfirmedAt ?? string.Empty);
                var isConf = (lv.IsConfirmedByParent == true) || confirmations.ContainsKey(pKey);
                var isEarly = (lv.Reason ?? string.Empty).Contains("về sớm", StringComparison.OrdinalIgnoreCase)
                           || (lv.Reason ?? string.Empty).Contains("đón muộn", StringComparison.OrdinalIgnoreCase);
                var createdStr = lv.CreatedAt;

                result.Add(new ParentUnifiedProcedureDto
                {
                    Id = lv.Id.ToString(),
                    ProcedureKey = pKey,
                    Category = isEarly ? "early_leave" : "leave",
                    CategoryLabel = isEarly ? "Xin về sớm / Đón muộn" : "Đơn xin nghỉ học",
                    Title = $"{(isEarly ? "Xin về sớm" : "Xin nghỉ học")}: {lv.StartDate}{(lv.StartDate != lv.EndDate ? $" → {lv.EndDate}" : "")}",
                    Description = lv.Reason ?? string.Empty,
                    StudentId = studentId,
                    StudentName = lv.StudentName,
                    ClassName = lv.ClassName,
                    Status = lv.Status,
                    StatusTextVi = lv.Status == "approved" ? "GVCN đã duyệt" : lv.Status == "rejected" ? "Từ chối" : "Chờ GVCN duyệt",
                    RequiresParentConfirm = true,
                    IsConfirmedByParent = isConf,
                    ConfirmedAt = isConf ? (string.IsNullOrEmpty(conf.ConfirmedAt) ? DateTime.Now.ToString("dd/MM/yyyy HH:mm") : conf.ConfirmedAt) : null,
                    ConfirmedBy = isConf ? conf.ConfirmedBy : null,
                    AttachmentUrl = lv.AttachmentUrl,
                    ResponseNote = lv.ResponseNote,
                    CreatedAtFormatted = createdStr,
                    SortDate = DateTime.UtcNow,
                    TimelineSteps = BuildProcedureTimeline(createdStr, true, isConf, conf.ConfirmedAt, lv.Status)
                });
            }

            // 2. Document requests (from DB)
            await using (var docCmd = conn.CreateCommand())
            {
                docCmd.CommandText = @"
                    SELECT id, document_type, title, reason, attachment_url, status, status_text_vi, response_note, created_at
                    FROM public.student_document_requests
                    WHERE student_id = @sId
                    ORDER BY created_at DESC;";
                var p = docCmd.CreateParameter(); p.ParameterName = "sId"; p.Value = studentId; docCmd.Parameters.Add(p);
                await using var rdr = await docCmd.ExecuteReaderAsync(ct);
                while (await rdr.ReadAsync(ct))
                {
                    var docId = rdr.GetGuid(0);
                    var title = rdr.GetString(2);
                    var reason = rdr.GetString(3);
                    var att = rdr.IsDBNull(4) ? null : rdr.GetString(4);
                    var status = rdr.GetString(5);
                    var stVi = rdr.GetString(6);
                    var note = rdr.IsDBNull(7) ? null : rdr.GetString(7);
                    var createdAt = rdr.GetDateTime(8);
                    var createdStr = createdAt.ToLocalTime().ToString("dd/MM/yyyy HH:mm");
                    var pKey = $"document-{docId}";

                    result.Add(new ParentUnifiedProcedureDto
                    {
                        Id = docId.ToString(),
                        ProcedureKey = pKey,
                        Category = "document",
                        CategoryLabel = "Giấy tờ hành chính",
                        Title = title,
                        Description = reason,
                        StudentId = studentId,
                        StudentName = studentName,
                        ClassName = className,
                        Status = status,
                        StatusTextVi = stVi,
                        RequiresParentConfirm = false,
                        IsConfirmedByParent = true,
                        AttachmentUrl = att,
                        ResponseNote = note,
                        CreatedAtFormatted = createdStr,
                        SortDate = createdAt,
                        TimelineSteps = BuildProcedureTimeline(createdStr, false, true, null, status)
                    });
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Lỗi truy vấn danh sách thủ tục hợp nhất cho studentId={StudentId}", studentId);
        }

        // 3. Exam Postponements (from EF Core)
        try
        {
            var postponements = await _dbContext.StudentExamPostponements.AsNoTracking()
                .Where(p => p.StudentId == studentId)
                .OrderByDescending(p => p.CreatedAt)
                .ToListAsync(ct);

            foreach (var p in postponements)
            {
                var pKey = $"postponement-{p.Id}";
                var isConf = confirmations.TryGetValue(pKey, out var conf);
                var createdStr = p.CreatedAt.ToLocalTime().ToString("dd/MM/yyyy HH:mm");

                result.Add(new ParentUnifiedProcedureDto
                {
                    Id = p.Id.ToString(),
                    ProcedureKey = pKey,
                    Category = "postponement",
                    CategoryLabel = "Đơn xin hoãn thi",
                    Title = $"Hoãn thi: {p.SubjectName} – {p.ExamTitle}",
                    Description = p.Reason,
                    StudentId = studentId,
                    StudentName = studentName,
                    ClassName = className,
                    Status = p.Status,
                    StatusTextVi = p.StatusTextVi,
                    RequiresParentConfirm = true,
                    IsConfirmedByParent = isConf,
                    ConfirmedAt = isConf ? conf.ConfirmedAt : null,
                    ConfirmedBy = isConf ? conf.ConfirmedBy : null,
                    AttachmentUrl = p.AttachmentUrl,
                    ResponseNote = p.ReviewerNote,
                    CreatedAtFormatted = createdStr,
                    SortDate = p.CreatedAt,
                    TimelineSteps = BuildProcedureTimeline(createdStr, true, isConf, isConf ? conf.ConfirmedAt : null, p.Status)
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Lỗi truy vấn StudentExamPostponements cho studentId={StudentId}", studentId);
        }

        // 4. Grade Disputes (from EF Core)
        try
        {
            var disputes = await _dbContext.StudentGradeDisputes.AsNoTracking()
                .Where(d => d.StudentId == studentId)
                .OrderByDescending(d => d.CreatedAt)
                .ToListAsync(ct);

            foreach (var d in disputes)
            {
                var pKey = $"dispute-{d.Id}";
                var isConf = confirmations.TryGetValue(pKey, out var conf);
                var createdStr = d.CreatedAt.ToLocalTime().ToString("dd/MM/yyyy HH:mm");

                result.Add(new ParentUnifiedProcedureDto
                {
                    Id = d.Id.ToString(),
                    ProcedureKey = pKey,
                    Category = "dispute",
                    CategoryLabel = "Phúc khảo điểm",
                    Title = $"Phúc khảo: {d.SubjectName} ({d.GradeComponent})",
                    Description = d.Reason,
                    StudentId = studentId,
                    StudentName = studentName,
                    ClassName = className,
                    Status = d.Status,
                    StatusTextVi = d.StatusTextVi,
                    RequiresParentConfirm = true,
                    IsConfirmedByParent = isConf,
                    ConfirmedAt = isConf ? conf.ConfirmedAt : null,
                    ConfirmedBy = isConf ? conf.ConfirmedBy : null,
                    AttachmentUrl = d.AttachmentUrl,
                    ResponseNote = d.ResolutionNote,
                    CreatedAtFormatted = createdStr,
                    SortDate = d.CreatedAt,
                    TimelineSteps = BuildProcedureTimeline(createdStr, true, isConf, isConf ? conf.ConfirmedAt : null, d.Status)
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Lỗi truy vấn StudentGradeDisputes cho studentId={StudentId}", studentId);
        }

        // 5. Fee Exemptions (from EF Core)
        try
        {
            var exemptions = await _dbContext.StudentFeeExemptionRequests.AsNoTracking()
                .Where(e => e.StudentId == studentId)
                .OrderByDescending(e => e.CreatedAt)
                .ToListAsync(ct);

            foreach (var ex in exemptions)
            {
                var pKey = $"exemption-{ex.Id}";
                var createdStr = ex.CreatedAt.ToLocalTime().ToString("dd/MM/yyyy HH:mm");
                result.Add(new ParentUnifiedProcedureDto
                {
                    Id = ex.Id.ToString(),
                    ProcedureKey = pKey,
                    Category = "exemption",
                    CategoryLabel = "Miễn giảm / Gia hạn phí",
                    Title = ex.PolicyTypeName,
                    Description = ex.Reason,
                    StudentId = studentId,
                    StudentName = studentName,
                    ClassName = className,
                    Status = ex.Status,
                    StatusTextVi = ex.StatusTextVi,
                    RequiresParentConfirm = false,
                    IsConfirmedByParent = true,
                    AttachmentUrl = ex.AttachmentUrl,
                    ResponseNote = ex.ReviewNotes,
                    CreatedAtFormatted = createdStr,
                    SortDate = ex.CreatedAt,
                    TimelineSteps = BuildProcedureTimeline(createdStr, false, true, null, ex.Status)
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Lỗi truy vấn StudentFeeExemptionRequests cho studentId={StudentId}", studentId);
        }

        return result;
    }

    public async Task<ParentUnifiedProcedureDto> CreateChildProcedureAsync(
        Guid userId,
        Guid studentId,
        CreateParentProcedureInput input,
        CancellationToken ct = default)
    {
        var category = (input.Category ?? "leave").Trim().ToLowerInvariant();
        var children = await GetLinkedChildrenAsync(userId, ct);
        var child = children.FirstOrDefault(c => c.StudentId == studentId) ?? children.FirstOrDefault();
        var studentName = child?.FullName ?? (studentId == SecondaryChildId ? "Nguyễn Hải Đăng" : "Nguyễn Minh Anh");
        var className = child?.ClassName ?? (studentId == SecondaryChildId ? "8A2" : "11A1");

        if (category == "document")
        {
            await EnsureProcedureTablesAsync(ct);
            var docId = Guid.NewGuid();
            var title = string.IsNullOrWhiteSpace(input.Title)
                ? (input.DocumentType ?? "Giấy xác nhận đang học tại trường")
                : input.Title.Trim();
            var reason = string.IsNullOrWhiteSpace(input.Reason)
                ? "Phụ huynh đề nghị cấp giấy tờ hành chính cho học sinh."
                : input.Reason.Trim();

            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_document_requests (
                    id, student_id, student_name, class_name, document_type, title, reason, attachment_url, status, status_text_vi, response_note, created_at
                ) VALUES (
                    @id, @sId, @sName, @cName, @dType, @title, @reason, @attUrl, 'pending', 'Đang xử lý', 'Phòng Giáo vụ / Văn thư đã tiếp nhận yêu cầu từ Phụ huynh.', now()
                );";
            var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = docId; cmd.Parameters.Add(pId);
            var psId = cmd.CreateParameter(); psId.ParameterName = "sId"; psId.Value = studentId; cmd.Parameters.Add(psId);
            var psName = cmd.CreateParameter(); psName.ParameterName = "sName"; psName.Value = studentName; cmd.Parameters.Add(psName);
            var pcName = cmd.CreateParameter(); pcName.ParameterName = "cName"; pcName.Value = className; cmd.Parameters.Add(pcName);
            var pdType = cmd.CreateParameter(); pdType.ParameterName = "dType"; pdType.Value = input.DocumentType ?? "xac_nhan_hoc_sinh"; cmd.Parameters.Add(pdType);
            var pTitle = cmd.CreateParameter(); pTitle.ParameterName = "title"; pTitle.Value = title; cmd.Parameters.Add(pTitle);
            var pReason = cmd.CreateParameter(); pReason.ParameterName = "reason"; pReason.Value = reason; cmd.Parameters.Add(pReason);
            var pAtt = cmd.CreateParameter(); pAtt.ParameterName = "attUrl"; pAtt.Value = (object?)input.AttachmentUrl ?? DBNull.Value; cmd.Parameters.Add(pAtt);
            await cmd.ExecuteNonQueryAsync(ct);

            var nowStr = DateTime.Now.ToString("dd/MM/yyyy HH:mm");
            return new ParentUnifiedProcedureDto
            {
                Id = docId.ToString(),
                ProcedureKey = $"document-{docId}",
                Category = "document",
                CategoryLabel = "Giấy tờ hành chính",
                Title = title,
                Description = reason,
                StudentId = studentId,
                StudentName = studentName,
                ClassName = className,
                Status = "pending",
                StatusTextVi = "Đang xử lý",
                RequiresParentConfirm = false,
                IsConfirmedByParent = true,
                AttachmentUrl = input.AttachmentUrl,
                ResponseNote = "Phòng Giáo vụ / Văn thư đã tiếp nhận yêu cầu từ Phụ huynh.",
                CreatedAtFormatted = nowStr,
                SortDate = DateTime.UtcNow,
                TimelineSteps = BuildProcedureTimeline(nowStr, false, true, null, "pending")
            };
        }

        var isEarly = category == "early_leave";
        var reasonText = isEarly && !input.Reason.Contains("về sớm", StringComparison.OrdinalIgnoreCase)
            ? $"[Xin về sớm / Đón muộn {input.PeriodRange ?? ""}] {input.Reason}".Trim()
            : input.Reason;

        var createdLeave = await CreateLeaveRequestAsync(userId, new CreateParentLeaveRequestDto
        {
            StudentId = studentId,
            StartDate = string.IsNullOrWhiteSpace(input.StartDate) ? DateTime.Today.ToString("dd/MM/yyyy") : input.StartDate!,
            EndDate = string.IsNullOrWhiteSpace(input.EndDate) ? (input.StartDate ?? DateTime.Today.ToString("dd/MM/yyyy")) : input.EndDate!,
            Reason = reasonText,
            AttachmentUrl = input.AttachmentUrl
        }, ct);

        return new ParentUnifiedProcedureDto
        {
            Id = createdLeave.Id.ToString(),
            ProcedureKey = $"leave-{createdLeave.Id}",
            Category = isEarly ? "early_leave" : "leave",
            CategoryLabel = isEarly ? "Xin về sớm / Đón muộn" : "Đơn xin nghỉ học",
            Title = $"{(isEarly ? "Xin về sớm" : "Xin nghỉ học")}: {createdLeave.StartDate}",
            Description = createdLeave.Reason,
            StudentId = studentId,
            StudentName = createdLeave.StudentName,
            ClassName = createdLeave.ClassName,
            Status = createdLeave.Status,
            StatusTextVi = "Chờ GVCN duyệt",
            RequiresParentConfirm = true,
            IsConfirmedByParent = true,
            ConfirmedAt = createdLeave.ConfirmedAt,
            ConfirmedBy = "Phụ huynh",
            AttachmentUrl = createdLeave.AttachmentUrl,
            ResponseNote = createdLeave.ResponseNote,
            CreatedAtFormatted = createdLeave.CreatedAt,
            SortDate = DateTime.UtcNow,
            TimelineSteps = BuildProcedureTimeline(createdLeave.CreatedAt, true, true, createdLeave.ConfirmedAt, createdLeave.Status)
        };
    }

    public async Task<ParentUnifiedProcedureDto> ConfirmChildProcedureAsync(
        Guid userId,
        Guid studentId,
        string procedureKey,
        CancellationToken ct = default)
    {
        var profile = await GetProfileAsync(userId, ct);
        var confirmedBy = !string.IsNullOrWhiteSpace(profile?.FullName) ? $"{profile.FullName} (Phụ huynh)" : "Phụ huynh";

        try
        {
            await EnsureProcedureTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.parent_procedure_confirmations (id, procedure_key, student_id, confirmed_by, confirmed_at)
                VALUES (@id, @pKey, @sId, @cBy, now())
                ON CONFLICT (procedure_key) DO UPDATE SET confirmed_by = EXCLUDED.confirmed_by, confirmed_at = now();";
            var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = Guid.NewGuid(); cmd.Parameters.Add(pId);
            var pKey = cmd.CreateParameter(); pKey.ParameterName = "pKey"; pKey.Value = procedureKey; cmd.Parameters.Add(pKey);
            var psId = cmd.CreateParameter(); psId.ParameterName = "sId"; psId.Value = studentId; cmd.Parameters.Add(psId);
            var pcBy = cmd.CreateParameter(); pcBy.ParameterName = "cBy"; pcBy.Value = confirmedBy; cmd.Parameters.Add(pcBy);
            await cmd.ExecuteNonQueryAsync(ct);

            if (procedureKey.StartsWith("leave-", StringComparison.OrdinalIgnoreCase))
            {
                var rawId = procedureKey.Substring("leave-".Length);
                await ConfirmLeaveRequestByParentAsync(userId, rawId, ct);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lưu xác nhận thủ tục {ProcedureKey}", procedureKey);
        }

        var all = await GetChildProceduresAsync(userId, studentId, ct);
        return all.FirstOrDefault(p => p.ProcedureKey.Equals(procedureKey, StringComparison.OrdinalIgnoreCase))
               ?? new ParentUnifiedProcedureDto
               {
                   Id = procedureKey,
                   ProcedureKey = procedureKey,
                   StudentId = studentId,
                   IsConfirmedByParent = true,
                   ConfirmedBy = confirmedBy,
                   ConfirmedAt = DateTime.Now.ToString("dd/MM/yyyy HH:mm")
               };
    }

    public async Task<string> GenerateProcedureConfirmationPrintHtmlAsync(
        Guid userId,
        Guid studentId,
        string procedureKey,
        CancellationToken ct = default)
    {
        var all = await GetChildProceduresAsync(userId, studentId, ct);
        var proc = all.FirstOrDefault(p => p.ProcedureKey.Equals(procedureKey, StringComparison.OrdinalIgnoreCase));
        var profile = await GetProfileAsync(userId, ct);
        var parentName = profile?.FullName ?? "Phụ huynh học sinh";

        var encParent = System.Net.WebUtility.HtmlEncode(parentName);
        var encStudent = System.Net.WebUtility.HtmlEncode(proc?.StudentName ?? "Học sinh");
        var encClass = System.Net.WebUtility.HtmlEncode(proc?.ClassName ?? "");
        var encCategory = System.Net.WebUtility.HtmlEncode(proc?.CategoryLabel ?? "Thủ tục học vụ");
        var encTitle = System.Net.WebUtility.HtmlEncode(proc?.Title ?? procedureKey);
        var encDesc = System.Net.WebUtility.HtmlEncode(proc?.Description ?? "");
        var encStatus = System.Net.WebUtility.HtmlEncode(proc?.StatusTextVi ?? "Đang xử lý");
        var encConfAt = System.Net.WebUtility.HtmlEncode(proc?.ConfirmedAt ?? DateTime.Now.ToString("dd/MM/yyyy HH:mm"));

        return $@"<!DOCTYPE html>
<html lang=""vi"">
<head>
  <meta charset=""UTF-8"">
  <title>Phiếu xác nhận thủ tục – {encStudent}</title>
  <style>
    * {{ box-sizing: border-box; font-family: 'Segoe UI', Roboto, Arial, sans-serif; }}
    body {{ background: #f1f5f9; color: #0f172a; padding: 24px; }}
    .actions {{ max-width: 760px; margin: 0 auto 16px; display: flex; justify-content: flex-end; gap: 10px; }}
    .btn {{ padding: 8px 16px; border-radius: 6px; border: none; font-weight: 600; cursor: pointer; }}
    .btn-primary {{ background: #2563eb; color: #fff; }}
    .btn-sec {{ background: #e2e8f0; color: #334155; }}
    .card {{ max-width: 760px; margin: 0 auto; background: #fff; padding: 36px; border-radius: 10px; border: 1px solid #cbd5e1; }}
    .top {{ text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 14px; margin-bottom: 20px; }}
    .top h3 {{ margin: 0; font-size: 13px; text-transform: uppercase; }}
    .top h1 {{ margin: 12px 0 4px; font-size: 20px; color: #1e3a8a; text-transform: uppercase; }}
    .row {{ display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dashed #e2e8f0; font-size: 14px; }}
    .sig {{ display: grid; grid-template-columns: 1fr 1fr; margin-top: 32px; text-align: center; font-size: 13px; }}
    .stamp {{ display: inline-block; margin-top: 10px; padding: 6px 12px; border: 2px solid #059669; color: #059669; border-radius: 6px; font-weight: 800; font-size: 11px; }}
    @media print {{ body {{ background: #fff; padding: 0; }} .actions {{ display: none; }} .card {{ border: none; }} }}
  </style>
</head>
<body>
  <div class=""actions"">
    <button class=""btn btn-primary"" onclick=""window.print()"">🖨️ In phiếu / Lưu PDF</button>
    <button class=""btn btn-sec"" onclick=""window.close()"">Đóng</button>
  </div>
  <div class=""card"">
    <div class=""top"">
      <h3>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h3>
      <div style=""font-size:12px;font-style:italic;"">Độc lập – Tự do – Hạnh phúc</div>
      <h1>PHIẾU XÁC NHẬN THỦ TỤC ĐIỆN TỬ</h1>
      <div style=""font-size:12px;color:#64748b;"">Hệ thống Quản lý Vận hành Trường học SOMS</div>
    </div>
    <div class=""row""><span>Loại thủ tục:</span><strong>{encCategory}</strong></div>
    <div class=""row""><span>Học sinh:</span><strong>{encStudent} – Lớp {encClass}</strong></div>
    <div class=""row""><span>Phụ huynh xác nhận:</span><strong>{encParent}</strong></div>
    <div class=""row""><span>Nội dung thủ tục:</span><strong>{encTitle}</strong></div>
    <div class=""row""><span>Lý do / Chi tiết:</span><span>{encDesc}</span></div>
    <div class=""row""><span>Trạng thái hiện tại:</span><strong>{encStatus}</strong></div>
    <div class=""row""><span>Thời điểm xác nhận:</span><strong>{encConfAt}</strong></div>
    <div class=""sig"">
      <div>
        <strong>PHỤ HUYNH HỌC SINH</strong><br>
        <span class=""stamp"">✔ ĐÃ KÝ XÁC NHẬN ĐIỆN TỬ</span><br>
        <div style=""margin-top:8px;font-weight:600;"">{encParent}</div>
      </div>
      <div>
        <strong>ĐẠI DIỆN NHÀ TRƯỜNG / GVCN</strong><br>
        <div style=""height:48px;""></div>
        <div style=""font-weight:600;"">Trường THPT Chuyên “Học Lại”</div>
      </div>
    </div>
  </div>
</body>
</html>";
    }

    private static List<TeacherConversationDto> BuildTeacherRosterForChild(Guid studentId)
    {
        if (studentId == SecondaryChildId)
        {
            return new List<TeacherConversationDto>
            {
                new()
                {
                    TeacherId = "t1_8a2",
                    StudentId = studentId,
                    TeacherName = "Thầy Hoàng Văn Phúc (GVCN)",
                    Subject = "Toán học",
                    Role = "Giáo viên chủ nhiệm – Lớp 8A2",
                    AvatarUrl = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face",
                    PhoneNumber = "0912 345 111",
                    Email = "gv.hoangvanphuc@nguyentrai.edu.vn",
                    OfficeRoom = "Phòng Tổ Toán B102"
                },
                new()
                {
                    TeacherId = "t2_8a2",
                    StudentId = studentId,
                    TeacherName = "Cô Đặng Thu Thảo (Ngữ văn)",
                    Subject = "Ngữ văn",
                    Role = "Giáo viên bộ môn Ngữ văn – Lớp 8A2",
                    AvatarUrl = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face",
                    PhoneNumber = "0934 222 888",
                    Email = "gv.dangthuthao@nguyentrai.edu.vn",
                    OfficeRoom = "Phòng Tổ Văn B201"
                },
                new()
                {
                    TeacherId = "t3_8a2",
                    StudentId = studentId,
                    TeacherName = "Cô Vũ Ngọc Lan (Tiếng Anh)",
                    Subject = "Tiếng Anh",
                    Role = "Giáo viên bộ môn Tiếng Anh – Lớp 8A2",
                    AvatarUrl = "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop&crop=face",
                    PhoneNumber = "0988 777 666",
                    Email = "gv.vungoclan@nguyentrai.edu.vn",
                    OfficeRoom = "Phòng Ngoại ngữ B301"
                }
            };
        }

        return new List<TeacherConversationDto>
        {
            new()
            {
                TeacherId = "t1",
                StudentId = studentId,
                TeacherName = "Cô Lê Thu Hà (GVCN)",
                Subject = "Ngữ văn",
                Role = "Giáo viên chủ nhiệm – Lớp 11A1",
                AvatarUrl = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face",
                PhoneNumber = "0987 654 321",
                Email = "gv.lethuha@nguyentrai.edu.vn",
                OfficeRoom = "Phòng Tổ chuyên môn A201"
            },
            new()
            {
                TeacherId = "t2",
                StudentId = studentId,
                TeacherName = "Thầy Nguyễn Văn Minh (Toán)",
                Subject = "Toán học",
                Role = "Giáo viên bộ môn Toán – Lớp 11A1",
                AvatarUrl = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face",
                PhoneNumber = "0912 888 999",
                Email = "gv.nguyenvanminh@nguyentrai.edu.vn",
                OfficeRoom = "Phòng Tổ Toán A104"
            },
            new()
            {
                TeacherId = "t3",
                StudentId = studentId,
                TeacherName = "Cô Phạm Thị Mai (Ngữ văn)",
                Subject = "Ngữ văn",
                Role = "Giáo viên bộ môn Ngữ văn – Lớp 11A1",
                AvatarUrl = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face",
                PhoneNumber = "0934 555 666",
                Email = "gv.phamthimai@nguyentrai.edu.vn",
                OfficeRoom = "Phòng Tổ Văn A202"
            },
            new()
            {
                TeacherId = "t4",
                StudentId = studentId,
                TeacherName = "Thầy Trần Quốc Bảo (Vật lí)",
                Subject = "Vật lí",
                Role = "Giáo viên bộ môn Vật lí – Lớp 11A1",
                AvatarUrl = "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=face",
                PhoneNumber = "0978 111 222",
                Email = "gv.tranquocbao@nguyentrai.edu.vn",
                OfficeRoom = "Phòng Thí nghiệm Lý B101"
            },
            new()
            {
                TeacherId = "t5",
                StudentId = studentId,
                TeacherName = "Cô Nguyễn Thị Trang (Tiếng Anh)",
                Subject = "Tiếng Anh",
                Role = "Giáo viên bộ môn Tiếng Anh – Lớp 11A1",
                AvatarUrl = "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop&crop=face",
                PhoneNumber = "0983 444 333",
                Email = "gv.nguyenthitrang@nguyentrai.edu.vn",
                OfficeRoom = "Phòng Ngoại ngữ A301"
            }
        };
    }

    private async Task EnsureTeacherMessagingTablesAsync(CancellationToken ct = default)
    {
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.parent_teacher_messages (
                    id UUID PRIMARY KEY,
                    user_id UUID NOT NULL,
                    student_id UUID NOT NULL,
                    teacher_id TEXT NOT NULL,
                    teacher_name TEXT NOT NULL,
                    teacher_role TEXT NOT NULL,
                    sender_role TEXT NOT NULL,
                    message TEXT NOT NULL,
                    timestamp_text TEXT NOT NULL,
                    is_read BOOLEAN NOT NULL DEFAULT false,
                    attachment_name TEXT NULL,
                    attachment_size TEXT NULL,
                    attachment_url TEXT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );
                CREATE INDEX IF NOT EXISTS idx_ptm_student_teacher ON public.parent_teacher_messages (student_id, teacher_id, created_at);";
            await cmd.ExecuteNonQueryAsync(ct);
        }

        await using var countCmd = conn.CreateCommand();
        countCmd.CommandText = "SELECT COUNT(*) FROM public.parent_teacher_messages;";
        var count = Convert.ToInt64(await countCmd.ExecuteScalarAsync(ct));
        if (count == 0)
        {
            var seeds = new List<(Guid StudentId, string TeacherId, string TeacherName, string TeacherRole, string SenderRole, string Message, string Time, bool IsRead, string? AttName, string? AttSize, int OffsetMins)>
            {
                (PrimaryChildId, "t1", "Cô Lê Thu Hà", "Giáo viên chủ nhiệm – Lớp 11A1", "teacher", "Chào chị Lan, tuần này em Minh Anh có tiến bộ rất rõ ở môn Ngữ văn và tích cực phát biểu trên lớp.", "09:15", true, null, null, -120),
                (PrimaryChildId, "t1", "Cô Lê Thu Hà", "Giáo viên chủ nhiệm – Lớp 11A1", "parent", "Dạ em cảm ơn cô Hà nhiều ạ. Ở nhà cháu cũng chăm đọc tài liệu hơn trước.", "09:20", true, null, null, -110),
                (PrimaryChildId, "t1", "Cô Lê Thu Hà", "Giáo viên chủ nhiệm – Lớp 11A1", "teacher", "Cô gửi chị kế hoạch ôn tập giữa kỳ I của lớp 11A1 để gia đình tiện theo dõi nhé.", "09:24", false, "Ke_hoach_kiem_tra_GHKI.pdf", "1.2 MB", -100),
                (PrimaryChildId, "t2", "Thầy Nguyễn Văn Minh", "Giáo viên bộ môn Toán – Lớp 11A1", "teacher", "Chào phụ huynh, em Minh Anh làm bài tập phần Hình học không gian rất tốt trong tuần qua.", "Hôm qua", true, null, null, -1440),
                (PrimaryChildId, "t3", "Cô Phạm Thị Mai", "Giáo viên bộ môn Ngữ văn – Lớp 11A1", "teacher", "Cô gửi tài liệu ôn tập nghị luận văn học cho các bạn lớp 11A1.", "10/11", true, null, null, -2880),
                (PrimaryChildId, "t4", "Thầy Trần Quốc Bảo", "Giáo viên bộ môn Vật lí – Lớp 11A1", "teacher", "Kết quả bài kiểm tra giữa kỳ môn Vật lí đã được cập nhật lên hệ thống.", "08/11", true, null, null, -4320),
                (PrimaryChildId, "t5", "Cô Nguyễn Thị Trang", "Giáo viên bộ môn Tiếng Anh – Lớp 11A1", "teacher", "Mời phụ huynh xem kế hoạch hoạt động câu lạc bộ Tiếng Anh tháng 11.", "05/11", true, null, null, -5760),
                (SecondaryChildId, "t1_8a2", "Thầy Hoàng Văn Phúc", "Giáo viên chủ nhiệm – Lớp 8A2", "teacher", "Chào phụ huynh, em Hải Đăng tuần này đi học đầy đủ, năng nổ trong giờ Toán lớp 8A2.", "08:45", false, null, null, -90),
                (SecondaryChildId, "t2_8a2", "Cô Đặng Thu Thảo", "Giáo viên bộ môn Ngữ văn – Lớp 8A2", "teacher", "Em Đăng viết bài tập làm văn rất sáng tạo, cô đã khen trước lớp.", "Hôm qua", true, null, null, -1500),
                (SecondaryChildId, "t3_8a2", "Cô Vũ Ngọc Lan", "Giáo viên bộ môn Tiếng Anh – Lớp 8A2", "teacher", "Nhắc em Đăng ôn từ vựng Unit 4 cho bài kiểm tra 15 phút thứ Sáu.", "11/11", true, null, null, -3000)
            };

            foreach (var s in seeds)
            {
                await using var ins = conn.CreateCommand();
                ins.CommandText = @"
                    INSERT INTO public.parent_teacher_messages (
                        id, user_id, student_id, teacher_id, teacher_name, teacher_role, sender_role,
                        message, timestamp_text, is_read, attachment_name, attachment_size, created_at
                    ) VALUES (
                        @id, @uId, @sId, @tId, @tName, @tRole, @sRole,
                        @msg, @ts, @isRead, @attName, @attSize, now() + (@offset || ' minutes')::interval
                    );";
                var p1 = ins.CreateParameter(); p1.ParameterName = "id"; p1.Value = Guid.NewGuid(); ins.Parameters.Add(p1);
                var p2 = ins.CreateParameter(); p2.ParameterName = "uId"; p2.Value = Guid.Parse("99999999-9999-9999-9999-999999999999"); ins.Parameters.Add(p2);
                var p3 = ins.CreateParameter(); p3.ParameterName = "sId"; p3.Value = s.StudentId; ins.Parameters.Add(p3);
                var p4 = ins.CreateParameter(); p4.ParameterName = "tId"; p4.Value = s.TeacherId; ins.Parameters.Add(p4);
                var p5 = ins.CreateParameter(); p5.ParameterName = "tName"; p5.Value = s.TeacherName; ins.Parameters.Add(p5);
                var p6 = ins.CreateParameter(); p6.ParameterName = "tRole"; p6.Value = s.TeacherRole; ins.Parameters.Add(p6);
                var p7 = ins.CreateParameter(); p7.ParameterName = "sRole"; p7.Value = s.SenderRole; ins.Parameters.Add(p7);
                var p8 = ins.CreateParameter(); p8.ParameterName = "msg"; p8.Value = s.Message; ins.Parameters.Add(p8);
                var p9 = ins.CreateParameter(); p9.ParameterName = "ts"; p9.Value = s.Time; ins.Parameters.Add(p9);
                var p10 = ins.CreateParameter(); p10.ParameterName = "isRead"; p10.Value = s.IsRead; ins.Parameters.Add(p10);
                var p11 = ins.CreateParameter(); p11.ParameterName = "attName"; p11.Value = (object?)s.AttName ?? DBNull.Value; ins.Parameters.Add(p11);
                var p12 = ins.CreateParameter(); p12.ParameterName = "attSize"; p12.Value = (object?)s.AttSize ?? DBNull.Value; ins.Parameters.Add(p12);
                var p13 = ins.CreateParameter(); p13.ParameterName = "offset"; p13.Value = s.OffsetMins.ToString(); ins.Parameters.Add(p13);
                await ins.ExecuteNonQueryAsync(ct);
            }
        }
    }

    public async Task<List<TeacherConversationDto>> GetTeacherConversationsAsync(
        Guid userId,
        Guid? studentId = null,
        CancellationToken ct = default)
    {
        var targetChildId = studentId.HasValue && studentId.Value != Guid.Empty ? studentId.Value : PrimaryChildId;
        var roster = BuildTeacherRosterForChild(targetChildId);

        try
        {
            await EnsureTeacherMessagingTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            foreach (var t in roster)
            {
                await using var cmd = conn.CreateCommand();
                cmd.CommandText = @"
                    SELECT message, timestamp_text,
                           (SELECT COUNT(*) FROM public.parent_teacher_messages m2
                            WHERE m2.student_id = @sId AND m2.teacher_id = @tId AND m2.sender_role = 'teacher' AND m2.is_read = false) AS unread_cnt
                    FROM public.parent_teacher_messages
                    WHERE student_id = @sId AND teacher_id = @tId
                    ORDER BY created_at DESC
                    LIMIT 1;";
                var ps = cmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = targetChildId; cmd.Parameters.Add(ps);
                var pt = cmd.CreateParameter(); pt.ParameterName = "tId"; pt.Value = t.TeacherId; cmd.Parameters.Add(pt);

                await using var rdr = await cmd.ExecuteReaderAsync(ct);
                if (await rdr.ReadAsync(ct))
                {
                    t.LastMessage = rdr.GetString(0);
                    t.LastMessageTime = rdr.GetString(1);
                    t.UnreadCount = Convert.ToInt32(rdr.GetInt64(2));
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tải danh sách hội thoại giáo viên từ DB.");
        }

        return roster;
    }

    public async Task<List<ParentTeacherMessageDto>> GetTeacherMessagesAsync(
        Guid userId,
        Guid? studentId = null,
        string? teacherId = null,
        CancellationToken ct = default)
    {
        var targetChildId = studentId.HasValue && studentId.Value != Guid.Empty ? studentId.Value : PrimaryChildId;

        try
        {
            await EnsureTeacherMessagingTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT id, student_id, teacher_id, teacher_name, teacher_role, sender_role, message, timestamp_text, is_read, attachment_name, attachment_size, attachment_url
                FROM public.parent_teacher_messages
                WHERE student_id = @sId
                  AND (@tId IS NULL OR teacher_id = @tId)
                ORDER BY created_at ASC;";
            var ps = cmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = targetChildId; cmd.Parameters.Add(ps);
            var pt = cmd.CreateParameter(); pt.ParameterName = "tId"; pt.Value = string.IsNullOrWhiteSpace(teacherId) ? DBNull.Value : teacherId.Trim(); cmd.Parameters.Add(pt);

            var list = new List<ParentTeacherMessageDto>();
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                list.Add(new ParentTeacherMessageDto
                {
                    Id = rdr.GetGuid(0),
                    StudentId = rdr.GetGuid(1),
                    TeacherId = rdr.GetString(2),
                    TeacherName = rdr.GetString(3),
                    TeacherRole = rdr.GetString(4),
                    SenderRole = rdr.GetString(5),
                    Message = rdr.GetString(6),
                    Timestamp = rdr.GetString(7),
                    IsRead = rdr.GetBoolean(8),
                    AttachmentName = rdr.IsDBNull(9) ? null : rdr.GetString(9),
                    AttachmentSize = rdr.IsDBNull(10) ? null : rdr.GetString(10),
                    AttachmentUrl = rdr.IsDBNull(11) ? null : rdr.GetString(11)
                });
            }

            return list;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể đọc tin nhắn giáo viên từ DB, dùng dữ liệu mẫu.");
            lock (_inMemoryMessages)
            {
                return _inMemoryMessages.Where(m => m.StudentId == targetChildId).ToList();
            }
        }
    }

    public async Task<ParentTeacherMessageDto> SendTeacherMessageAsync(
        Guid userId,
        SendTeacherMessageDto request,
        CancellationToken ct = default)
    {
        var targetChildId = request.StudentId != Guid.Empty ? request.StudentId : PrimaryChildId;
        var roster = BuildTeacherRosterForChild(targetChildId);
        var targetTeacher = roster.FirstOrDefault(t => t.TeacherId == request.TeacherId) ?? roster[0];

        var msg = new ParentTeacherMessageDto
        {
            Id = Guid.NewGuid(),
            StudentId = targetChildId,
            TeacherId = targetTeacher.TeacherId,
            TeacherName = !string.IsNullOrWhiteSpace(request.TeacherName) ? request.TeacherName : targetTeacher.TeacherName,
            TeacherRole = !string.IsNullOrWhiteSpace(request.TeacherRole) ? request.TeacherRole : targetTeacher.Role,
            SenderRole = "parent",
            Message = request.Message.Trim(),
            Timestamp = DateTime.Now.ToString("HH:mm"),
            IsRead = true,
            AttachmentName = request.AttachmentName,
            AttachmentSize = request.AttachmentSize,
            AttachmentUrl = request.AttachmentUrl
        };

        try
        {
            await EnsureTeacherMessagingTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.parent_teacher_messages (
                    id, user_id, student_id, teacher_id, teacher_name, teacher_role, sender_role, message, timestamp_text, is_read, attachment_name, attachment_size, attachment_url, created_at
                ) VALUES (
                    @id, @uId, @sId, @tId, @tName, @tRole, 'parent', @msg, @ts, true, @attName, @attSize, @attUrl, now()
                );";
            var p1 = cmd.CreateParameter(); p1.ParameterName = "id"; p1.Value = msg.Id; cmd.Parameters.Add(p1);
            var p2 = cmd.CreateParameter(); p2.ParameterName = "uId"; p2.Value = userId; cmd.Parameters.Add(p2);
            var p3 = cmd.CreateParameter(); p3.ParameterName = "sId"; p3.Value = msg.StudentId; cmd.Parameters.Add(p3);
            var p4 = cmd.CreateParameter(); p4.ParameterName = "tId"; p4.Value = msg.TeacherId; cmd.Parameters.Add(p4);
            var p5 = cmd.CreateParameter(); p5.ParameterName = "tName"; p5.Value = msg.TeacherName; cmd.Parameters.Add(p5);
            var p6 = cmd.CreateParameter(); p6.ParameterName = "tRole"; p6.Value = msg.TeacherRole; cmd.Parameters.Add(p6);
            var p7 = cmd.CreateParameter(); p7.ParameterName = "msg"; p7.Value = msg.Message; cmd.Parameters.Add(p7);
            var p8 = cmd.CreateParameter(); p8.ParameterName = "ts"; p8.Value = msg.Timestamp; cmd.Parameters.Add(p8);
            var p9 = cmd.CreateParameter(); p9.ParameterName = "attName"; p9.Value = (object?)msg.AttachmentName ?? DBNull.Value; cmd.Parameters.Add(p9);
            var p10 = cmd.CreateParameter(); p10.ParameterName = "attSize"; p10.Value = (object?)msg.AttachmentSize ?? DBNull.Value; cmd.Parameters.Add(p10);
            var p11 = cmd.CreateParameter(); p11.ParameterName = "attUrl"; p11.Value = (object?)msg.AttachmentUrl ?? DBNull.Value; cmd.Parameters.Add(p11);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lưu tin nhắn vào DB.");
        }

        return msg;
    }

    public async Task<ParentTeacherMessageDto> ReceiveTeacherReplyAsync(
        Guid userId,
        SendTeacherMessageDto request,
        CancellationToken ct = default)
    {
        var targetChildId = request.StudentId != Guid.Empty ? request.StudentId : PrimaryChildId;
        var roster = BuildTeacherRosterForChild(targetChildId);
        var targetTeacher = roster.FirstOrDefault(t => t.TeacherId == request.TeacherId) ?? roster[0];

        var msg = new ParentTeacherMessageDto
        {
            Id = Guid.NewGuid(),
            StudentId = targetChildId,
            TeacherId = targetTeacher.TeacherId,
            TeacherName = !string.IsNullOrWhiteSpace(request.TeacherName) ? request.TeacherName : targetTeacher.TeacherName,
            TeacherRole = !string.IsNullOrWhiteSpace(request.TeacherRole) ? request.TeacherRole : targetTeacher.Role,
            SenderRole = "teacher",
            Message = request.Message.Trim(),
            Timestamp = DateTime.Now.ToString("HH:mm"),
            IsRead = false,
            AttachmentName = request.AttachmentName,
            AttachmentSize = request.AttachmentSize,
            AttachmentUrl = request.AttachmentUrl
        };

        await EnsureTeacherMessagingTablesAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.parent_teacher_messages (
                id, user_id, student_id, teacher_id, teacher_name, teacher_role, sender_role, message, timestamp_text, is_read, attachment_name, attachment_size, attachment_url, created_at
            ) VALUES (
                @id, @uId, @sId, @tId, @tName, @tRole, 'teacher', @msg, @ts, false, @attName, @attSize, @attUrl, now()
            );";
        var p1 = cmd.CreateParameter(); p1.ParameterName = "id"; p1.Value = msg.Id; cmd.Parameters.Add(p1);
        var p2 = cmd.CreateParameter(); p2.ParameterName = "uId"; p2.Value = userId; cmd.Parameters.Add(p2);
        var p3 = cmd.CreateParameter(); p3.ParameterName = "sId"; p3.Value = msg.StudentId; cmd.Parameters.Add(p3);
        var p4 = cmd.CreateParameter(); p4.ParameterName = "tId"; p4.Value = msg.TeacherId; cmd.Parameters.Add(p4);
        var p5 = cmd.CreateParameter(); p5.ParameterName = "tName"; p5.Value = msg.TeacherName; cmd.Parameters.Add(p5);
        var p6 = cmd.CreateParameter(); p6.ParameterName = "tRole"; p6.Value = msg.TeacherRole; cmd.Parameters.Add(p6);
        var p7 = cmd.CreateParameter(); p7.ParameterName = "msg"; p7.Value = msg.Message; cmd.Parameters.Add(p7);
        var p8 = cmd.CreateParameter(); p8.ParameterName = "ts"; p8.Value = msg.Timestamp; cmd.Parameters.Add(p8);
        var p9 = cmd.CreateParameter(); p9.ParameterName = "attName"; p9.Value = (object?)msg.AttachmentName ?? DBNull.Value; cmd.Parameters.Add(p9);
        var p10 = cmd.CreateParameter(); p10.ParameterName = "attSize"; p10.Value = (object?)msg.AttachmentSize ?? DBNull.Value; cmd.Parameters.Add(p10);
        var p11 = cmd.CreateParameter(); p11.ParameterName = "attUrl"; p11.Value = (object?)msg.AttachmentUrl ?? DBNull.Value; cmd.Parameters.Add(p11);
        await cmd.ExecuteNonQueryAsync(ct);

        return msg;
    }

    public async Task<int> MarkTeacherMessagesReadAsync(
        Guid userId,
        Guid studentId,
        string teacherId,
        CancellationToken ct = default)
    {
        try
        {
            await EnsureTeacherMessagingTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                UPDATE public.parent_teacher_messages
                SET is_read = true
                WHERE student_id = @sId AND teacher_id = @tId AND sender_role = 'teacher' AND is_read = false;";
            var ps = cmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = studentId; cmd.Parameters.Add(ps);
            var pt = cmd.CreateParameter(); pt.ParameterName = "tId"; pt.Value = teacherId; cmd.Parameters.Add(pt);
            return await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể đánh dấu đã đọc tin nhắn.");
            return 0;
        }
    }

    private async Task EnsureTeacherAppointmentsTableAsync(CancellationToken ct = default)
    {
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            CREATE TABLE IF NOT EXISTS public.parent_teacher_appointments (
                id UUID PRIMARY KEY,
                user_id UUID NOT NULL,
                student_id UUID NOT NULL,
                teacher_id TEXT NOT NULL,
                teacher_name TEXT NOT NULL,
                teacher_role TEXT NOT NULL,
                appointment_date TEXT NOT NULL,
                time_slot TEXT NOT NULL,
                format TEXT NOT NULL,
                content TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                status_text_vi TEXT NOT NULL DEFAULT 'Chờ giáo viên xác nhận',
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );";
        await cmd.ExecuteNonQueryAsync(ct);
    }

    public async Task<List<TeacherAppointmentDto>> GetTeacherAppointmentsAsync(
        Guid userId,
        Guid? studentId = null,
        CancellationToken ct = default)
    {
        var targetChildId = studentId.HasValue && studentId.Value != Guid.Empty ? studentId.Value : PrimaryChildId;
        var list = new List<TeacherAppointmentDto>();

        try
        {
            await EnsureTeacherAppointmentsTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT id, student_id, teacher_id, teacher_name, teacher_role, appointment_date, time_slot, format, content, status, status_text_vi, created_at
                FROM public.parent_teacher_appointments
                WHERE student_id = @sId
                ORDER BY created_at DESC;";
            var ps = cmd.CreateParameter(); ps.ParameterName = "sId"; ps.Value = targetChildId; cmd.Parameters.Add(ps);

            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                list.Add(new TeacherAppointmentDto
                {
                    Id = rdr.GetGuid(0),
                    StudentId = rdr.GetGuid(1),
                    TeacherId = rdr.GetString(2),
                    TeacherName = rdr.GetString(3),
                    TeacherRole = rdr.GetString(4),
                    AppointmentDate = rdr.GetString(5),
                    TimeSlot = rdr.GetString(6),
                    Format = rdr.GetString(7),
                    Content = rdr.GetString(8),
                    Status = rdr.GetString(9),
                    StatusTextVi = rdr.GetString(10),
                    CreatedAtFormatted = rdr.GetDateTime(11).ToLocalTime().ToString("dd/MM/yyyy HH:mm")
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tải danh sách lịch hẹn giáo viên.");
        }

        return list;
    }

    public async Task<TeacherAppointmentDto> CreateTeacherAppointmentAsync(
        Guid userId,
        CreateTeacherAppointmentInput input,
        CancellationToken ct = default)
    {
        var targetChildId = input.StudentId != Guid.Empty ? input.StudentId : PrimaryChildId;
        var roster = BuildTeacherRosterForChild(targetChildId);
        var teacher = roster.FirstOrDefault(t => t.TeacherId == input.TeacherId) ?? roster[0];

        var dto = new TeacherAppointmentDto
        {
            Id = Guid.NewGuid(),
            StudentId = targetChildId,
            TeacherId = teacher.TeacherId,
            TeacherName = !string.IsNullOrWhiteSpace(input.TeacherName) ? input.TeacherName : teacher.TeacherName,
            TeacherRole = !string.IsNullOrWhiteSpace(input.TeacherRole) ? input.TeacherRole : teacher.Role,
            AppointmentDate = input.AppointmentDate,
            TimeSlot = input.TimeSlot,
            Format = input.Format,
            Content = input.Content.Trim(),
            Status = "pending",
            StatusTextVi = "Chờ giáo viên xác nhận",
            CreatedAtFormatted = DateTime.Now.ToString("dd/MM/yyyy HH:mm")
        };

        await EnsureTeacherAppointmentsTableAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.parent_teacher_appointments (
                id, user_id, student_id, teacher_id, teacher_name, teacher_role,
                appointment_date, time_slot, format, content, status, status_text_vi, created_at
            ) VALUES (
                @id, @uId, @sId, @tId, @tName, @tRole,
                @aDate, @tSlot, @fmt, @cont, 'pending', 'Chờ giáo viên xác nhận', now()
            );";
        var p1 = cmd.CreateParameter(); p1.ParameterName = "id"; p1.Value = dto.Id; cmd.Parameters.Add(p1);
        var p2 = cmd.CreateParameter(); p2.ParameterName = "uId"; p2.Value = userId; cmd.Parameters.Add(p2);
        var p3 = cmd.CreateParameter(); p3.ParameterName = "sId"; p3.Value = dto.StudentId; cmd.Parameters.Add(p3);
        var p4 = cmd.CreateParameter(); p4.ParameterName = "tId"; p4.Value = dto.TeacherId; cmd.Parameters.Add(p4);
        var p5 = cmd.CreateParameter(); p5.ParameterName = "tName"; p5.Value = dto.TeacherName; cmd.Parameters.Add(p5);
        var p6 = cmd.CreateParameter(); p6.ParameterName = "tRole"; p6.Value = dto.TeacherRole; cmd.Parameters.Add(p6);
        var p7 = cmd.CreateParameter(); p7.ParameterName = "aDate"; p7.Value = dto.AppointmentDate; cmd.Parameters.Add(p7);
        var p8 = cmd.CreateParameter(); p8.ParameterName = "tSlot"; p8.Value = dto.TimeSlot; cmd.Parameters.Add(p8);
        var p9 = cmd.CreateParameter(); p9.ParameterName = "fmt"; p9.Value = dto.Format; cmd.Parameters.Add(p9);
        var p10 = cmd.CreateParameter(); p10.ParameterName = "cont"; p10.Value = dto.Content; cmd.Parameters.Add(p10);
        await cmd.ExecuteNonQueryAsync(ct);

        return dto;
    }

    public async Task<bool> ConfirmTeacherAppointmentAsync(
        Guid userId,
        Guid appointmentId,
        CancellationToken ct = default)
    {
        await EnsureTeacherAppointmentsTableAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            UPDATE public.parent_teacher_appointments
            SET status = 'confirmed', status_text_vi = 'Giáo viên đã xác nhận'
            WHERE id = @id;";
        var p = cmd.CreateParameter(); p.ParameterName = "id"; p.Value = appointmentId; cmd.Parameters.Add(p);
        return await cmd.ExecuteNonQueryAsync(ct) > 0;
    }

    public async Task<bool> CancelTeacherAppointmentAsync(
        Guid userId,
        Guid appointmentId,
        CancellationToken ct = default)
    {
        await EnsureTeacherAppointmentsTableAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            UPDATE public.parent_teacher_appointments
            SET status = 'cancelled', status_text_vi = 'Đã hủy lịch hẹn'
            WHERE id = @id;";
        var p = cmd.CreateParameter(); p.ParameterName = "id"; p.Value = appointmentId; cmd.Parameters.Add(p);
        return await cmd.ExecuteNonQueryAsync(ct) > 0;
    }

    private async Task EnsureSupportRequestTablesAsync(CancellationToken ct = default)
    {
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var createCmd = conn.CreateCommand();
        createCmd.CommandText = @"
            CREATE TABLE IF NOT EXISTS public.parent_support_requests (
                id uuid PRIMARY KEY,
                parent_user_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-000000000000'::uuid,
                student_id uuid NULL,
                student_name text NULL,
                request_code text NOT NULL,
                request_type text NOT NULL,
                request_type_text_vi text NOT NULL,
                subject text NOT NULL,
                description text NOT NULL,
                status text NOT NULL DEFAULT 'processing',
                status_text_vi text NOT NULL DEFAULT 'Đang xử lý',
                response_note text NULL,
                attachment_name text NULL,
                attachment_url text NULL,
                attachment_size text NULL,
                progress_steps_json jsonb NOT NULL DEFAULT '[]'::jsonb,
                rating integer NULL,
                rating_comment text NULL,
                rated_at timestamptz NULL,
                created_at_text text NOT NULL,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz NOT NULL DEFAULT now()
            );
            ALTER TABLE public.parent_support_requests ADD COLUMN IF NOT EXISTS rating integer NULL;
            ALTER TABLE public.parent_support_requests ADD COLUMN IF NOT EXISTS rating_comment text NULL;
            ALTER TABLE public.parent_support_requests ADD COLUMN IF NOT EXISTS rated_at timestamptz NULL;
            CREATE INDEX IF NOT EXISTS ix_parent_support_requests_parent_student
                ON public.parent_support_requests (parent_user_id, student_id, created_at DESC);
            CREATE TABLE IF NOT EXISTS public.parent_support_replies (
                id uuid PRIMARY KEY,
                request_id uuid NOT NULL REFERENCES public.parent_support_requests(id) ON DELETE CASCADE,
                sender_role text NOT NULL DEFAULT 'parent',
                sender_name text NOT NULL,
                content text NOT NULL,
                attachment_name text NULL,
                attachment_url text NULL,
                attachment_size text NULL,
                created_at_text text NOT NULL,
                created_at timestamptz NOT NULL DEFAULT now()
            );
            CREATE INDEX IF NOT EXISTS ix_parent_support_replies_request_id
                ON public.parent_support_replies (request_id, created_at ASC);
            CREATE TABLE IF NOT EXISTS public.parent_support_faqs (
                id uuid PRIMARY KEY,
                category text NOT NULL DEFAULT 'general',
                question text NOT NULL,
                answer text NOT NULL,
                sort_order integer NOT NULL DEFAULT 0
            );";
        await createCmd.ExecuteNonQueryAsync(ct);

        await using var faqCountCmd = conn.CreateCommand();
        faqCountCmd.CommandText = "SELECT COUNT(*) FROM public.parent_support_faqs;";
        var faqCountObj = await faqCountCmd.ExecuteScalarAsync(ct);
        var faqCount = faqCountObj != null && faqCountObj != DBNull.Value ? Convert.ToInt64(faqCountObj) : 0;
        if (faqCount == 0)
        {
            var seedFaqs = new[]
            {
                (Id: Guid.Parse("71000000-0000-0000-0000-000000000001"), Category: "info", Question: "Tôi cần xin giấy xác nhận học sinh thì làm thế nào?", Answer: "Phụ huynh chọn loại yêu cầu \"Hỗ trợ thông tin học sinh\", điền đầy đủ họ tên học sinh, lớp và mục đích sử dụng (xin visa, bổ sung hồ sơ...). Văn phòng nhà trường sẽ xử lý và phản hồi trong vòng 24 giờ làm việc.", Sort: 1),
                (Id: Guid.Parse("71000000-0000-0000-0000-000000000002"), Category: "general", Question: "Thời gian xử lý phản ánh của nhà trường là bao lâu?", Answer: "Các yêu cầu hỗ trợ thông tin, học tập hoặc khoản thu sẽ được phản hồi trong 1 – 2 ngày làm việc. Đối với phản ánh khẩn cấp về cơ sở vật chất hoặc an toàn học đường, nhà trường sẽ tiếp nhận và kiểm tra ngay trong ngày.", Sort: 2),
                (Id: Guid.Parse("71000000-0000-0000-0000-000000000003"), Category: "academic", Question: "Làm sao để đặt lịch trao đổi trực tiếp với giáo viên chủ nhiệm?", Answer: "Phụ huynh có thể truy cập mục \"Trao đổi với giáo viên\" trên thanh menu bên trái để nhắn tin hoặc đặt lịch hẹn trực tiếp theo khung giờ trống của thầy/cô.", Sort: 3),
                (Id: Guid.Parse("71000000-0000-0000-0000-000000000004"), Category: "fee", Question: "Khi phát hiện sai sót về khoản thu hoặc miễn giảm học phí thì xử lý thế nào?", Answer: "Phụ huynh chọn loại yêu cầu \"Hỗ trợ khoản thu\", đính kèm biên lai hoặc minh chứng liên quan (PDF/ảnh chụp). Phòng Kế toán sẽ đối chiếu và phản hồi trực tiếp trên yêu cầu này.", Sort: 4),
                (Id: Guid.Parse("71000000-0000-0000-0000-000000000005"), Category: "issue", Question: "Tôi có thể theo dõi tiến trình xử lý và phản hồi bổ sung ở đâu?", Answer: "Trong danh sách phản ánh, phụ huynh nhấn chọn yêu cầu để xem thanh tiến trình 4 bước, hoặc bấm \"Xem chi tiết\" để trao đổi 2 chiều và đính kèm thêm tài liệu với bộ phận phụ trách.", Sort: 5)
            };
            foreach (var f in seedFaqs)
            {
                await using var fCmd = conn.CreateCommand();
                fCmd.CommandText = @"
                    INSERT INTO public.parent_support_faqs (id, category, question, answer, sort_order)
                    VALUES (@id, @cat, @q, @a, @sort)
                    ON CONFLICT (id) DO NOTHING;";
                var p1 = fCmd.CreateParameter(); p1.ParameterName = "id"; p1.Value = f.Id; fCmd.Parameters.Add(p1);
                var p2 = fCmd.CreateParameter(); p2.ParameterName = "cat"; p2.Value = f.Category; fCmd.Parameters.Add(p2);
                var p3 = fCmd.CreateParameter(); p3.ParameterName = "q"; p3.Value = f.Question; fCmd.Parameters.Add(p3);
                var p4 = fCmd.CreateParameter(); p4.ParameterName = "a"; p4.Value = f.Answer; fCmd.Parameters.Add(p4);
                var p5 = fCmd.CreateParameter(); p5.ParameterName = "sort"; p5.Value = f.Sort; fCmd.Parameters.Add(p5);
                await fCmd.ExecuteNonQueryAsync(ct);
            }
        }

        await using var countCmd = conn.CreateCommand();
        countCmd.CommandText = "SELECT COUNT(*) FROM public.parent_support_requests;";
        var countObj = await countCmd.ExecuteScalarAsync(ct);
        var existingCount = countObj != null && countObj != DBNull.Value ? Convert.ToInt64(countObj) : 0;

        if (existingCount == 0)
        {
            var baseTime = DateTime.UtcNow.AddDays(-20);
            for (var i = 0; i < _seedSupportRequests.Count; i++)
            {
                var item = _seedSupportRequests[i];
                var stepsJson = System.Text.Json.JsonSerializer.Serialize(item.ProgressSteps ?? new List<SupportProgressStepDto>());
                await using var insertCmd = conn.CreateCommand();
                insertCmd.CommandText = @"
                    INSERT INTO public.parent_support_requests (
                        id, parent_user_id, student_id, student_name, request_code,
                        request_type, request_type_text_vi, subject, description,
                        status, status_text_vi, response_note,
                        attachment_name, attachment_url, attachment_size,
                        progress_steps_json, created_at_text, created_at, updated_at
                    ) VALUES (
                        @id, @pUid, NULL, NULL, @code,
                        @rType, @rTypeVi, @subj, @desc,
                        @status, @statusVi, @respNote,
                        @attName, @attUrl, @attSize,
                        @steps::jsonb, @createdText, @createdAt, @updatedAt
                    ) ON CONFLICT (id) DO NOTHING;";
                void AddP(string name, object? val)
                {
                    var p = insertCmd.CreateParameter();
                    p.ParameterName = name;
                    p.Value = val ?? DBNull.Value;
                    insertCmd.Parameters.Add(p);
                }
                AddP("id", item.Id);
                AddP("pUid", Guid.Empty);
                AddP("code", item.RequestCode);
                AddP("rType", item.RequestType);
                AddP("rTypeVi", item.RequestTypeTextVi);
                AddP("subj", item.Subject);
                AddP("desc", item.Description);
                AddP("status", item.Status);
                AddP("statusVi", item.StatusTextVi);
                AddP("respNote", item.ResponseNote);
                AddP("attName", item.AttachmentName);
                AddP("attUrl", item.AttachmentUrl);
                AddP("attSize", item.AttachmentSize);
                AddP("steps", stepsJson);
                AddP("createdText", item.CreatedAt);
                AddP("createdAt", baseTime.AddDays(_seedSupportRequests.Count - i));
                AddP("updatedAt", baseTime.AddDays(_seedSupportRequests.Count - i));
                await insertCmd.ExecuteNonQueryAsync(ct);
            }
        }
    }

    public async Task<List<ParentSupportRequestDto>> GetSupportRequestsAsync(
        Guid userId,
        Guid? studentId = null,
        string? search = null,
        string? requestType = null,
        CancellationToken ct = default)
    {
        await EnsureSupportRequestTablesAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            SELECT id, student_id, student_name, request_code, request_type, request_type_text_vi,
                   subject, description, status, status_text_vi, created_at_text,
                   response_note, attachment_name, attachment_url, attachment_size,
                   progress_steps_json, rating, rating_comment
            FROM public.parent_support_requests
            WHERE (parent_user_id = @uId OR parent_user_id = '00000000-0000-0000-0000-000000000000'::uuid)
              AND (CAST(@sId AS uuid) IS NULL OR student_id IS NULL OR student_id = CAST(@sId AS uuid))
              AND (CAST(@rType AS text) IS NULL OR request_type = CAST(@rType AS text))
              AND (
                  CAST(@q AS text) IS NULL
                  OR request_code ILIKE '%' || CAST(@q AS text) || '%'
                  OR subject ILIKE '%' || CAST(@q AS text) || '%'
                  OR description ILIKE '%' || CAST(@q AS text) || '%'
                  OR COALESCE(student_name, '') ILIKE '%' || CAST(@q AS text) || '%'
              )
            ORDER BY created_at DESC;";
        var pu = cmd.CreateParameter(); pu.ParameterName = "uId"; pu.DbType = DbType.Guid; pu.Value = userId; cmd.Parameters.Add(pu);
        var ps = cmd.CreateParameter(); ps.ParameterName = "sId"; ps.DbType = DbType.Guid; ps.Value = studentId.HasValue && studentId.Value != Guid.Empty ? studentId.Value : DBNull.Value; cmd.Parameters.Add(ps);
        var prt = cmd.CreateParameter(); prt.ParameterName = "rType"; prt.DbType = DbType.String; prt.Value = !string.IsNullOrWhiteSpace(requestType) && !requestType.Equals("all", StringComparison.OrdinalIgnoreCase) ? requestType.Trim() : DBNull.Value; cmd.Parameters.Add(prt);
        var pq = cmd.CreateParameter(); pq.ParameterName = "q"; pq.DbType = DbType.String; pq.Value = !string.IsNullOrWhiteSpace(search) ? search.Trim() : DBNull.Value; cmd.Parameters.Add(pq);

        var list = new List<ParentSupportRequestDto>();
        await using (var rdr = await cmd.ExecuteReaderAsync(ct))
        {
            while (await rdr.ReadAsync(ct))
            {
                List<SupportProgressStepDto> steps = new();
                if (!rdr.IsDBNull(15))
                {
                    try
                    {
                        steps = System.Text.Json.JsonSerializer.Deserialize<List<SupportProgressStepDto>>(rdr.GetString(15)) ?? new();
                    }
                    catch { }
                }

                list.Add(new ParentSupportRequestDto
                {
                    Id = rdr.GetGuid(0),
                    StudentId = rdr.IsDBNull(1) ? null : rdr.GetGuid(1),
                    StudentName = rdr.IsDBNull(2) ? null : rdr.GetString(2),
                    RequestCode = rdr.GetString(3),
                    RequestType = rdr.GetString(4),
                    RequestTypeTextVi = rdr.GetString(5),
                    Subject = rdr.GetString(6),
                    Description = rdr.GetString(7),
                    Status = rdr.GetString(8),
                    StatusTextVi = rdr.GetString(9),
                    CreatedAt = rdr.GetString(10),
                    ResponseNote = rdr.IsDBNull(11) ? null : rdr.GetString(11),
                    AttachmentName = rdr.IsDBNull(12) ? null : rdr.GetString(12),
                    AttachmentUrl = rdr.IsDBNull(13) ? null : rdr.GetString(13),
                    AttachmentSize = rdr.IsDBNull(14) ? null : rdr.GetString(14),
                    ProgressSteps = steps,
                    Rating = rdr.IsDBNull(16) ? null : rdr.GetInt32(16),
                    RatingComment = rdr.IsDBNull(17) ? null : rdr.GetString(17)
                });
            }
        }

        if (list.Count > 0)
        {
            var reqIds = list.Select(x => x.Id).ToArray();
            await using var repCmd = conn.CreateCommand();
            repCmd.CommandText = @"
                SELECT id, request_id, sender_role, sender_name, content,
                       attachment_name, attachment_url, attachment_size, created_at_text
                FROM public.parent_support_replies
                WHERE request_id = ANY(@ids)
                ORDER BY created_at ASC;";
            var pIds = repCmd.CreateParameter();
            pIds.ParameterName = "ids";
            pIds.Value = reqIds;
            repCmd.Parameters.Add(pIds);

            var replyLookup = new Dictionary<Guid, List<SupportReplyDto>>();
            await using var repRdr = await repCmd.ExecuteReaderAsync(ct);
            while (await repRdr.ReadAsync(ct))
            {
                var reqId = repRdr.GetGuid(1);
                if (!replyLookup.TryGetValue(reqId, out var rList))
                {
                    rList = new List<SupportReplyDto>();
                    replyLookup[reqId] = rList;
                }
                rList.Add(new SupportReplyDto
                {
                    Id = repRdr.GetGuid(0),
                    RequestId = reqId,
                    SenderRole = repRdr.GetString(2),
                    SenderName = repRdr.GetString(3),
                    Content = repRdr.GetString(4),
                    AttachmentName = repRdr.IsDBNull(5) ? null : repRdr.GetString(5),
                    AttachmentUrl = repRdr.IsDBNull(6) ? null : repRdr.GetString(6),
                    AttachmentSize = repRdr.IsDBNull(7) ? null : repRdr.GetString(7),
                    CreatedAt = repRdr.GetString(8)
                });
            }

            foreach (var item in list)
            {
                if (replyLookup.TryGetValue(item.Id, out var replies))
                {
                    item.Replies = replies;
                }
            }
        }

        return list;
    }

    public async Task<ParentSupportRequestDto> CreateSupportRequestAsync(Guid userId, CreateParentSupportRequestDto request, CancellationToken ct = default)
    {
        await EnsureSupportRequestTablesAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        string typeVi = request.RequestType switch
        {
            "info" => "Hỗ trợ thông tin học sinh",
            "academic" => "Thắc mắc về học tập",
            "fee" => "Hỗ trợ khoản thu",
            "issue" => "Phản ánh vấn đề",
            "suggestion" => "Góp ý nhà trường",
            _ => "Hỗ trợ chung"
        };

        string? studentName = request.StudentName;
        if (string.IsNullOrWhiteSpace(studentName) && request.StudentId.HasValue && request.StudentId.Value != Guid.Empty)
        {
            studentName = await _dbContext.Profiles
                .AsNoTracking()
                .Where(p => p.Id == request.StudentId.Value)
                .Select(p => p.FullName)
                .FirstOrDefaultAsync(ct);
        }

        await using var seqCmd = conn.CreateCommand();
        seqCmd.CommandText = "SELECT COUNT(*) FROM public.parent_support_requests;";
        var totalObj = await seqCmd.ExecuteScalarAsync(ct);
        var total = totalObj != null && totalObj != DBNull.Value ? Convert.ToInt32(totalObj) : 6;
        var nextNum = 51 + total;

        var now = DateTime.Now;
        var progressSteps = new List<SupportProgressStepDto>
        {
            new() { StepName = "Đã tiếp nhận", Timestamp = $"{now:dd/MM} – {now:HH:mm}", State = "completed" },
            new() { StepName = "Đang xử lý", Timestamp = $"{now:dd/MM} – {now:HH:mm}", State = "active" },
            new() { StepName = "Phản hồi", Timestamp = $"(Dự kiến: {now.AddDays(1):dd/MM})", State = "pending" },
            new() { StepName = "Hoàn tất", Timestamp = null, State = "pending" }
        };

        var newReq = new ParentSupportRequestDto
        {
            Id = Guid.NewGuid(),
            StudentId = request.StudentId.HasValue && request.StudentId.Value != Guid.Empty ? request.StudentId.Value : null,
            StudentName = studentName,
            RequestCode = $"HT{nextNum:00000}",
            RequestType = request.RequestType,
            RequestTypeTextVi = typeVi,
            Subject = request.Subject.Trim(),
            Description = request.Description.Trim(),
            AttachmentName = request.AttachmentName,
            AttachmentUrl = request.AttachmentUrl,
            AttachmentSize = request.AttachmentSize,
            Status = "processing",
            StatusTextVi = "Đang xử lý",
            CreatedAt = now.ToString("dd/MM/yyyy"),
            ResponseNote = "Nhà trường đã tiếp nhận yêu cầu của quý phụ huynh và đang chuyển tiếp bộ phận phụ trách xử lý.",
            ProgressSteps = progressSteps
        };

        var stepsJson = System.Text.Json.JsonSerializer.Serialize(progressSteps);
        await using var insertCmd = conn.CreateCommand();
        insertCmd.CommandText = @"
            INSERT INTO public.parent_support_requests (
                id, parent_user_id, student_id, student_name, request_code,
                request_type, request_type_text_vi, subject, description,
                status, status_text_vi, response_note,
                attachment_name, attachment_url, attachment_size,
                progress_steps_json, created_at_text, created_at, updated_at
            ) VALUES (
                @id, @pUid, @sId, @sName, @code,
                @rType, @rTypeVi, @subj, @desc,
                @status, @statusVi, @respNote,
                @attName, @attUrl, @attSize,
                @steps::jsonb, @createdText, @createdAt, @updatedAt
            );";
        void AddP(string name, object? val)
        {
            var p = insertCmd.CreateParameter();
            p.ParameterName = name;
            p.Value = val ?? DBNull.Value;
            insertCmd.Parameters.Add(p);
        }
        AddP("id", newReq.Id);
        AddP("pUid", userId);
        AddP("sId", newReq.StudentId);
        AddP("sName", newReq.StudentName);
        AddP("code", newReq.RequestCode);
        AddP("rType", newReq.RequestType);
        AddP("rTypeVi", newReq.RequestTypeTextVi);
        AddP("subj", newReq.Subject);
        AddP("desc", newReq.Description);
        AddP("status", newReq.Status);
        AddP("statusVi", newReq.StatusTextVi);
        AddP("respNote", newReq.ResponseNote);
        AddP("attName", newReq.AttachmentName);
        AddP("attUrl", newReq.AttachmentUrl);
        AddP("attSize", newReq.AttachmentSize);
        AddP("steps", stepsJson);
        AddP("createdText", newReq.CreatedAt);
        AddP("createdAt", DateTime.UtcNow);
        AddP("updatedAt", DateTime.UtcNow);
        await insertCmd.ExecuteNonQueryAsync(ct);

        return newReq;
    }

    private async Task<ParentSupportRequestDto?> GetSupportRequestByIdInternalAsync(Guid userId, Guid requestId, CancellationToken ct = default)
    {
        var all = await GetSupportRequestsAsync(userId, null, null, null, ct);
        return all.FirstOrDefault(r => r.Id == requestId);
    }

    public async Task<List<SupportFaqDto>> GetSupportFaqsAsync(CancellationToken ct = default)
    {
        await EnsureSupportRequestTablesAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            SELECT id, category, question, answer, sort_order
            FROM public.parent_support_faqs
            ORDER BY sort_order ASC, question ASC;";
        var list = new List<SupportFaqDto>();
        await using var rdr = await cmd.ExecuteReaderAsync(ct);
        while (await rdr.ReadAsync(ct))
        {
            list.Add(new SupportFaqDto
            {
                Id = rdr.GetGuid(0),
                Category = rdr.GetString(1),
                Question = rdr.GetString(2),
                Answer = rdr.GetString(3),
                SortOrder = rdr.GetInt32(4)
            });
        }
        return list;
    }

    public async Task<ParentSupportRequestDto?> AddSupportReplyAsync(Guid userId, Guid requestId, CreateSupportReplyDto input, CancellationToken ct = default)
    {
        await EnsureSupportRequestTablesAsync(ct);
        var existing = await GetSupportRequestByIdInternalAsync(userId, requestId, ct);
        if (existing == null) return null;

        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        var senderRole = string.Equals(input.SenderRole, "school", StringComparison.OrdinalIgnoreCase) ? "school" : "parent";
        var senderName = !string.IsNullOrWhiteSpace(input.SenderName)
            ? input.SenderName.Trim()
            : (senderRole == "school" ? "Bộ phận Hỗ trợ Nhà trường" : "Phụ huynh");
        var now = DateTime.Now;
        var createdText = now.ToString("dd/MM/yyyy HH:mm");

        await using (var ins = conn.CreateCommand())
        {
            ins.CommandText = @"
                INSERT INTO public.parent_support_replies (
                    id, request_id, sender_role, sender_name, content,
                    attachment_name, attachment_url, attachment_size, created_at_text, created_at
                ) VALUES (
                    @id, @reqId, @role, @name, @content,
                    @attName, @attUrl, @attSize, @createdText, @createdAt
                );";
            void AddP(string n, object? v)
            {
                var p = ins.CreateParameter();
                p.ParameterName = n;
                p.Value = v ?? DBNull.Value;
                ins.Parameters.Add(p);
            }
            AddP("id", Guid.NewGuid());
            AddP("reqId", requestId);
            AddP("role", senderRole);
            AddP("name", senderName);
            AddP("content", input.Content.Trim());
            AddP("attName", input.AttachmentName);
            AddP("attUrl", input.AttachmentUrl);
            AddP("attSize", input.AttachmentSize);
            AddP("createdText", createdText);
            AddP("createdAt", DateTime.UtcNow);
            await ins.ExecuteNonQueryAsync(ct);
        }

        var steps = existing.ProgressSteps?.Count == 4
            ? existing.ProgressSteps
            : new List<SupportProgressStepDto>
            {
                new() { StepName = "Đã tiếp nhận", Timestamp = $"{now:dd/MM} – {now:HH:mm}", State = "completed" },
                new() { StepName = "Đang xử lý", Timestamp = $"{now:dd/MM} – {now:HH:mm}", State = "active" },
                new() { StepName = "Phản hồi", Timestamp = null, State = "pending" },
                new() { StepName = "Hoàn tất", Timestamp = null, State = "pending" }
            };

        string nextStatus = existing.Status;
        string nextStatusVi = existing.StatusTextVi;
        string? nextResponseNote = existing.ResponseNote;

        if (senderRole == "school")
        {
            nextStatus = "responded";
            nextStatusVi = "Đã phản hồi";
            nextResponseNote = input.Content.Trim();
            steps[0].State = "completed";
            steps[1].State = "completed";
            steps[2].State = "completed";
            steps[2].Timestamp = $"{now:dd/MM} – {now:HH:mm}";
            if (steps[3].State != "completed") steps[3].State = "active";
        }
        else if (existing.Status == "closed")
        {
            nextStatus = "processing";
            nextStatusVi = "Đang xử lý";
            steps[1].State = "active";
            steps[2].State = "pending";
            steps[3].State = "pending";
        }

        var stepsJson = System.Text.Json.JsonSerializer.Serialize(steps);
        await using (var upd = conn.CreateCommand())
        {
            upd.CommandText = @"
                UPDATE public.parent_support_requests
                SET status = @status,
                    status_text_vi = @statusVi,
                    response_note = @respNote,
                    progress_steps_json = @steps::jsonb,
                    updated_at = @updatedAt
                WHERE id = @id;";
            void AddP(string n, object? v)
            {
                var p = upd.CreateParameter();
                p.ParameterName = n;
                p.Value = v ?? DBNull.Value;
                upd.Parameters.Add(p);
            }
            AddP("id", requestId);
            AddP("status", nextStatus);
            AddP("statusVi", nextStatusVi);
            AddP("respNote", nextResponseNote);
            AddP("steps", stepsJson);
            AddP("updatedAt", DateTime.UtcNow);
            await upd.ExecuteNonQueryAsync(ct);
        }

        return await GetSupportRequestByIdInternalAsync(userId, requestId, ct);
    }

    public async Task<ParentSupportRequestDto?> CloseSupportRequestAsync(Guid userId, Guid requestId, CancellationToken ct = default)
    {
        await EnsureSupportRequestTablesAsync(ct);
        var existing = await GetSupportRequestByIdInternalAsync(userId, requestId, ct);
        if (existing == null) return null;

        var now = DateTime.Now;
        var steps = existing.ProgressSteps?.Count == 4
            ? existing.ProgressSteps
            : new List<SupportProgressStepDto>
            {
                new() { StepName = "Đã tiếp nhận", Timestamp = $"{now:dd/MM} – {now:HH:mm}", State = "completed" },
                new() { StepName = "Đang xử lý", Timestamp = $"{now:dd/MM} – {now:HH:mm}", State = "completed" },
                new() { StepName = "Phản hồi", Timestamp = $"{now:dd/MM} – {now:HH:mm}", State = "completed" },
                new() { StepName = "Hoàn tất", Timestamp = $"{now:dd/MM} – {now:HH:mm}", State = "completed" }
            };
        foreach (var s in steps)
        {
            s.State = "completed";
            if (string.IsNullOrWhiteSpace(s.Timestamp))
                s.Timestamp = $"{now:dd/MM} – {now:HH:mm}";
        }

        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await using var upd = conn.CreateCommand();
        upd.CommandText = @"
            UPDATE public.parent_support_requests
            SET status = 'closed',
                status_text_vi = 'Đã đóng',
                progress_steps_json = @steps::jsonb,
                updated_at = @updatedAt
            WHERE id = @id;";
        var pId = upd.CreateParameter(); pId.ParameterName = "id"; pId.Value = requestId; upd.Parameters.Add(pId);
        var pSt = upd.CreateParameter(); pSt.ParameterName = "steps"; pSt.Value = System.Text.Json.JsonSerializer.Serialize(steps); upd.Parameters.Add(pSt);
        var pUp = upd.CreateParameter(); pUp.ParameterName = "updatedAt"; pUp.Value = DateTime.UtcNow; upd.Parameters.Add(pUp);
        await upd.ExecuteNonQueryAsync(ct);

        return await GetSupportRequestByIdInternalAsync(userId, requestId, ct);
    }

    public async Task<ParentSupportRequestDto?> ReopenSupportRequestAsync(Guid userId, Guid requestId, CancellationToken ct = default)
    {
        await EnsureSupportRequestTablesAsync(ct);
        var existing = await GetSupportRequestByIdInternalAsync(userId, requestId, ct);
        if (existing == null) return null;

        var now = DateTime.Now;
        var steps = existing.ProgressSteps?.Count == 4
            ? existing.ProgressSteps
            : new List<SupportProgressStepDto>
            {
                new() { StepName = "Đã tiếp nhận", Timestamp = $"{now:dd/MM} – {now:HH:mm}", State = "completed" },
                new() { StepName = "Đang xử lý", Timestamp = $"{now:dd/MM} – {now:HH:mm}", State = "active" },
                new() { StepName = "Phản hồi", Timestamp = null, State = "pending" },
                new() { StepName = "Hoàn tất", Timestamp = null, State = "pending" }
            };
        steps[0].State = "completed";
        steps[1].State = "active";
        steps[2].State = "pending";
        steps[3].State = "pending";
        steps[3].Timestamp = null;

        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await using var upd = conn.CreateCommand();
        upd.CommandText = @"
            UPDATE public.parent_support_requests
            SET status = 'processing',
                status_text_vi = 'Đang xử lý',
                progress_steps_json = @steps::jsonb,
                updated_at = @updatedAt
            WHERE id = @id;";
        var pId = upd.CreateParameter(); pId.ParameterName = "id"; pId.Value = requestId; upd.Parameters.Add(pId);
        var pSt = upd.CreateParameter(); pSt.ParameterName = "steps"; pSt.Value = System.Text.Json.JsonSerializer.Serialize(steps); upd.Parameters.Add(pSt);
        var pUp = upd.CreateParameter(); pUp.ParameterName = "updatedAt"; pUp.Value = DateTime.UtcNow; upd.Parameters.Add(pUp);
        await upd.ExecuteNonQueryAsync(ct);

        return await GetSupportRequestByIdInternalAsync(userId, requestId, ct);
    }

    public async Task<ParentSupportRequestDto?> RateSupportRequestAsync(Guid userId, Guid requestId, RateSupportRequestDto input, CancellationToken ct = default)
    {
        await EnsureSupportRequestTablesAsync(ct);
        var existing = await GetSupportRequestByIdInternalAsync(userId, requestId, ct);
        if (existing == null) return null;

        var clamped = Math.Clamp(input.Rating, 1, 5);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        await using var upd = conn.CreateCommand();
        upd.CommandText = @"
            UPDATE public.parent_support_requests
            SET rating = @rating,
                rating_comment = @comment,
                rated_at = @ratedAt,
                updated_at = @updatedAt
            WHERE id = @id;";
        var pId = upd.CreateParameter(); pId.ParameterName = "id"; pId.Value = requestId; upd.Parameters.Add(pId);
        var pRt = upd.CreateParameter(); pRt.ParameterName = "rating"; pRt.Value = clamped; upd.Parameters.Add(pRt);
        var pCm = upd.CreateParameter(); pCm.ParameterName = "comment"; pCm.Value = string.IsNullOrWhiteSpace(input.Comment) ? DBNull.Value : input.Comment.Trim(); upd.Parameters.Add(pCm);
        var pRa = upd.CreateParameter(); pRa.ParameterName = "ratedAt"; pRa.Value = DateTime.UtcNow; upd.Parameters.Add(pRa);
        var pUp = upd.CreateParameter(); pUp.ParameterName = "updatedAt"; pUp.Value = DateTime.UtcNow; upd.Parameters.Add(pUp);
        await upd.ExecuteNonQueryAsync(ct);

        return await GetSupportRequestByIdInternalAsync(userId, requestId, ct);
    }
}
