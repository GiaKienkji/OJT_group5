using System.Data;
using System.Collections.Concurrent;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SOMS.Application.Modules.Academic;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;
using SOMS.Domain.Entities;
using SOMS.Infrastructure.Data;

namespace SOMS.Infrastructure.Services;

public partial class StudentPortalService : IStudentPortalService
{
    private readonly SomsDbContext _dbContext;
    private readonly ILogger<StudentPortalService> _logger;
    private readonly AcademicScheduleStore _schedule;
    private readonly TimeProvider _clock;
    private readonly bool _useDemoTimetable;
    private static bool _dataEnsured = false;
    private static readonly object _syncLock = new();
    private static readonly List<SupportRequestDto> _mockSupportRequests = new()
    {
        new()
        {
            Id = Guid.Parse("10000000-0000-0000-0000-000000000032"),
            RequestCode = "HT0032",
            RequestType = "exam",
            RequestTypeTextVi = "Lịch thi & Kiểm tra",
            Subject = "Hỏi về lịch kiểm tra giữa kỳ",
            Description = "Em muốn hỏi về thời gian công bố phòng thi chi tiết các môn kiểm tra chung giữa kỳ I và danh sách số báo danh khối 11.",
            Department = "Phòng Giáo vụ",
            Priority = "normal",
            Status = "processing",
            StatusTextVi = "Đang xử lý",
            CreatedAt = new DateTime(2026, 11, 8, 14, 20, 0),
            AssignedOfficerName = "Thầy Lê Hoàng Nam (Phòng Giáo vụ)",
            ResponseNote = "Phòng Giáo vụ đã tiếp nhận yêu cầu. Danh sách phòng thi và số báo danh đang được rà soát và sẽ công bố chính thức trước ngày 12/11/2026.",
            Timeline = new()
            {
                new() { StepKey = "submitted", StepName = "Đã gửi yêu cầu", Description = "Học sinh gửi yêu cầu hỗ trợ lên cổng SOMS", Timestamp = new DateTime(2026, 11, 8, 14, 20, 0), IsCompleted = true, IsCurrent = false },
                new() { StepKey = "received", StepName = "Đã tiếp nhận", Description = "Văn phòng tiếp nhận & phân công chuyên viên xử lý", Timestamp = new DateTime(2026, 11, 8, 14, 35, 0), IsCompleted = true, IsCurrent = false },
                new() { StepKey = "processing", StepName = "Đang thụ lý", Description = "Thầy Lê Hoàng Nam đang rà soát danh sách phòng thi", Timestamp = new DateTime(2026, 11, 8, 15, 0, 0), IsCompleted = true, IsCurrent = true },
                new() { StepKey = "resolved", StepName = "Phản hồi kết quả", Description = "Gửi công văn hoặc hướng dẫn giải quyết cho học sinh", IsCompleted = false, IsCurrent = false },
                new() { StepKey = "completed", StepName = "Hoàn tất & Đóng phiếu", Description = "Học sinh xác nhận hài lòng và kết thúc phiếu hỗ trợ", IsCompleted = false, IsCurrent = false }
            },
            Messages = new()
            {
                new()
                {
                    Id = "msg-32-1",
                    SenderRole = "student",
                    SenderName = "Nguyễn Minh Anh (11A1)",
                    Message = "Em muốn hỏi về thời gian công bố phòng thi chi tiết các môn kiểm tra chung giữa kỳ I và danh sách số báo danh khối 11.",
                    CreatedAt = new DateTime(2026, 11, 8, 14, 20, 0)
                },
                new()
                {
                    Id = "msg-32-2",
                    SenderRole = "staff",
                    SenderName = "Thầy Lê Hoàng Nam (Phòng Giáo vụ)",
                    Message = "Chào em Minh Anh, Phòng Giáo vụ đã tiếp nhận câu hỏi của em. Danh sách số báo danh và phòng thi chi tiết các môn thi chung đang được rà soát lần cuối và sẽ niêm yết trên cổng thông tin trước ngày 12/11/2026.",
                    CreatedAt = new DateTime(2026, 11, 8, 15, 05, 0)
                }
            }
        },
        new()
        {
            Id = Guid.Parse("10000000-0000-0000-0000-000000000027"),
            RequestCode = "HT0027",
            RequestType = "technical",
            RequestTypeTextVi = "Hệ thống & Điểm số",
            Subject = "Không xem được kết quả học tập",
            Description = "Em đăng nhập vào mục Kết quả học tập thì hệ thống thông báo lỗi không tải được bảng điểm thành phần môn Tin học và Tiếng Anh.",
            Department = "Phòng Công nghệ thông tin",
            Priority = "normal",
            Status = "resolved",
            StatusTextVi = "Đã phản hồi",
            CreatedAt = new DateTime(2026, 11, 6, 9, 15, 0),
            DecidedAt = new DateTime(2026, 11, 6, 11, 30, 0),
            AssignedOfficerName = "Kỹ thuật viên Nguyễn Hải Đăng (Phòng CNTT)",
            ResponseNote = "Đội ngũ Kỹ thuật CNTT đã kiểm tra và khắc phục lỗi đồng bộ dữ liệu điểm của lớp 11A1. Hiện em đã có thể xem điểm bình thường. Em vui lòng tải lại trang (F5).",
            Timeline = new()
            {
                new() { StepKey = "submitted", StepName = "Đã gửi yêu cầu", Description = "Gửi báo lỗi hệ thống kết quả học tập", Timestamp = new DateTime(2026, 11, 6, 9, 15, 0), IsCompleted = true, IsCurrent = false },
                new() { StepKey = "received", StepName = "Đã tiếp nhận", Description = "Phòng CNTT tiếp nhận thông tin sự cố", Timestamp = new DateTime(2026, 11, 6, 9, 30, 0), IsCompleted = true, IsCurrent = false },
                new() { StepKey = "processing", StepName = "Đang xử lý kỹ thuật", Description = "Đồng bộ lại phân quyền cơ sở dữ liệu điểm", Timestamp = new DateTime(2026, 11, 6, 10, 15, 0), IsCompleted = true, IsCurrent = false },
                new() { StepKey = "resolved", StepName = "Đã phản hồi", Description = "Đã hoàn thành sửa lỗi và thông báo cho học sinh", Timestamp = new DateTime(2026, 11, 6, 11, 30, 0), IsCompleted = true, IsCurrent = true },
                new() { StepKey = "completed", StepName = "Hoàn tất & Đóng phiếu", Description = "Chờ học sinh kiểm tra và xác nhận hài lòng", IsCompleted = false, IsCurrent = false }
            },
            Messages = new()
            {
                new()
                {
                    Id = "msg-27-1",
                    SenderRole = "student",
                    SenderName = "Nguyễn Minh Anh (11A1)",
                    Message = "Em đăng nhập vào mục Kết quả học tập thì hệ thống thông báo lỗi không tải được bảng điểm thành phần môn Tin học và Tiếng Anh.",
                    CreatedAt = new DateTime(2026, 11, 6, 9, 15, 0)
                },
                new()
                {
                    Id = "msg-27-2",
                    SenderRole = "staff",
                    SenderName = "Kỹ thuật viên Nguyễn Hải Đăng (Phòng CNTT)",
                    Message = "Chào em Minh Anh, kỹ thuật viên đã kiểm tra lại log hệ thống, lỗi do phân quyền truy xuất dữ liệu tạm thời của khối 11. Thầy đang tiến hành đồng bộ lại ngay.",
                    CreatedAt = new DateTime(2026, 11, 6, 10, 20, 0)
                },
                new()
                {
                    Id = "msg-27-3",
                    SenderRole = "staff",
                    SenderName = "Kỹ thuật viên Nguyễn Hải Đăng (Phòng CNTT)",
                    Message = "Đội ngũ Kỹ thuật CNTT đã kiểm tra và khắc phục xong lỗi đồng bộ dữ liệu điểm của lớp 11A1. Hiện em đã có thể xem điểm bình thường. Em vui lòng tải lại trang (F5) và xác nhận giúp thầy nhé.",
                    CreatedAt = new DateTime(2026, 11, 6, 11, 30, 0)
                }
            }
        },
        new()
        {
            Id = Guid.Parse("10000000-0000-0000-0000-000000000021"),
            RequestCode = "HT0021",
            RequestType = "student_record",
            RequestTypeTextVi = "Hồ sơ cá nhân",
            Subject = "Đề nghị điều chỉnh thông tin cá nhân",
            Description = "Em vừa được cấp thẻ Căn cước công dân gắn chip mới nên muốn cập nhật số CCCD và ngày cấp mới vào học bạ điện tử.",
            Department = "Phòng Giáo vụ",
            Priority = "normal",
            Status = "completed",
            StatusTextVi = "Đã hoàn tất",
            CreatedAt = new DateTime(2026, 11, 2, 16, 40, 0),
            DecidedAt = new DateTime(2026, 11, 3, 10, 0, 0),
            AssignedOfficerName = "Cô Trần Thị Mai (Phòng Giáo vụ)",
            ResponseNote = "Cán bộ quản lý hồ sơ đã đối chiếu với ảnh chụp CCCD đính kèm và cập nhật thành công vào cơ sở dữ liệu học sinh của Sở GD&ĐT ngày 03/11/2026.",
            Timeline = new()
            {
                new() { StepKey = "submitted", StepName = "Đã gửi yêu cầu", Description = "Gửi thông tin cập nhật số CCCD mới", Timestamp = new DateTime(2026, 11, 2, 16, 40, 0), IsCompleted = true, IsCurrent = false },
                new() { StepKey = "received", StepName = "Đã tiếp nhận", Description = "Cô Trần Thị Mai tiếp nhận hồ sơ", Timestamp = new DateTime(2026, 11, 3, 8, 15, 0), IsCompleted = true, IsCurrent = false },
                new() { StepKey = "processing", StepName = "Đang xử lý", Description = "Đối chiếu bản quét CCCD và đồng bộ cơ sở dữ liệu", Timestamp = new DateTime(2026, 11, 3, 9, 30, 0), IsCompleted = true, IsCurrent = false },
                new() { StepKey = "resolved", StepName = "Đã giải quyết", Description = "Cập nhật thành công thông tin vào học bạ điện tử", Timestamp = new DateTime(2026, 11, 3, 10, 0, 0), IsCompleted = true, IsCurrent = false },
                new() { StepKey = "completed", StepName = "Hoàn tất & Đã đánh giá", Description = "Học sinh đánh giá 5 sao cho dịch vụ hỗ trợ", Timestamp = new DateTime(2026, 11, 3, 11, 0, 0), IsCompleted = true, IsCurrent = true }
            },
            Messages = new()
            {
                new()
                {
                    Id = "msg-21-1",
                    SenderRole = "student",
                    SenderName = "Nguyễn Minh Anh (11A1)",
                    Message = "Em vừa được cấp thẻ Căn cước công dân gắn chip mới nên muốn cập nhật số CCCD và ngày cấp mới vào học bạ điện tử.",
                    CreatedAt = new DateTime(2026, 11, 2, 16, 40, 0)
                },
                new()
                {
                    Id = "msg-21-2",
                    SenderRole = "staff",
                    SenderName = "Cô Trần Thị Mai (Phòng Giáo vụ)",
                    Message = "Chào em Minh Anh, cô đã đối chiếu với ảnh chụp CCCD đính kèm của em và đã cập nhật thành công số CCCD vào cơ sở dữ liệu học sinh của trường cũng như hệ thống ngành của Sở GD&ĐT rồi nhé.",
                    CreatedAt = new DateTime(2026, 11, 3, 10, 0, 0)
                },
                new()
                {
                    Id = "msg-21-3",
                    SenderRole = "student",
                    SenderName = "Nguyễn Minh Anh (11A1)",
                    Message = "Dạ em đã kiểm tra lại trong phần Hồ sơ học sinh, thông tin số CCCD và ngày cấp đã đúng rồi ạ. Em cảm ơn cô nhiều!",
                    CreatedAt = new DateTime(2026, 11, 3, 10, 45, 0)
                }
            },
            Rating = new()
            {
                RatingScore = 5,
                Tags = new() { "Xử lý nhanh chóng", "Thái độ nhiệt tình", "Đầy đủ thông tin" },
                Feedback = "Cô Mai hỗ trợ rất nhanh và tận tình, em cảm ơn cô nhiều ạ!",
                RatedAt = new DateTime(2026, 11, 3, 11, 0, 0)
            }
        }
    };

    private static readonly List<StudentAdministrativeServiceDto> _mockAdministrativeServices = new()
    {
        new()
        {
            Id = "srv-1",
            Code = "SRV_CERT",
            Title = "Giấy xác nhận học sinh",
            Description = "Xác nhận đang theo học tại trường để làm thủ tục vay vốn sinh viên, giảm giá vé xe buýt, hoãn NVQS hoặc xin học bổng.",
            ProcessingDays = 1,
            Icon = "award",
            Department = "Phòng Giáo vụ",
            CommonPurposes = new() { "Làm vé tháng xe buýt học sinh / sinh viên", "Vay vốn Ngân hàng Chính sách xã hội", "Tạm hoãn nghĩa vụ quân sự", "Làm hồ sơ xin học bổng / du học", "Khác" },
            AllowsElectronicDelivery = true
        },
        new()
        {
            Id = "srv-2",
            Code = "SRV_CARD",
            Title = "Đơn xin cấp lại thẻ học sinh",
            Description = "Cấp lại thẻ học sinh thông minh có gắn mã QR / mã vạch định danh do bị mất, hỏng hoặc rách gãy.",
            ProcessingDays = 2,
            Icon = "credit-card",
            Department = "Phòng Giáo vụ",
            CommonPurposes = new() { "Bị mất thẻ học sinh", "Thẻ bị gãy / mờ mã QR không quét được", "Thay đổi ảnh / thông tin cá nhân" },
            AllowsElectronicDelivery = false
        },
        new()
        {
            Id = "srv-3",
            Code = "SRV_TRANSCRIPT",
            Title = "Bản sao học bạ & Bảng điểm có dấu BGH",
            Description = "Sao lục bảng điểm học tập các học kỳ hoặc toàn khóa có xác nhận và dấu mộc điện tử của Ban Giám hiệu.",
            ProcessingDays = 1,
            Icon = "file-text",
            Department = "Phòng Giáo vụ",
            CommonPurposes = new() { "Nộp hồ sơ xét tuyển sớm đại học", "Làm hồ sơ du học", "Chuyển trường / Chuyển nơi cư trú" },
            AllowsElectronicDelivery = true
        },
        new()
        {
            Id = "srv-4",
            Code = "SRV_LEAVE_EXEMPTION",
            Title = "Đơn xin miễn giảm môn GDQP-AN / GDTC",
            Description = "Đề nghị miễn học phần thực hành Giáo dục Quốc phòng - An ninh hoặc Giáo dục thể chất do lý do sức khỏe.",
            ProcessingDays = 2,
            Icon = "shield-alert",
            Department = "Phòng Giáo vụ",
            CommonPurposes = new() { "Lý do sức khỏe (kèm chỉ định của bệnh viện)", "Chấn thương cần điều trị dài ngày" },
            AllowsElectronicDelivery = true
        }
    };

    private static readonly List<StudentDocumentRequestDto> _mockDocumentRequests = new()
    {
        new()
        {
            Id = "doc-req-0089",
            RequestCode = "MC2026-0089",
            ServiceCode = "SRV_CERT",
            ServiceTitle = "Giấy xác nhận học sinh",
            StudentName = "Nguyễn Minh Anh",
            StudentCode = "HS230145",
            ClassName = "11A1",
            Purpose = "Làm vé tháng xe buýt học sinh / sinh viên",
            Quantity = 2,
            DeliveryMethod = "electronic",
            Status = "ready",
            StatusTextVi = "Đã có kết quả (Sẵn sàng tải)",
            DocumentNumber = "XN-11/2026/THPT-089",
            DocumentPdfContent = "BẢN ĐIỆN TỬ CÓ DẤU MỘC & CHỮ KÝ SỐ CỦA HIỆU TRƯỞNG TRƯỜNG THPT SOMS",
            CreatedAt = new DateTime(2026, 11, 10, 8, 30, 0),
            CompletedAt = new DateTime(2026, 11, 10, 14, 0, 0)
        },
        new()
        {
            Id = "doc-req-0045",
            RequestCode = "MC2026-0045",
            ServiceCode = "SRV_CARD",
            ServiceTitle = "Đơn xin cấp lại thẻ học sinh",
            StudentName = "Nguyễn Minh Anh",
            StudentCode = "HS230145",
            ClassName = "11A1",
            Purpose = "Bị mất thẻ học sinh",
            Quantity = 1,
            DeliveryMethod = "in_person",
            AppointmentDate = new DateTime(2026, 10, 22),
            AppointmentTimeSlot = "09:00 - 10:30",
            Status = "completed",
            StatusTextVi = "Đã nhận kết quả",
            DocumentNumber = "THE-2026-11A1-045",
            CreatedAt = new DateTime(2026, 10, 20, 15, 10, 0),
            CompletedAt = new DateTime(2026, 10, 22, 9, 30, 0)
        }
    };

    private static readonly List<AdministrativeFormTemplateDto> _mockFormTemplates = new()
    {
        new()
        {
            Id = "tmpl-1",
            Code = "BM-01",
            Title = "Đơn xin chuyển trường (Cấp THPT)",
            Description = "Mẫu chuẩn theo Thông tư của Bộ GD&ĐT dành cho học sinh chuyển đến hoặc chuyển đi tỉnh/thành phố khác.",
            FileType = "PDF",
            FileSize = "185 KB",
            Category = "transfer",
            DownloadFileName = "BM-01-Don-xin-chuyen-truong-THPT.pdf"
        },
        new()
        {
            Id = "tmpl-2",
            Code = "BM-02",
            Title = "Đơn đề nghị miễn giảm học phí & hỗ trợ chi phí học tập",
            Description = "Mẫu đơn theo Nghị định số 81/2021/NĐ-CP của Chính phủ cho đối tượng chính sách, hộ cận nghèo.",
            FileType = "PDF",
            FileSize = "215 KB",
            Category = "fee",
            DownloadFileName = "BM-02-Don-mien-giam-hoc-phi-ND81.pdf"
        },
        new()
        {
            Id = "tmpl-3",
            Code = "BM-03",
            Title = "Đơn xin cấp lại học bạ / bản sao hồ sơ học sinh",
            Description = "Dành cho cựu học sinh hoặc học sinh đang học có nguyện vọng sao lục hồ sơ phục vụ du học, xét tuyển.",
            FileType = "PDF",
            FileSize = "160 KB",
            Category = "record",
            DownloadFileName = "BM-03-Don-xin-cap-lai-hoc-ba.pdf"
        },
        new()
        {
            Id = "tmpl-4",
            Code = "BM-04",
            Title = "Bản cam kết chấp hành An toàn giao thông & Văn hóa học đường",
            Description = "Bản cam kết giữa học sinh, cha mẹ học sinh và nhà trường đầu năm học.",
            FileType = "PDF",
            FileSize = "140 KB",
            Category = "conduct",
            DownloadFileName = "BM-04-Cam-ket-ATGT-hoc-duong.pdf"
        }
    };
    private static readonly List<ProfileUpdateRequestDto> _mockUpdateRequests = new()
    {
        new()
        {
            OrderNo = 1,
            RequestContent = "Cập nhật số điện thoại liên hệ",
            SubmittedAt = "10/01/2025 – 14:20",
            Status = "approved",
            StatusTextVi = "Đã duyệt",
            ReviewedBy = "Phòng Giáo vụ",
            Note = "Đã cập nhật số điện thoại liên hệ chính thức vào hồ sơ CSDL học sinh."
        },
        new()
        {
            OrderNo = 2,
            RequestContent = "Bổ sung thông tin CCCD",
            SubmittedAt = "05/01/2025 – 09:15",
            Status = "pending",
            StatusTextVi = "Đang xử lý",
            ReviewedBy = "Phòng Giáo vụ",
            Note = "Đang đối chiếu dữ liệu định danh với Cơ sở dữ liệu Quốc gia về Dân cư."
        },
        new()
        {
            OrderNo = 3,
            RequestContent = "Chỉnh sửa địa chỉ liên hệ",
            SubmittedAt = "20/12/2024 – 16:30",
            Status = "rejected",
            StatusTextVi = "Từ chối",
            ReviewedBy = "Phòng Giáo vụ",
            Note = "Yêu cầu đính kèm bản sao giấy xác nhận thông tin cư trú hợp lệ."
        }
    };

    private static readonly List<StudentLeaveRequestDto> _mockStudentLeaveRequests = new()
    {
        new()
        {
            Id = Guid.NewGuid().ToString(),
            StudentId = "HS230145",
            StudentName = "Nguyễn Minh Anh",
            ClassName = "11A1",
            Reason = "Em bị sốt xuất huyết cần đi viện khám và nghỉ ngơi theo chỉ định của bác sĩ",
            ReasonCategory = "medical",
            Date = "14/01/2026",
            PeriodRange = "Cả buổi sáng (Tiết 1 - Tiết 5)",
            SubjectName = "Toàn bộ các tiết sáng Thứ Tư",
            TeacherName = "Cô Phạm Minh Thư",
            ParentPhone = "0912345678",
            Note = "Phụ huynh đã gọi điện thoại xác nhận với cô giáo chủ nhiệm",
            Status = "approved",
            StatusTextVi = "Đã duyệt (Có phép)",
            CreatedAt = "13/01/2026 19:30"
        },
        new()
        {
            Id = Guid.NewGuid().ToString(),
            StudentId = "HS230145",
            StudentName = "Nguyễn Minh Anh",
            ClassName = "11A1",
            Reason = "Tham gia kỳ thi Olympic Tin học trẻ cấp Tỉnh",
            ReasonCategory = "official",
            Date = "08/01/2026",
            PeriodRange = "Tiết 3 - Tiết 4",
            SubjectName = "Tin học & Hóa học",
            TeacherName = "Thầy Trần Đức Nam",
            ParentPhone = "0912345678",
            Note = "Có giấy triệu tập của Ban tổ chức gửi BGH nhà trường",
            Status = "approved",
            StatusTextVi = "Đã duyệt (Có phép)",
            CreatedAt = "07/01/2026 09:15"
        }
    };

    private static readonly Dictionary<string, TimetableHomeworkDto> _homeworkStore = new();
    private static readonly List<StudentAttendanceDisputeDto> _mockStudentDisputes = new()
    {
        new()
        {
            Id = Guid.NewGuid().ToString(),
            StudentId = "10000000-0000-0000-0000-000000000001",
            AttendanceDate = "07/01/2026",
            PeriodRange = "Tiết 1 – 5",
            SubjectList = "Toán, Ngữ văn, Tiếng Anh...",
            RecordedStatus = "late",
            DisputeType = "marked_wrong",
            Reason = "Em vào lớp đúng giờ nhưng cán bộ lớp điểm danh nhầm sang danh sách đi muộn. Cô bộ môn Tiết 1 đã xác nhận em có mặt đầy đủ lúc 07:05.",
            ContactPhone = "0912345678",
            Status = "pending",
            StatusTextVi = "Chờ GVCN xét duyệt",
            ResolutionNote = null,
            CreatedAt = "07/01/2026 16:30"
        }
    };
    private static bool _attendanceTablesEnsured = false;
    private static readonly object _attendanceSyncLock = new();
    private static bool _gradeTablesEnsured = false;
    private static readonly object _gradeSyncLock = new();
    private readonly IGradeCalculationService _gradeCalculationService;
    private readonly SOMS.Application.Common.Models.PaymentSettings _paymentSettings;
    private readonly SOMS.Application.Common.Interfaces.IPayOsClient? _payOsClient;
    private readonly SOMS.Application.Common.Interfaces.IGeminiAiService? _geminiAiService;

    public StudentPortalService(
        SomsDbContext dbContext,
        ILogger<StudentPortalService> logger,
        AcademicScheduleStore schedule,
        TimeProvider clock,
        IGradeCalculationService? gradeCalculationService = null,
        IOptions<SOMS.Application.Common.Models.PaymentSettings>? paymentSettings = null,
        SOMS.Application.Common.Interfaces.IPayOsClient? payOsClient = null,
        SOMS.Application.Common.Interfaces.IGeminiAiService? geminiAiService = null,
        IConfiguration? configuration = null)
    {
        _schedule = schedule;
        _clock = clock;
        _useDemoTimetable = configuration?.GetValue<bool>("StudentPortal:UseDemoTimetable") == true;
        _dbContext = dbContext;
        _logger = logger;
        _gradeCalculationService = gradeCalculationService ?? new GradeCalculationService();
        _paymentSettings = paymentSettings?.Value ?? new SOMS.Application.Common.Models.PaymentSettings();
        _payOsClient = payOsClient;
        _geminiAiService = geminiAiService;
    }

    /// <summary>
    /// Đảm bảo cơ sở dữ liệu Supabase PostgreSQL có đầy đủ dữ liệu thực thể học sinh,
    /// lớp học, thời khóa biểu, điểm số, chuyên cần, kỳ thi và thông báo liên kết trực tiếp với tài khoản học sinh.
    /// </summary>
    private async Task EnsureStudentDataAsync(Guid userId, CancellationToken ct)
    {
        if (_dataEnsured) return;

        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        try
        {
            await using var cmd = conn.CreateCommand();

            // 1. Kiểm tra school_id của user
            cmd.CommandText = "SELECT school_id FROM public.school_memberships WHERE user_id = @userId LIMIT 1;";
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);
            var schoolRes = await cmd.ExecuteScalarAsync(ct);
            Guid schoolId = schoolRes != null && schoolRes != DBNull.Value ? (Guid)schoolRes : Guid.Parse("11111111-1111-1111-1111-111111111111");

            // 2. Kiểm tra hoặc thêm học sinh vào bảng public.students
            cmd.Parameters.Clear();
            cmd.CommandText = "SELECT id, full_name, student_code FROM public.students WHERE user_id = @userId LIMIT 1;";
            var pUser2 = cmd.CreateParameter(); pUser2.ParameterName = "userId"; pUser2.Value = userId; cmd.Parameters.Add(pUser2);
            
            Guid? studentId = null;
            string studentName = string.Empty;
            string studentCode = string.Empty;

            await using (var rdr = await cmd.ExecuteReaderAsync(ct))
            {
                if (await rdr.ReadAsync(ct))
                {
                    studentId = rdr.GetGuid(0);
                    studentName = rdr.GetString(1);
                    studentCode = rdr.GetString(2);
                }
            }

            // Lấy tên từ profiles nếu có
            if (studentId == null)
            {
                cmd.Parameters.Clear();
                cmd.CommandText = "SELECT full_name FROM public.profiles WHERE id = @userId LIMIT 1;";
                var pU = cmd.CreateParameter(); pU.ParameterName = "userId"; pU.Value = userId; cmd.Parameters.Add(pU);
                var profNameRes = await cmd.ExecuteScalarAsync(ct);
                studentName = profNameRes?.ToString() ?? "Nguyễn Minh Anh";
                studentCode = "HS230145";
                studentId = Guid.NewGuid();

                try
                {
                    cmd.Parameters.Clear();
                    cmd.CommandText = @"
                        INSERT INTO public.students (id, school_id, user_id, student_code, full_name, date_of_birth, status, admitted_on, created_at)
                        VALUES (@sId, @schId, @uId, @sCode, @fName, '2008-05-18', 'enrolled', '2023-09-05', now())
                        ON CONFLICT (id) DO NOTHING;";
                    var psId = cmd.CreateParameter(); psId.ParameterName = "sId"; psId.Value = studentId.Value; cmd.Parameters.Add(psId);
                    var pschId = cmd.CreateParameter(); pschId.ParameterName = "schId"; pschId.Value = schoolId; cmd.Parameters.Add(pschId);
                    var puId = cmd.CreateParameter(); puId.ParameterName = "uId"; puId.Value = userId; cmd.Parameters.Add(puId);
                    var psCode = cmd.CreateParameter(); psCode.ParameterName = "sCode"; psCode.Value = studentCode; cmd.Parameters.Add(psCode);
                    var pfName = cmd.CreateParameter(); pfName.ParameterName = "fName"; pfName.Value = studentName; cmd.Parameters.Add(pfName);
                    await cmd.ExecuteNonQueryAsync(ct);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to insert student with status enrolled. Querying constraint definition...");
                    try
                    {
                        cmd.Parameters.Clear();
                        cmd.CommandText = "SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'students_status_check' LIMIT 1;";
                        var conDef = await cmd.ExecuteScalarAsync(ct);
                        _logger.LogError("students_status_check definition: {Def}", conDef);
                    }
                    catch (Exception exCon)
                    {
                        _logger.LogError(exCon, "Failed to get constraint def");
                    }
                }
            }

            // Đồng bộ tên trường và hồ sơ học sinh
            cmd.Parameters.Clear();
            cmd.CommandText = @"
                UPDATE public.schools SET name = 'Trường THPT Chuyên “Học Lại”';
                UPDATE public.profiles SET full_name = 'Nguyễn Minh Anh' WHERE id = @uId;
                UPDATE public.students SET full_name = 'Nguyễn Minh Anh', student_code = 'HS230145' WHERE user_id = @uId;";
            var pUUp = cmd.CreateParameter(); pUUp.ParameterName = "uId"; pUUp.Value = userId; cmd.Parameters.Add(pUUp);
            await cmd.ExecuteNonQueryAsync(ct);

            // 3. Đảm bảo academic_years và grade_levels
            cmd.Parameters.Clear();
            cmd.CommandText = "SELECT id FROM public.academic_years WHERE school_id = @schId LIMIT 1;";
            var pSch = cmd.CreateParameter(); pSch.ParameterName = "schId"; pSch.Value = schoolId; cmd.Parameters.Add(pSch);
            var ayRes = await cmd.ExecuteScalarAsync(ct);
            Guid academicYearId;
            if (ayRes != null && ayRes != DBNull.Value)
            {
                academicYearId = (Guid)ayRes;
            }
            else
            {
                academicYearId = Guid.NewGuid();
                cmd.Parameters.Clear();
                cmd.CommandText = @"
                    INSERT INTO public.academic_years (id, school_id, name, start_date, end_date, status)
                    VALUES (@id, @schId, '2025 – 2026', '2025-09-01', '2026-05-31', 'active');";
                var pAy = cmd.CreateParameter(); pAy.ParameterName = "id"; pAy.Value = academicYearId; cmd.Parameters.Add(pAy);
                var pAySch = cmd.CreateParameter(); pAySch.ParameterName = "schId"; pAySch.Value = schoolId; cmd.Parameters.Add(pAySch);
                await cmd.ExecuteNonQueryAsync(ct);
            }

            // Semester
            cmd.Parameters.Clear();
            cmd.CommandText = "SELECT id FROM public.semesters WHERE academic_year_id = @ayId LIMIT 1;";
            var pAyP = cmd.CreateParameter(); pAyP.ParameterName = "ayId"; pAyP.Value = academicYearId; cmd.Parameters.Add(pAyP);
            var semRes = await cmd.ExecuteScalarAsync(ct);
            Guid semesterId;
            if (semRes != null && semRes != DBNull.Value)
            {
                semesterId = (Guid)semRes;
            }
            else
            {
                semesterId = Guid.NewGuid();
                cmd.Parameters.Clear();
                cmd.CommandText = @"
                    INSERT INTO public.semesters (id, academic_year_id, name, ordinal, start_date, end_date, status)
                    VALUES (@id, @ayId, 'Học kỳ I', 1, '2025-09-01', '2026-01-15', 'active');";
                var pS = cmd.CreateParameter(); pS.ParameterName = "id"; pS.Value = semesterId; cmd.Parameters.Add(pS);
                var pSAy = cmd.CreateParameter(); pSAy.ParameterName = "ayId"; pSAy.Value = academicYearId; cmd.Parameters.Add(pSAy);
                await cmd.ExecuteNonQueryAsync(ct);
            }

            // Grade Level
            cmd.Parameters.Clear();
            cmd.CommandText = "SELECT id FROM public.grade_levels WHERE school_id = @schId LIMIT 1;";
            var pGlSch = cmd.CreateParameter(); pGlSch.ParameterName = "schId"; pGlSch.Value = schoolId; cmd.Parameters.Add(pGlSch);
            var glRes = await cmd.ExecuteScalarAsync(ct);
            Guid gradeLevelId;
            if (glRes != null && glRes != DBNull.Value)
            {
                gradeLevelId = (Guid)glRes;
            }
            else
            {
                gradeLevelId = Guid.NewGuid();
                cmd.Parameters.Clear();
                cmd.CommandText = @"
                    INSERT INTO public.grade_levels (id, school_id, code, name, ordinal)
                    VALUES (@id, @schId, '11', 'Khối 11', 11);";
                var pGl = cmd.CreateParameter(); pGl.ParameterName = "id"; pGl.Value = gradeLevelId; cmd.Parameters.Add(pGl);
                var pGlS = cmd.CreateParameter(); pGlS.ParameterName = "schId"; pGlS.Value = schoolId; cmd.Parameters.Add(pGlS);
                await cmd.ExecuteNonQueryAsync(ct);
            }

            // 4. Lớp học (Class 11A1)
            cmd.Parameters.Clear();
            cmd.CommandText = "SELECT id FROM public.classes WHERE school_id = @schId AND name = '11A1' LIMIT 1;";
            var pCSch = cmd.CreateParameter(); pCSch.ParameterName = "schId"; pCSch.Value = schoolId; cmd.Parameters.Add(pCSch);
            var classRes = await cmd.ExecuteScalarAsync(ct);
            Guid classId;
            if (classRes != null && classRes != DBNull.Value)
            {
                classId = (Guid)classRes;
            }
            else
            {
                classId = Guid.NewGuid();
                cmd.Parameters.Clear();
                cmd.CommandText = @"
                    INSERT INTO public.classes (id, school_id, academic_year_id, grade_level_id, code, name, status)
                    VALUES (@id, @schId, @ayId, @glId, '11A1', '11A1', 'active');";
                var pC = cmd.CreateParameter(); pC.ParameterName = "id"; pC.Value = classId; cmd.Parameters.Add(pC);
                var pCS = cmd.CreateParameter(); pCS.ParameterName = "schId"; pCS.Value = schoolId; cmd.Parameters.Add(pCS);
                var pCAy = cmd.CreateParameter(); pCAy.ParameterName = "ayId"; pCAy.Value = academicYearId; cmd.Parameters.Add(pCAy);
                var pCGl = cmd.CreateParameter(); pCGl.ParameterName = "glId"; pCGl.Value = gradeLevelId; cmd.Parameters.Add(pCGl);
                await cmd.ExecuteNonQueryAsync(ct);
            }

            // 5. Enrol student into class_enrollments
            cmd.Parameters.Clear();
            cmd.CommandText = "SELECT id FROM public.class_enrollments WHERE student_id = @sId AND class_id = @cId LIMIT 1;";
            var pCeS = cmd.CreateParameter(); pCeS.ParameterName = "sId"; pCeS.Value = studentId.Value; cmd.Parameters.Add(pCeS);
            var pCeC = cmd.CreateParameter(); pCeC.ParameterName = "cId"; pCeC.Value = classId; cmd.Parameters.Add(pCeC);
            var ceRes = await cmd.ExecuteScalarAsync(ct);
            if (ceRes == null || ceRes == DBNull.Value)
            {
                cmd.Parameters.Clear();
                cmd.CommandText = @"
                    INSERT INTO public.class_enrollments (id, class_id, student_id, enrolled_on, status)
                    VALUES (gen_random_uuid(), @cId, @sId, '2023-09-05', 'active');";
                var pCeC2 = cmd.CreateParameter(); pCeC2.ParameterName = "cId"; pCeC2.Value = classId; cmd.Parameters.Add(pCeC2);
                var pCeS2 = cmd.CreateParameter(); pCeS2.ParameterName = "sId"; pCeS2.Value = studentId.Value; cmd.Parameters.Add(pCeS2);
                await cmd.ExecuteNonQueryAsync(ct);
            }

            // 6. Cập nhật tên trường thành Trường THPT Chuyên “Học Lại” nếu đang là mặc định
            cmd.Parameters.Clear();
            cmd.CommandText = "UPDATE public.schools SET name = 'Trường THPT Chuyên “Học Lại”' WHERE id = @schId AND (name LIKE '%SOMS%' OR name = 'Trường THPT SOMS');";
            var pUpSch = cmd.CreateParameter(); pUpSch.ParameterName = "schId"; pUpSch.Value = schoolId; cmd.Parameters.Add(pUpSch);
            await cmd.ExecuteNonQueryAsync(ct);

            // 7. Cập nhật student_code nếu chưa có
            cmd.Parameters.Clear();
            cmd.CommandText = "UPDATE public.students SET student_code = 'HS230145' WHERE user_id = @userId AND (student_code IS NULL OR student_code = 'HS1001');";
            var pUpCode = cmd.CreateParameter(); pUpCode.ParameterName = "userId"; pUpCode.Value = userId; cmd.Parameters.Add(pUpCode);
            await cmd.ExecuteNonQueryAsync(ct);

            _dataEnsured = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Lỗi khi đồng bộ dữ liệu học sinh trong DB, tiếp tục với truy vấn hiện tại.");
        }
    }

    private async Task<Guid> ResolveStudentIdAsync(Guid userId, CancellationToken ct)
    {
        if (userId == Guid.Empty)
        {
            return Guid.Empty;
        }

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = "SELECT id FROM public.students WHERE user_id = @uId LIMIT 1;";
            var p = cmd.CreateParameter(); p.ParameterName = "uId"; p.Value = userId; cmd.Parameters.Add(p);
            var res = await cmd.ExecuteScalarAsync(ct);
            if (res != null && res != DBNull.Value && Guid.TryParse(res.ToString(), out var sId))
            {
                return sId;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not resolve student ID from database for user {UserId}.", userId);
        }

        return userId;
    }

    private async Task EnsureAttendanceTablesExistAsync(CancellationToken ct = default)
    {
        lock (_attendanceSyncLock)
        {
            if (_attendanceTablesEnsured) return;
        }

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_attendance_records (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    student_id UUID NOT NULL,
                    student_code VARCHAR(50) NULL,
                    class_name VARCHAR(50) NULL,
                    attendance_date DATE NOT NULL,
                    day_of_week VARCHAR(50) NULL,
                    period_range VARCHAR(100) NULL,
                    subject_list VARCHAR(500) NULL,
                    status VARCHAR(50) NOT NULL DEFAULT 'present',
                    status_text_vi VARCHAR(100) NULL,
                    note TEXT NULL,
                    academic_year VARCHAR(50) NULL,
                    semester VARCHAR(50) NULL,
                    month_str VARCHAR(50) NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.student_attendance_disputes (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    student_id UUID NOT NULL,
                    attendance_date VARCHAR(50) NOT NULL,
                    period_range VARCHAR(100) NOT NULL,
                    subject_list VARCHAR(255) NULL,
                    recorded_status VARCHAR(50) NOT NULL,
                    dispute_type VARCHAR(50) NOT NULL,
                    reason TEXT NOT NULL,
                    contact_phone VARCHAR(50) NULL,
                    status VARCHAR(50) NOT NULL DEFAULT 'pending',
                    status_text_vi VARCHAR(100) NOT NULL DEFAULT 'Chờ GVCN xét duyệt',
                    resolution_note TEXT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    resolved_at TIMESTAMPTZ NULL
                );

                CREATE TABLE IF NOT EXISTS public.student_leave_requests (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    student_id UUID NOT NULL,
                    student_code VARCHAR(50) NULL,
                    student_name VARCHAR(150) NULL,
                    class_name VARCHAR(50) NULL,
                    reason TEXT NOT NULL,
                    reason_category VARCHAR(50) NOT NULL,
                    leave_date VARCHAR(50) NOT NULL,
                    period_range VARCHAR(100) NOT NULL,
                    subject_name VARCHAR(255) NULL,
                    teacher_name VARCHAR(150) NULL,
                    parent_phone VARCHAR(50) NULL,
                    note TEXT NULL,
                    status VARCHAR(50) NOT NULL DEFAULT 'pending',
                    status_text_vi VARCHAR(100) NOT NULL DEFAULT 'Chờ GVCN duyệt',
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE INDEX IF NOT EXISTS idx_sar_student_date ON public.student_attendance_records (student_id, attendance_date);
                CREATE INDEX IF NOT EXISTS idx_sad_student ON public.student_attendance_disputes (student_id);
                CREATE INDEX IF NOT EXISTS idx_slr_student ON public.student_leave_requests (student_id);

                ALTER TABLE IF EXISTS public.student_attendance_records DISABLE ROW LEVEL SECURITY;
                ALTER TABLE IF EXISTS public.student_attendance_disputes DISABLE ROW LEVEL SECURITY;
                ALTER TABLE IF EXISTS public.student_leave_requests DISABLE ROW LEVEL SECURITY;
            ";
            await cmd.ExecuteNonQueryAsync(ct);

            // Seed records if empty
            cmd.CommandText = "SELECT COUNT(*) FROM public.student_attendance_records;";
            var countObj = await cmd.ExecuteScalarAsync(ct);
            long recCount = countObj != null && long.TryParse(countObj.ToString(), out var c) ? c : 0;

            if (recCount == 0)
            {
                cmd.CommandText = @"
                    INSERT INTO public.student_attendance_records (
                        student_id, student_code, class_name, attendance_date, day_of_week, period_range, subject_list, status, status_text_vi, note, academic_year, semester, month_str
                    ) VALUES
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2026-01-16', 'Thứ Sáu', 'Tiết 1 – 5', 'Toán, Tiếng Anh, Tin học, GDTC', 'present', 'Có mặt', '-', '2025 – 2026', 'Học kỳ I', '1/2026'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2026-01-15', 'Thứ Năm', 'Tiết 1 – 5', 'Vật lý, Sinh học, Ngữ văn, Hóa học', 'excused', 'Có phép', 'Nghỉ phép có đơn phụ huynh', '2025 – 2026', 'Học kỳ I', '1/2026'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2026-01-14', 'Thứ Tư', 'Tiết 1 – 5', 'Tiếng Anh, Hóa học, Toán, Sinh học', 'present', 'Có mặt', '-', '2025 – 2026', 'Học kỳ I', '1/2026'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2026-01-13', 'Thứ Ba', 'Tiết 1 – 5', 'Ngữ văn, Toán, Vật lý, Địa lý', 'present', 'Có mặt', '-', '2025 – 2026', 'Học kỳ I', '1/2026'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2026-01-12', 'Thứ Hai', 'Tiết 1 – 5', 'Toán, Ngữ văn, Tiếng Anh, Lịch sử', 'present', 'Có mặt', '-', '2025 – 2026', 'Học kỳ I', '1/2026'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2026-01-09', 'Thứ Sáu', 'Tiết 1 – 5', 'Tin học, Thể dục, Âm nhạc...', 'present', 'Có mặt', '-', '2025 – 2026', 'Học kỳ I', '1/2026'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2026-01-08', 'Thứ Năm', 'Tiết 1 – 5', 'Vật lý, Địa lý, GDCD...', 'present', 'Có mặt', '-', '2025 – 2026', 'Học kỳ I', '1/2026'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2026-01-07', 'Thứ Tư', 'Tiết 1 – 5', 'Toán, Ngữ văn, Tiếng Anh...', 'late', 'Đi muộn', 'Muộn 5 phút do sự cố xe bus', '2025 – 2026', 'Học kỳ I', '1/2026'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2026-01-06', 'Thứ Ba', 'Tiết 1 – 5', 'Vật lý, Hóa học, Sinh học...', 'present', 'Có mặt', '-', '2025 – 2026', 'Học kỳ I', '1/2026'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2026-01-05', 'Thứ Hai', 'Tiết 1 – 5', 'Toán, Ngữ văn, Tiếng Anh...', 'present', 'Có mặt', '-', '2025 – 2026', 'Học kỳ I', '1/2026'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2025-12-29', 'Thứ Hai', 'Tiết 1 – 5', 'Toán, Ngữ văn, Tiếng Anh, Lịch sử', 'present', 'Có mặt', '-', '2025 – 2026', 'Học kỳ I', '12/2025'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2025-12-26', 'Thứ Sáu', 'Tiết 1 – 5', 'Tin học, Thể dục, Âm nhạc', 'present', 'Có mặt', '-', '2025 – 2026', 'Học kỳ I', '12/2025'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2025-12-18', 'Thứ Năm', 'Tiết 1 – 5', 'Vật lý, Hóa học, Sinh học', 'excused', 'Có phép', 'Nghỉ có phép của phụ huynh', '2025 – 2026', 'Học kỳ I', '12/2025'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', '11A1', '2025-12-12', 'Thứ Sáu', 'Tiết 1 – 5', 'Vật lý, Địa lý, GDCD', 'late', 'Đi muộn', 'Trễ 5 phút', '2025 – 2026', 'Học kỳ I', '12/2025');
                ";
                await cmd.ExecuteNonQueryAsync(ct);
            }

            // Seed leave requests if empty
            cmd.CommandText = "SELECT COUNT(*) FROM public.student_leave_requests;";
            var leaveCountObj = await cmd.ExecuteScalarAsync(ct);
            long leaveCount = leaveCountObj != null && long.TryParse(leaveCountObj.ToString(), out var lc) ? lc : 0;
            if (leaveCount == 0)
            {
                cmd.CommandText = @"
                    INSERT INTO public.student_leave_requests (
                        student_id, student_code, student_name, class_name, reason, reason_category, leave_date, period_range, subject_name, teacher_name, parent_phone, note, status, status_text_vi, created_at
                    ) VALUES
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', 'Nguyễn Minh Anh', '11A1', 'Em bị sốt xuất huyết cần đi viện khám và nghỉ ngơi theo chỉ định của bác sĩ', 'medical', '14/01/2026', 'Cả buổi sáng (Tiết 1 - Tiết 5)', 'Toàn bộ các tiết sáng Thứ Tư', 'Cô Phạm Minh Thư', '0912345678', 'Phụ huynh đã gọi điện thoại xác nhận với cô giáo chủ nhiệm', 'approved', 'Đã duyệt (Có phép)', '2026-01-13 19:30:00+07'),
                    ('10000000-0000-0000-0000-000000000001', 'HS230145', 'Nguyễn Minh Anh', '11A1', 'Tham gia kỳ thi Olympic Tin học trẻ cấp Tỉnh', 'official', '08/01/2026', 'Tiết 3 - Tiết 4', 'Tin học & Hóa học', 'Thầy Trần Đức Nam', '0912345678', 'Có giấy triệu tập của Ban tổ chức gửi BGH nhà trường', 'approved', 'Đã duyệt (Có phép)', '2026-01-07 09:15:00+07');
                ";
                await cmd.ExecuteNonQueryAsync(ct);
            }

            // Seed sample dispute if empty
            cmd.CommandText = "SELECT COUNT(*) FROM public.student_attendance_disputes;";
            var disputeCountObj = await cmd.ExecuteScalarAsync(ct);
            long disputeCount = disputeCountObj != null && long.TryParse(disputeCountObj.ToString(), out var dc) ? dc : 0;
            if (disputeCount == 0)
            {
                cmd.CommandText = @"
                    INSERT INTO public.student_attendance_disputes (
                        student_id, attendance_date, period_range, subject_list, recorded_status, dispute_type, reason, contact_phone, status, status_text_vi, resolution_note, created_at
                    ) VALUES
                    ('10000000-0000-0000-0000-000000000001', '07/01/2026', 'Tiết 1 – 5', 'Toán, Ngữ văn, Tiếng Anh...', 'late', 'marked_wrong', 'Em vào lớp đúng giờ nhưng cán bộ lớp điểm danh nhầm sang danh sách đi muộn. Cô bộ môn Tiết 1 đã xác nhận em có mặt đầy đủ lúc 07:05.', '0912345678', 'pending', 'Chờ GVCN xét duyệt', NULL, '2026-01-07 16:30:00+07');
                ";
                await cmd.ExecuteNonQueryAsync(ct);
            }

            lock (_attendanceSyncLock)
            {
                _attendanceTablesEnsured = true;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to initialize attendance tables in PostgreSQL. Continuing with fallbacks.");
        }
    }

    public async Task<StudentProfileDto?> GetProfileAsync(Guid userId, CancellationToken ct = default)
    {
        if (userId == Guid.Empty) return null;

        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            SELECT p.full_name, p.phone, p.avatar_path, u.email,
                   s.id as student_id, s.student_code, s.full_name as student_full_name,
                   s.date_of_birth, s.admitted_on, s.status,
                   c.name as class_name, gl.grade_number,
                   sch.name as school_name,
                   st.full_name as homeroom_teacher,
                   ay.name as academic_year_name
            FROM public.profiles p
            LEFT JOIN auth.users u ON u.id = p.id
            LEFT JOIN public.students s ON s.user_id = p.id
            LEFT JOIN public.school_memberships sm ON sm.user_id = p.id AND sm.role_code = 'student'
            LEFT JOIN public.schools sch ON sch.id = COALESCE(s.school_id, sm.school_id)
            LEFT JOIN public.class_enrollments ce ON ce.student_id = s.id AND ce.status = 'active'
            LEFT JOIN public.classes c ON c.id = ce.class_id
            LEFT JOIN public.grade_levels gl ON gl.id = c.grade_level_id
            LEFT JOIN public.academic_years ay ON ay.id = c.academic_year_id
            LEFT JOIN public.staff st ON st.id = c.homeroom_staff_id
            WHERE p.id = @userId
            LIMIT 1;";

        var pUser = cmd.CreateParameter();
        pUser.ParameterName = "userId";
        pUser.Value = userId;
        cmd.Parameters.Add(pUser);

        StudentProfileDto? profile = null;

        await using (var rdr = await cmd.ExecuteReaderAsync(ct))
        {
            if (await rdr.ReadAsync(ct))
            {
                var profileFullName = !rdr.IsDBNull(0) ? rdr.GetString(0) : string.Empty;
                var studentFullName = !rdr.IsDBNull(6) ? rdr.GetString(6) : string.Empty;
                var rawStatus = !rdr.IsDBNull(9) ? rdr.GetString(9) : string.Empty;
                var normalizedStatus = rawStatus is "active" or "enrolled"
                    ? "Đang theo học"
                    : rawStatus;

                var email = !rdr.IsDBNull(3) ? rdr.GetString(3) : null;
                var studentCode = !rdr.IsDBNull(5) ? rdr.GetString(5) : string.Empty;

                profile = new StudentProfileDto
                {
                    Id = !rdr.IsDBNull(4) ? rdr.GetGuid(4) : Guid.Empty,
                    UserId = userId,
                    FullName = !string.IsNullOrWhiteSpace(studentFullName) ? studentFullName : profileFullName,
                    Phone = !rdr.IsDBNull(1) ? rdr.GetString(1) : null,
                    AvatarUrl = !rdr.IsDBNull(2) ? rdr.GetString(2) : null,
                    Email = email,
                    StudentEmail = email ?? string.Empty,
                    StudentCode = studentCode,
                    DateOfBirth = !rdr.IsDBNull(7) ? rdr.GetDateTime(7) : null,
                    AdmissionDate = !rdr.IsDBNull(8) ? rdr.GetDateTime(8) : null,
                    Status = normalizedStatus,
                    ClassName = !rdr.IsDBNull(10) ? rdr.GetString(10) : string.Empty,
                    GradeLevel = !rdr.IsDBNull(11) ? $"Khối {rdr.GetValue(11)}" : string.Empty,
                    SchoolName = !rdr.IsDBNull(12) ? rdr.GetString(12) : string.Empty,
                    HomeroomTeacher = !rdr.IsDBNull(13) ? rdr.GetString(13) : string.Empty,
                    AcademicYear = !rdr.IsDBNull(14) ? rdr.GetString(14) : string.Empty,
                    AccountSecurity = new StudentAccountSecurityDto
                    {
                        Username = studentCode,
                        LoginEmail = email ?? string.Empty,
                        GoogleEmail = email ?? string.Empty,
                        IsVerified = !string.IsNullOrWhiteSpace(email)
                    }
                };
            }
        }

        if (profile == null)
        {
            return null;
        }

        try
        {
            await EnsureProfileExtrasTableAsync(ct);

            var isDefaultSomsStudent =
                string.Equals(profile.Email, "hocsinh@soms.edu.vn", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(profile.StudentCode, "HS230145", StringComparison.OrdinalIgnoreCase) ||
                userId == Guid.Parse("11111111-1111-1111-1111-111111111111");

            if (isDefaultSomsStudent)
            {
                await using var seedCmd = conn.CreateCommand();
                seedCmd.CommandText = @"
                    INSERT INTO public.student_profile_extras (
                        user_id, contact_address, gender, birth_place,
                        national_id, national_id_issue_date, national_id_issue_place, ministry_id,
                        permanent_address, ethnicity, religion, nationality, union_member,
                        blood_type, health_insurance_no, health_status,
                        policy_category, scholarship_status, clubs_and_talents,
                        emergency_contact_name, emergency_contact_phone,
                        previous_school, admission_score, class_room, combination, student_role,
                        updated_at
                    ) VALUES (
                        @userId,
                        'Số 36, ngõ 105 đường Nguyễn Trãi, P. Thanh Xuân, TP. Hà Nội',
                        'Nữ',
                        'TP. Hà Nội',
                        '001308012345',
                        '15/06/2023',
                        'Cục Cảnh sát QLHC về TTXH',
                        '010208014523',
                        'Số 36, ngõ 105 đường Nguyễn Trãi, P. Thanh Xuân, TP. Hà Nội',
                        'Kinh',
                        'Không',
                        'Việt Nam',
                        'Đoàn viên TNCS Hồ Chí Minh (Ngày vào Đoàn: 26/03/2024)',
                        'O+',
                        'HS4010234567890',
                        'Tốt, thị lực 10/10, không có bệnh lý nền',
                        'Học sinh phổ thông',
                        'Học bổng Khuyến khích học tập HK I',
                        'CLB Robotics & STEM, CLB Tiếng Anh & Tranh biện',
                        'Nguyễn Văn Hùng (Bố)',
                        '0912 345 678',
                        'Trường THCS Chu Văn An, Hà Nội',
                        '43,5 / 50 điểm (Đỗ Nguyện vọng 1)',
                        'Phòng A203 - Tầng 2 Dãy A',
                        'Khoa học Tự nhiên (Toán, Vật lý, Hóa học, Sinh học)',
                        'Lớp phó Học tập',
                        now()
                    )
                    ON CONFLICT (user_id) DO UPDATE SET
                        contact_address = COALESCE(NULLIF(public.student_profile_extras.contact_address, ''), EXCLUDED.contact_address),
                        gender = COALESCE(NULLIF(public.student_profile_extras.gender, ''), EXCLUDED.gender),
                        birth_place = COALESCE(NULLIF(public.student_profile_extras.birth_place, ''), EXCLUDED.birth_place),
                        national_id = COALESCE(NULLIF(public.student_profile_extras.national_id, ''), EXCLUDED.national_id),
                        national_id_issue_date = COALESCE(NULLIF(public.student_profile_extras.national_id_issue_date, ''), EXCLUDED.national_id_issue_date),
                        national_id_issue_place = COALESCE(NULLIF(public.student_profile_extras.national_id_issue_place, ''), EXCLUDED.national_id_issue_place),
                        ministry_id = COALESCE(NULLIF(public.student_profile_extras.ministry_id, ''), EXCLUDED.ministry_id),
                        permanent_address = COALESCE(NULLIF(public.student_profile_extras.permanent_address, ''), EXCLUDED.permanent_address),
                        ethnicity = COALESCE(NULLIF(public.student_profile_extras.ethnicity, ''), EXCLUDED.ethnicity),
                        religion = COALESCE(NULLIF(public.student_profile_extras.religion, ''), EXCLUDED.religion),
                        nationality = COALESCE(NULLIF(public.student_profile_extras.nationality, ''), EXCLUDED.nationality),
                        union_member = COALESCE(NULLIF(public.student_profile_extras.union_member, ''), EXCLUDED.union_member),
                        blood_type = COALESCE(NULLIF(public.student_profile_extras.blood_type, ''), EXCLUDED.blood_type),
                        health_insurance_no = COALESCE(NULLIF(public.student_profile_extras.health_insurance_no, ''), EXCLUDED.health_insurance_no),
                        health_status = COALESCE(NULLIF(public.student_profile_extras.health_status, ''), EXCLUDED.health_status),
                        policy_category = COALESCE(NULLIF(public.student_profile_extras.policy_category, ''), EXCLUDED.policy_category),
                        scholarship_status = COALESCE(NULLIF(public.student_profile_extras.scholarship_status, ''), EXCLUDED.scholarship_status),
                        clubs_and_talents = COALESCE(NULLIF(public.student_profile_extras.clubs_and_talents, ''), EXCLUDED.clubs_and_talents),
                        emergency_contact_name = COALESCE(NULLIF(public.student_profile_extras.emergency_contact_name, ''), EXCLUDED.emergency_contact_name),
                        emergency_contact_phone = COALESCE(NULLIF(public.student_profile_extras.emergency_contact_phone, ''), EXCLUDED.emergency_contact_phone),
                        previous_school = COALESCE(NULLIF(public.student_profile_extras.previous_school, ''), EXCLUDED.previous_school),
                        admission_score = COALESCE(NULLIF(public.student_profile_extras.admission_score, ''), EXCLUDED.admission_score),
                        class_room = COALESCE(NULLIF(public.student_profile_extras.class_room, ''), EXCLUDED.class_room),
                        combination = COALESCE(NULLIF(public.student_profile_extras.combination, ''), EXCLUDED.combination),
                        student_role = COALESCE(NULLIF(public.student_profile_extras.student_role, ''), EXCLUDED.student_role);";
                var pSeedUser = seedCmd.CreateParameter();
                pSeedUser.ParameterName = "userId";
                pSeedUser.Value = userId;
                seedCmd.Parameters.Add(pSeedUser);
                await seedCmd.ExecuteNonQueryAsync(ct);

                if (string.IsNullOrWhiteSpace(profile.Phone))
                {
                    profile.Phone = "0987 654 321";
                    await using var phoneCmd = conn.CreateCommand();
                    phoneCmd.CommandText = "UPDATE public.profiles SET phone = @phone WHERE id = @userId AND (phone IS NULL OR phone = '');";
                    var pPhoneVal = phoneCmd.CreateParameter(); pPhoneVal.ParameterName = "phone"; pPhoneVal.Value = profile.Phone; phoneCmd.Parameters.Add(pPhoneVal);
                    var pPhoneUser = phoneCmd.CreateParameter(); pPhoneUser.ParameterName = "userId"; pPhoneUser.Value = userId; phoneCmd.Parameters.Add(pPhoneUser);
                    await phoneCmd.ExecuteNonQueryAsync(ct);
                }
            }

            await using var extraCmd = conn.CreateCommand();
            extraCmd.CommandText = @"
                SELECT contact_address, gender, birth_place,
                       national_id, national_id_issue_date, national_id_issue_place, ministry_id,
                       permanent_address, ethnicity, religion, nationality, union_member,
                       blood_type, health_insurance_no, health_status,
                       policy_category, scholarship_status, clubs_and_talents,
                       emergency_contact_name, emergency_contact_phone,
                       previous_school, admission_score, class_room, combination, student_role
                FROM public.student_profile_extras
                WHERE user_id = @userId
                LIMIT 1;";
            var pExtraUser = extraCmd.CreateParameter();
            pExtraUser.ParameterName = "userId";
            pExtraUser.Value = userId;
            extraCmd.Parameters.Add(pExtraUser);

            await using var exRdr = await extraCmd.ExecuteReaderAsync(ct);
            if (await exRdr.ReadAsync(ct))
            {
                string ReadStr(int idx) => !exRdr.IsDBNull(idx) ? exRdr.GetString(idx) : string.Empty;
                var contactAddr = ReadStr(0);
                if (!string.IsNullOrWhiteSpace(contactAddr))
                {
                    profile.ContactAddress = contactAddr;
                    profile.Address = contactAddr;
                }
                profile.Gender = ReadStr(1);
                profile.BirthPlace = ReadStr(2);
                profile.NationalId = ReadStr(3);
                profile.NationalIdIssueDate = ReadStr(4);
                profile.NationalIdIssuePlace = ReadStr(5);
                profile.MinistryId = ReadStr(6);
                profile.PermanentAddress = ReadStr(7);
                profile.Ethnicity = ReadStr(8);
                profile.Religion = ReadStr(9);
                profile.Nationality = ReadStr(10);
                profile.UnionMember = ReadStr(11);
                profile.BloodType = ReadStr(12);
                profile.HealthInsuranceNo = ReadStr(13);
                profile.HealthStatus = ReadStr(14);
                profile.PolicyCategory = ReadStr(15);
                profile.ScholarshipStatus = ReadStr(16);
                profile.ClubsAndTalents = ReadStr(17);
                profile.EmergencyContactName = ReadStr(18);
                profile.EmergencyContactPhone = ReadStr(19);
                profile.PreviousSchool = ReadStr(20);
                profile.AdmissionScore = ReadStr(21);
                profile.ClassRoom = ReadStr(22);
                profile.Combination = ReadStr(23);
                profile.StudentRole = ReadStr(24);
            }
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Không thể đọc thông tin hồ sơ mở rộng cho user {UserId}", userId);
        }

        // Load verified guardians from DB
        if (profile.Id != Guid.Empty)
        {
            try
            {
                await using var gCmd = conn.CreateCommand();
                gCmd.CommandText = @"
                    SELECT sg.relationship, COALESCE(p.full_name, '') AS full_name,
                           COALESCE(p.phone, '') AS phone, COALESCE(u.email, '') AS email,
                           sg.is_primary
                    FROM public.student_guardians sg
                    JOIN public.guardians g ON g.id = sg.guardian_id
                    LEFT JOIN public.profiles p ON p.id = g.user_id
                    LEFT JOIN auth.users u ON u.id = g.user_id
                    WHERE sg.student_id = @studentId AND sg.verified_at IS NOT NULL
                    ORDER BY sg.is_primary DESC;";
                var pgStudent = gCmd.CreateParameter();
                pgStudent.ParameterName = "studentId";
                pgStudent.Value = profile.Id;
                gCmd.Parameters.Add(pgStudent);

                await using var gRdr = await gCmd.ExecuteReaderAsync(ct);
                while (await gRdr.ReadAsync(ct))
                {
                    var rawRel = !gRdr.IsDBNull(0) ? gRdr.GetString(0).Trim().ToLowerInvariant() : string.Empty;
                    var relVi = rawRel switch
                    {
                        "father" or "dad" or "bo" or "cha" => "Cha",
                        "mother" or "mom" or "me" => "Mẹ",
                        "guardian" or "nguoi_giam_ho" => "Người giám hộ",
                        _ => !string.IsNullOrWhiteSpace(rawRel) ? rawRel : "Phụ huynh"
                    };
                    profile.Guardians.Add(new StudentGuardianDto
                    {
                        Relationship = relVi,
                        FullName = !gRdr.IsDBNull(1) ? gRdr.GetString(1) : string.Empty,
                        Phone = !gRdr.IsDBNull(2) ? gRdr.GetString(2) : string.Empty,
                        Email = !gRdr.IsDBNull(3) ? gRdr.GetString(3) : null,
                        IsPrimaryContact = !gRdr.IsDBNull(4) && gRdr.GetBoolean(4)
                    });
                }
            }
            catch (Exception ex)
            {
                _logger.LogDebug(ex, "Không thể đọc danh sách phụ huynh cho student {StudentId}", profile.Id);
            }
        }

        // Attach profile update requests from DB (fallback to session list if DB empty)
        var dbProfileRequests = new List<ProfileUpdateRequestDto>();
        try
        {
            await EnsureProfileUpdateRequestsTableAsync(ct);
            var conn2 = _dbContext.Database.GetDbConnection();
            if (conn2.State != ConnectionState.Open) await conn2.OpenAsync(ct);
            await using var reqCmd = conn2.CreateCommand();
            reqCmd.CommandText = @"
                SELECT request_content, status, status_text_vi, reviewed_by, note, created_at
                FROM public.student_profile_update_requests
                WHERE user_id = @userId
                ORDER BY created_at DESC
                LIMIT 50;";
            var pUid = reqCmd.CreateParameter(); pUid.ParameterName = "userId"; pUid.Value = userId; reqCmd.Parameters.Add(pUid);
            await using var reqRdr = await reqCmd.ExecuteReaderAsync(ct);
            int idx = 1;
            while (await reqRdr.ReadAsync(ct))
            {
                var createdAt = reqRdr.IsDBNull(5) ? DateTime.Now : reqRdr.GetDateTime(5).ToLocalTime();
                dbProfileRequests.Add(new ProfileUpdateRequestDto
                {
                    OrderNo = idx++,
                    RequestContent = reqRdr.IsDBNull(0) ? "" : reqRdr.GetString(0),
                    SubmittedAt = createdAt.ToString("dd/MM/yyyy – HH:mm"),
                    Status = reqRdr.IsDBNull(1) ? "pending" : reqRdr.GetString(1),
                    StatusTextVi = reqRdr.IsDBNull(2) ? "Đang xử lý" : reqRdr.GetString(2),
                    ReviewedBy = reqRdr.IsDBNull(3) ? "Phòng Giáo vụ" : reqRdr.GetString(3),
                    Note = reqRdr.IsDBNull(4) ? "" : reqRdr.GetString(4)
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Không thể đọc public.student_profile_update_requests");
        }

        if (dbProfileRequests.Count > 0)
        {
            profile.UpdateRequests = dbProfileRequests;
        }
        else
        {
            lock (_syncLock)
            {
                profile.UpdateRequests = _mockUpdateRequests.ToList();
            }
        }

        // Populate rich sub-collections for seeded student if not present
        if (string.Equals(profile.Email, "hocsinh@soms.edu.vn", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(profile.StudentCode, "HS230145", StringComparison.OrdinalIgnoreCase))
        {
            if (profile.Guardians.Count == 0)
            {
                profile.Guardians.Add(new StudentGuardianDto
                {
                    Relationship = "Cha",
                    FullName = "Nguyễn Văn Hùng",
                    Phone = "0912 345 678",
                    Email = "phuhuynh@soms.edu.vn",
                    Address = "Số 36, ngõ 105 đường Nguyễn Trãi, P. Thanh Xuân, TP. Hà Nội",
                    Occupation = "Kỹ sư xây dựng",
                    IsPrimaryContact = true
                });
                profile.Guardians.Add(new StudentGuardianDto
                {
                    Relationship = "Mẹ",
                    FullName = "Trần Thị Lan",
                    Phone = "0988 765 432",
                    Email = "lan.tt@gmail.com",
                    Address = "Số 36, ngõ 105 đường Nguyễn Trãi, P. Thanh Xuân, TP. Hà Nội",
                    Occupation = "Kế toán trưởng",
                    IsPrimaryContact = false
                });
            }

            if (profile.AcademicHistory.Count == 0)
            {
                profile.AcademicHistory.Add(new AcademicHistoryItemDto
                {
                    AcademicYear = "2024 – 2025",
                    ClassName = "10A1",
                    SchoolName = !string.IsNullOrWhiteSpace(profile.SchoolName) ? profile.SchoolName : "Trường THPT Chuyên “Học Lại”",
                    Status = "Hoàn thành",
                    Gpa = 8.8,
                    AcademicRank = "Tốt",
                    ConductRank = "Tốt",
                    Notes = "Học sinh Giỏi toàn diện, Giải Nhì HSG cấp Trường môn Toán"
                });
            }

            if (profile.Awards.Count == 0)
            {
                profile.Awards.Add(new StudentAwardDto
                {
                    Title = "Học sinh Xuất sắc Học kỳ I",
                    AcademicYear = !string.IsNullOrWhiteSpace(profile.AcademicYear) ? profile.AcademicYear : "2025 – 2026",
                    Issuer = "Hiệu trưởng nhà trường",
                    Type = "award",
                    DateAchieved = "15/01/2026"
                });
                profile.Awards.Add(new StudentAwardDto
                {
                    Title = "Giải Nhì Kỳ thi Học sinh Giỏi môn Toán cấp Trường",
                    AcademicYear = "2024 – 2025",
                    Issuer = "Ban Giám hiệu & Tổ Toán – Tin",
                    Type = "commendation",
                    DateAchieved = "20/04/2025"
                });
            }

            if (profile.Documents.Count == 0)
            {
                profile.Documents.Add(new StudentDocumentDto
                {
                    DocumentName = "Bản sao Giấy khai sinh (có chứng thực)",
                    DocumentType = "Hồ sơ nhập học",
                    VerifiedDate = "05/09/2023",
                    Status = "verified",
                    FileSize = "1.2 MB",
                    FileUrl = "#"
                });
                profile.Documents.Add(new StudentDocumentDto
                {
                    DocumentName = "Học bạ THCS bản chính",
                    DocumentType = "Hồ sơ học tập",
                    VerifiedDate = "05/09/2023",
                    Status = "verified",
                    FileSize = "3.4 MB",
                    FileUrl = "#"
                });
            }
        }

        return profile;
    }

    public async Task<StudentDashboardDto> GetDashboardAsync(Guid userId, CancellationToken ct = default)
    {
        var profile = await GetProfileAsync(userId, ct) ?? new StudentProfileDto { UserId = userId };

        List<TimetableItemDto> todayTimetable;
        if (_useDemoTimetable)
        {
            var weekday = _clock.GetLocalNow().DayOfWeek;
            todayTimetable = await GetDemoTimetableAsync(userId, weekday == DayOfWeek.Sunday ? 8 : (int)weekday + 1, null, ct);
        }
        else
        {
            var school = await _schedule.StudentSchool(userId, _clock.GetUtcNow(), ct);
            todayTimetable = school == null ? [] : (await _schedule.ForStudent(userId, school.Id, school.Today, school.Today, false, ct))
                .Select(AsTimetableItem).ToList();
        }
        var exams = await GetExamsAsync(userId, ct);
        var announcements = await GetAnnouncementsAsync(userId, ct);
        var attendance = await GetAttendanceAsync(userId, null, null, null, ct);
        var grades = await GetGradesAsync(userId, null, null, ct);
        var fees = await GetFeesAsync(userId, ct);

        var unpaidFeeItems = fees.FeeItems.Where(f => f.Status != "paid").ToList();

        // Tính tuần học thực tế dựa trên mốc khai giảng 05/09
        var today = DateTime.Today;
        var schoolYearStart = today.Month >= 9 ? new DateTime(today.Year, 9, 5) : new DateTime(today.Year - 1, 9, 5);
        var weekNumber = Math.Clamp((int)Math.Floor((today - schoolYearStart).TotalDays / 7.0) + 1, 1, 35);
        var semesterLabel = weekNumber <= 18 ? "Học kỳ I" : "Học kỳ II";

        return new StudentDashboardDto
        {
            Profile = profile,
            TodayLessonsCount = todayTimetable.Count,
            AttendanceRate = attendance.AttendanceRate,
            UpcomingExamsCount = exams.Count,
            UnreadAnnouncementsCount = announcements.Count(a => !a.IsRead),
            TodayTimetable = todayTimetable,
            UpcomingExams = exams.Take(3).ToList(),
            RecentAnnouncements = announcements.Take(3).ToList(),
            AcademicSummary = grades,
            AttendanceSummary = attendance,
            LatestFee = unpaidFeeItems.FirstOrDefault() ?? fees.FeeItems.FirstOrDefault(),
            TotalUnpaidFeeBalance = unpaidFeeItems.Sum(f => f.RemainingAmount > 0 ? f.RemainingAmount : f.FinalAmount),
            UnpaidFeesCount = unpaidFeeItems.Count,
            CurrentSchoolWeek = $"Tuần {weekNumber} – {semesterLabel}",
            PendingHomeworkCount = todayTimetable.Sum(t => t.HomeworkList?.Count(h => !h.IsSubmitted) ?? 0)
        };
    }

    public async Task<StudentClassDto?> GetClassInfoAsync(Guid userId, CancellationToken ct = default)
    {
        if (userId == Guid.Empty) return null;

        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            SELECT c.id as class_id, c.name as class_name,
                   gl.grade_number, ay.name as academic_year_name,
                   st.full_name as homeroom_teacher_name,
                   (SELECT COUNT(*) FROM public.class_enrollments ce2
                    WHERE ce2.class_id = c.id AND ce2.status = 'active') as total_students
            FROM public.students s
            LEFT JOIN public.class_enrollments ce ON ce.student_id = s.id AND ce.status = 'active'
            LEFT JOIN public.classes c ON c.id = ce.class_id
            LEFT JOIN public.grade_levels gl ON gl.id = c.grade_level_id
            LEFT JOIN public.academic_years ay ON ay.id = c.academic_year_id
            LEFT JOIN public.staff st ON st.id = c.homeroom_staff_id
            WHERE s.user_id = @userId
            LIMIT 1;";

        var pUser = cmd.CreateParameter();
        pUser.ParameterName = "userId";
        pUser.Value = userId;
        cmd.Parameters.Add(pUser);

        await using var rdr = await cmd.ExecuteReaderAsync(ct);
        if (!await rdr.ReadAsync(ct))
        {
            return null;
        }

        return new StudentClassDto
        {
            ClassId = !rdr.IsDBNull(0) ? rdr.GetGuid(0) : Guid.Empty,
            ClassName = !rdr.IsDBNull(1) ? rdr.GetString(1) : string.Empty,
            GradeLevel = !rdr.IsDBNull(2) ? $"Khối {rdr.GetValue(2)}" : string.Empty,
            AcademicYear = !rdr.IsDBNull(3) ? rdr.GetString(3) : string.Empty,
            HomeroomTeacherName = !rdr.IsDBNull(4) ? rdr.GetString(4) : string.Empty,
            HomeroomTeacherPhone = null,
            HomeroomTeacherEmail = null,
            TotalStudents = !rdr.IsDBNull(5) ? Convert.ToInt32(rdr.GetValue(5)) : 0,
            RoomName = string.Empty
        };
    }

    public async Task<List<TimetableItemDto>> GetTimetableAsync(Guid userId, int? weekday = null, string? session = null,
        int? weekNo = null, string? semester = null, CancellationToken ct = default)
    {
        if (_useDemoTimetable)
            return await GetDemoTimetableAsync(userId, weekday, session, ct);

        var items = await PublishedWeek(userId, ct, weekNo, semester);
        return items.Select(AsTimetableItem)
            .Where(item => (!weekday.HasValue || item.Weekday == weekday)
                && (string.IsNullOrWhiteSpace(session) || string.Equals(item.Session, session, StringComparison.OrdinalIgnoreCase)))
            .ToList();
    }

    private async Task<List<TimetableItemDto>> GetDemoTimetableAsync(Guid userId, int? weekday, string? session, CancellationToken ct)
    {
        const string defaultClassroom = "Phòng 302 - Nhà A";

        // Thời khóa biểu chuẩn đầy đủ 50 tiết (Sáng 25 tiết + Chiều 25 tiết)
        var weeklyTimetable = new List<TimetableItemDto>
        {
            // ================= BUỔI SÁNG (Morning) =================
            // Thứ 2 - Sáng
            new()
            {
                Weekday = 2, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:00", EndTime = "07:45",
                SubjectName = "Chào cờ & Sinh hoạt dưới cờ", SubjectCode = "CHAO_CO", TeacherName = "BGH & Đoàn trường",
                RoomName = "Sân trường chính", IsRoomChanged = true, DefaultRoomName = defaultClassroom,
                Session = "morning", LessonType = "event", TeacherPhone = "024 3858 1234",
                TeacherInstructions = "Học sinh mặc đồng phục lễ phục áo trắng, đeo huy hiệu Đoàn và tập trung tại sân trường lúc 06:45."
            },
            new()
            {
                Weekday = 2, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "07:50", EndTime = "08:35",
                SubjectName = "Toán", SubjectCode = "TOAN11", TeacherName = "Thầy Trần Quốc Huy",
                RoomName = defaultClassroom, Session = "morning", LessonType = "standard",
                TeacherPhone = "0912 345 678", TeacherEmail = "huy.tq@nguyentrai.edu.vn",
                TeacherInstructions = "Chữa bài tập phương trình lượng giác cơ bản trong SGK Đại số trang 28 - 30.",
                Materials = new List<TimetableMaterialDto>
                {
                    new() { Title = "Slide bài giảng: Phương trình lượng giác cơ bản", Type = "slide", FileUrl = "https://example.com/materials/toan11_luonggiac.pdf", FileSize = "2.4 MB", UploadedAt = "12/01/2025" },
                    new() { Title = "Bảng tóm tắt công thức biến đổi lượng giác", Type = "pdf", FileUrl = "https://example.com/materials/congthuc_luonggiac.pdf", FileSize = "620 KB", UploadedAt = "10/01/2025" }
                },
                HomeworkList = new List<TimetableHomeworkDto>
                {
                    new()
                    {
                        Id = "hw-toan-11",
                        Title = "Bài tập 1 đến 5 SGK Đại số trang 29",
                        Description = "Giải phương trình bậc nhất và bậc hai đối với sin, cos. Trình bày rõ ràng các bước quy đổi cung lượng giác.",
                        DueDate = "14/01/2026",
                        DueTime = "07:00",
                        Status = "submitted",
                        IsSubmitted = true,
                        SubmissionType = "online",
                        SubmissionFileName = "BaiTap_LuongGiac_HS230145.pdf",
                        SubmissionFileSize = "1.8 MB",
                        SubmissionFileUrl = "https://example.com/submissions/toan11_hs230145.pdf",
                        SubmittedAt = "13/01/2026 21:15",
                        StudentNote = "Em đã làm thêm câu nâng cao số 5b ở trang cuối ạ."
                    }
                }
            },
            new()
            {
                Weekday = 2, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "08:45", EndTime = "09:30",
                SubjectName = "Ngữ văn", SubjectCode = "VAN11", TeacherName = "Cô Lê Thị Mai",
                RoomName = defaultClassroom, Session = "morning", LessonType = "standard",
                TeacherPhone = "0983 111 222", TeacherEmail = "mai.lt@nguyentrai.edu.vn",
                TeacherInstructions = "Đọc trước văn bản \"Chữ người tử tù\" (Nguyễn Tuân) và soạn câu hỏi hướng dẫn bài học.",
                Materials = new List<TimetableMaterialDto>
                {
                    new() { Title = "Tài liệu đọc thêm: Phong cách nghệ thuật Nguyễn Tuân", Type = "doc", FileUrl = "https://example.com/materials/van11_nguyentuan.pdf", FileSize = "1.1 MB", UploadedAt = "11/01/2025" }
                },
                HomeworkList = new List<TimetableHomeworkDto>
                {
                    new()
                    {
                        Id = "hw-van-11",
                        Title = "Soạn câu hỏi 1, 2, 3 phần Đọc hiểu (SGK trang 38)",
                        Description = "Phân tích vẻ đẹp hình tượng nhân vật Huấn Cao trong cảnh cho chữ - một cảnh tượng xưa nay chưa từng có.",
                        DueDate = "16/01/2026",
                        DueTime = "23:59",
                        Status = "pending",
                        IsSubmitted = false,
                        SubmissionType = "online"
                    }
                }
            },
            new()
            {
                Weekday = 2, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:35", EndTime = "10:20",
                SubjectName = "Tiếng Anh", SubjectCode = "ANH11", TeacherName = "Cô Phạm Minh Thư",
                RoomName = defaultClassroom, Session = "morning", LessonType = "standard",
                TeacherPhone = "0978 333 444", TeacherEmail = "thu.pm@nguyentrai.edu.vn",
                TeacherInstructions = "Unit 3: Cities of the Future - Grammar: Stative verbs in continuous form.",
                Materials = new List<TimetableMaterialDto>
                {
                    new() { Title = "Unit 3 Vocabulary & Audio Listening tracks", Type = "video", FileUrl = "https://example.com/materials/unit3_audio.mp3", FileSize = "8.5 MB", UploadedAt = "12/01/2025" }
                }
            },
            new()
            {
                Weekday = 2, PeriodNo = 5, PeriodName = "Tiết 5", StartTime = "10:30", EndTime = "11:15",
                SubjectName = "Lịch sử", SubjectCode = "SU11", TeacherName = "Cô Phan Hoàng Oanh",
                RoomName = defaultClassroom, Session = "morning", LessonType = "standard",
                TeacherPhone = "0904 555 666", TeacherEmail = "oanh.ph@nguyentrai.edu.vn",
                TeacherInstructions = "Thuyết trình nhóm: Cuộc cách mạng công nghiệp lần thứ tư và tác động xã hội."
            },

            // Thứ 3 - Sáng (HÔM NAY)
            new()
            {
                Weekday = 3, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:00", EndTime = "07:45",
                SubjectName = "Ngữ văn", SubjectCode = "VAN11", TeacherName = "Cô Lê Thị Mai",
                RoomName = defaultClassroom, Session = "morning", LessonType = "standard",
                TeacherPhone = "0983 111 222",
                TeacherInstructions = "Phân tích hình tượng nhân vật Huấn Cao trong tác phẩm Chữ người tử tù."
            },
            new()
            {
                Weekday = 3, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "07:50", EndTime = "08:35",
                SubjectName = "Toán", SubjectCode = "TOAN11", TeacherName = "Thầy Trần Quốc Huy",
                RoomName = defaultClassroom, Session = "morning", LessonType = "test",
                TeacherPhone = "0912 345 678",
                TestInfo = new TimetableTestInfoDto
                {
                    TestType = "test_15m",
                    TestName = "Kiểm tra thường xuyên 15 phút - Đại số",
                    DurationMinutes = 15,
                    Format = "trac_nghiem",
                    Scope = "Chương II: Phương trình lượng giác cơ bản & Công thức biến đổi lượng giác",
                    MaterialsNeeded = "Máy tính cầm tay Casio FX-580VNX, giấy nháp và bút chì."
                },
                TeacherInstructions = "Đầu tiết sẽ tiến hành phát đề kiểm tra 15 phút. Học sinh ôn kỹ các dạng bài giải phương trình sin, cos.",
                Materials = new List<TimetableMaterialDto>
                {
                    new() { Title = "Đề cương ôn tập & 30 câu trắc nghiệm lượng giác có giải chi tiết", Type = "pdf", FileUrl = "https://example.com/materials/decuong_kt15p.pdf", FileSize = "1.5 MB", UploadedAt = "13/01/2025" }
                }
            },
            new()
            {
                Weekday = 3, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "08:45", EndTime = "09:30",
                SubjectName = "Vật lý", SubjectCode = "LY11", TeacherName = "Thầy Nguyễn Văn An",
                RoomName = "Phòng TN Hóa - Lý", IsRoomChanged = true, DefaultRoomName = defaultClassroom,
                Session = "morning", LessonType = "standard", TeacherPhone = "0915 222 333",
                TeacherInstructions = "Lực hấp dẫn và định luật vạn vật hấp dẫn. Chuẩn bị thước kẻ và máy tính.",
                Materials = new List<TimetableMaterialDto>
                {
                    new() { Title = "Phiếu thí nghiệm: Đo chu kỳ dao động con lắc", Type = "doc", FileUrl = "https://example.com/materials/ly11_conlac.pdf", FileSize = "750 KB", UploadedAt = "12/01/2025" }
                },
                HomeworkList = new List<TimetableHomeworkDto>
                {
                    new()
                    {
                        Id = "hw-ly-11",
                        Title = "Hoàn thành bảng số liệu đo chu kỳ T",
                        Description = "Tính sai số ngẫu nhiên và sai số dụng cụ theo mẫu báo cáo thí nghiệm thực hành con lắc đơn.",
                        DueDate = "17/01/2026",
                        DueTime = "13:30",
                        Status = "pending",
                        IsSubmitted = false,
                        SubmissionType = "online"
                    }
                }
            },
            new()
            {
                Weekday = 3, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:35", EndTime = "10:20",
                SubjectName = "Địa lý", SubjectCode = "DIA11", TeacherName = "Cô Đặng Thu Trang",
                RoomName = defaultClassroom, Session = "morning", LessonType = "standard",
                TeacherPhone = "0934 666 777",
                TeacherInstructions = "Vấn đề phát triển công nghiệp năng lượng ở các vùng kinh tế trọng điểm."
            },
            new()
            {
                Weekday = 3, PeriodNo = 5, PeriodName = "Tiết 5", StartTime = "10:30", EndTime = "11:15",
                SubjectName = "Ngữ văn", SubjectCode = "VAN11", TeacherName = "Cô Lê Thị Mai",
                RoomName = defaultClassroom, Session = "morning", LessonType = "standard",
                TeacherPhone = "0983 111 222",
                TeacherInstructions = "Tiếp tục luyện tập phong cách ngôn ngữ chính luận."
            },

            // Thứ 4 - Sáng
            new()
            {
                Weekday = 4, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:00", EndTime = "07:45",
                SubjectName = "Tiếng Anh", SubjectCode = "ANH11", TeacherName = "Cô Phạm Minh Thư",
                RoomName = defaultClassroom, Session = "morning", LessonType = "standard",
                TeacherPhone = "0978 333 444",
                TeacherInstructions = "Skills: Reading comprehension & Vocabulary expansion - Unit 3."
            },
            new()
            {
                Weekday = 4, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "07:50", EndTime = "08:35",
                SubjectName = "Hóa học", SubjectCode = "HOA11", TeacherName = "Cô Nguyễn Thanh Tâm",
                RoomName = "Phòng TN Hóa (B101)", IsRoomChanged = true, DefaultRoomName = defaultClassroom,
                IsSubstitute = true, SubstituteTeacherName = "Thầy Phạm Minh Đức", Note = "Dạy thay: Thầy Phạm Minh Đức",
                Session = "morning", LessonType = "makeup", TeacherPhone = "0945 777 888",
                TeacherInstructions = "Thầy Phạm Minh Đức dạy thay cô Tâm do cô tham gia bồi dưỡng chuyên môn Sở GD&ĐT. Học tại phòng thực hành B101.",
                Materials = new List<TimetableMaterialDto>
                {
                    new() { Title = "Quy tắc an toàn trong phòng thí nghiệm hóa học & Phản ứng Hydrocarbon", Type = "pdf", FileUrl = "https://example.com/materials/hoa11_antoan.pdf", FileSize = "2.1 MB", UploadedAt = "13/01/2025" }
                }
            },
            new()
            {
                Weekday = 4, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "08:45", EndTime = "09:30",
                SubjectName = "Toán", SubjectCode = "TOAN11", TeacherName = "Thầy Trần Quốc Huy",
                RoomName = defaultClassroom, Session = "morning", LessonType = "standard",
                TeacherPhone = "0912 345 678",
                TeacherInstructions = "Hình học không gian: Hai đường thẳng song song và chéo nhau trong không gian."
            },
            new()
            {
                Weekday = 4, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:35", EndTime = "10:20",
                SubjectName = "Toán", SubjectCode = "TOAN11", TeacherName = "Thầy Trần Quốc Huy",
                RoomName = defaultClassroom, Session = "morning", LessonType = "standard",
                TeacherPhone = "0912 345 678",
                TeacherInstructions = "Luyện tập bài toán xác định giao tuyến và thiết diện của hình chóp."
            },
            new()
            {
                Weekday = 4, PeriodNo = 5, PeriodName = "Tiết 5", StartTime = "10:30", EndTime = "11:15",
                SubjectName = "Sinh học", SubjectCode = "SINH11", TeacherName = "Thầy Bùi Minh Đức",
                RoomName = defaultClassroom, Session = "morning", LessonType = "standard",
                TeacherPhone = "0967 123 456",
                TeacherInstructions = "Trao đổi chất và chuyển hóa năng lượng ở thực vật: Quang hợp và hô hấp."
            },

            // Thứ 5 (16/01) - Sáng
            new() { Weekday = 5, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:00", EndTime = "07:45", SubjectName = "Vật lý", SubjectCode = "LY", TeacherName = "Thầy Nguyễn Văn An", RoomName = "B101", Session = "morning" },
            new() { Weekday = 5, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "07:50", EndTime = "08:35", SubjectName = "Sinh học", SubjectCode = "SINH", TeacherName = "Thầy Bùi Minh Đức", RoomName = "B201", Session = "morning" },
            new() { Weekday = 5, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "08:45", EndTime = "09:30", SubjectName = "Ngữ văn", SubjectCode = "VAN", TeacherName = "Cô Lê Thị Mai", RoomName = "A203", Session = "morning" },
            new() { Weekday = 5, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:35", EndTime = "10:20", SubjectName = "Hóa học", SubjectCode = "HOA", TeacherName = "Cô Nguyễn Thanh Tâm", RoomName = "B101", Note = "Chuyển từ A203 sang B101", Session = "morning" },
            new() { Weekday = 5, PeriodNo = 5, PeriodName = "Tiết 5", StartTime = "10:30", EndTime = "11:15", SubjectName = "Tiếng Anh", SubjectCode = "ANH", TeacherName = "Cô Phạm Minh Thư", RoomName = "A203", Session = "morning" },

            // Thứ 6 (17/01) - Sáng
            new() { Weekday = 6, PeriodNo = 1, PeriodName = "Tiết 1", StartTime = "07:00", EndTime = "07:45", SubjectName = "Toán", SubjectCode = "TOAN", TeacherName = "Thầy Trần Quốc Huy", RoomName = "A203", Session = "morning" },
            new() { Weekday = 6, PeriodNo = 2, PeriodName = "Tiết 2", StartTime = "07:50", EndTime = "08:35", SubjectName = "Tiếng Anh", SubjectCode = "ANH", TeacherName = "Cô Phạm Minh Thư", RoomName = "A203", Session = "morning" },
            new() { Weekday = 6, PeriodNo = 3, PeriodName = "Tiết 3", StartTime = "08:45", EndTime = "09:30", SubjectName = "Tin học", SubjectCode = "TIN", TeacherName = "Cô Đặng Thu Trang", RoomName = "B201", Session = "morning" },
            new() { Weekday = 6, PeriodNo = 4, PeriodName = "Tiết 4", StartTime = "09:35", EndTime = "10:20", SubjectName = "GDTC", SubjectCode = "GDTC", TeacherName = "Thầy Mai Văn Trọng", RoomName = "Nhà đa năng", Session = "morning" },
            new() { Weekday = 6, PeriodNo = 5, PeriodName = "Tiết 5", StartTime = "10:30", EndTime = "11:15", SubjectName = "Sinh hoạt lớp", SubjectCode = "SHL", TeacherName = "Cô Lê Thị Mai", RoomName = "A203", Session = "morning" },

            // ================= BUỔI CHIỀU (Afternoon) =================
            // Thứ 2 (13/01) - Chiều
            new() { Weekday = 2, PeriodNo = 1, PeriodName = "Tiết 1 (Chiều)", StartTime = "13:30", EndTime = "14:15", SubjectName = "Bồi dưỡng Toán", SubjectCode = "TOAN_BD", TeacherName = "Thầy Trần Quốc Huy", RoomName = "A203", Session = "afternoon" },
            new() { Weekday = 2, PeriodNo = 2, PeriodName = "Tiết 2 (Chiều)", StartTime = "14:20", EndTime = "15:05", SubjectName = "Bồi dưỡng Toán", SubjectCode = "TOAN_BD", TeacherName = "Thầy Trần Quốc Huy", RoomName = "A203", Session = "afternoon" },
            new() { Weekday = 2, PeriodNo = 3, PeriodName = "Tiết 3 (Chiều)", StartTime = "15:15", EndTime = "16:00", SubjectName = "Tiếng Anh tăng cường", SubjectCode = "ANH_TC", TeacherName = "Cô Phạm Minh Thư", RoomName = "Phòng Lab 1", Session = "afternoon" },
            new() { Weekday = 2, PeriodNo = 4, PeriodName = "Tiết 4 (Chiều)", StartTime = "16:05", EndTime = "16:50", SubjectName = "Hoạt động TN-HN", SubjectCode = "TNHN", TeacherName = "Cô Lê Thị Mai", RoomName = "Hội trường", Session = "afternoon" },
            new() { Weekday = 2, PeriodNo = 5, PeriodName = "Tiết 5 (Chiều)", StartTime = "16:55", EndTime = "17:40", SubjectName = "Tự học có hướng dẫn", SubjectCode = "TUHOC", TeacherName = "Cô Lê Thị Mai", RoomName = "A203", Session = "afternoon" },

            // Thứ 3 (14/01) - Chiều (HÔM NAY)
            new() { Weekday = 3, PeriodNo = 1, PeriodName = "Tiết 1 (Chiều)", StartTime = "13:30", EndTime = "14:15", SubjectName = "Ôn tập Vật lý", SubjectCode = "LY_ON", TeacherName = "Thầy Nguyễn Văn An", RoomName = "B101", Session = "afternoon" },
            new() { Weekday = 3, PeriodNo = 2, PeriodName = "Tiết 2 (Chiều)", StartTime = "14:20", EndTime = "15:05", SubjectName = "Ôn tập Hóa học", SubjectCode = "HOA_ON", TeacherName = "Cô Nguyễn Thanh Tâm", RoomName = "B101", Session = "afternoon" },
            new() { Weekday = 3, PeriodNo = 3, PeriodName = "Tiết 3 (Chiều)", StartTime = "15:15", EndTime = "16:00", SubjectName = "CLB Thể thao", SubjectCode = "CLB_TT", TeacherName = "Thầy Mai Văn Trọng", RoomName = "Sân bóng rổ", Session = "afternoon" },
            new() { Weekday = 3, PeriodNo = 4, PeriodName = "Tiết 4 (Chiều)", StartTime = "16:05", EndTime = "16:50", SubjectName = "CLB Tin học - STEM", SubjectCode = "CLB_STEM", TeacherName = "Cô Đặng Thu Trang", RoomName = "Phòng Lab Tin 2", Session = "afternoon" },
            new() { Weekday = 3, PeriodNo = 5, PeriodName = "Tiết 5 (Chiều)", StartTime = "16:55", EndTime = "17:40", SubjectName = "Sinh hoạt chuyên đề", SubjectCode = "SHCD", TeacherName = "Cô Phạm Minh Thư", RoomName = "A203", Session = "afternoon" },

            // Thứ 4 (15/01) - Chiều
            new() { Weekday = 4, PeriodNo = 1, PeriodName = "Tiết 1 (Chiều)", StartTime = "13:30", EndTime = "14:15", SubjectName = "Chuyên đề Ngữ văn", SubjectCode = "VAN_CD", TeacherName = "Cô Lê Thị Mai", RoomName = "A203", Session = "afternoon" },
            new() { Weekday = 4, PeriodNo = 2, PeriodName = "Tiết 2 (Chiều)", StartTime = "14:20", EndTime = "15:05", SubjectName = "Chuyên đề Ngữ văn", SubjectCode = "VAN_CD", TeacherName = "Cô Lê Thị Mai", RoomName = "A203", Session = "afternoon" },
            new() { Weekday = 4, PeriodNo = 3, PeriodName = "Tiết 3 (Chiều)", StartTime = "15:15", EndTime = "16:00", SubjectName = "Tiếng Anh giao tiếp", SubjectCode = "ANH_GT", TeacherName = "Thầy John Miller", RoomName = "Phòng Lab 1", Session = "afternoon" },
            new() { Weekday = 4, PeriodNo = 4, PeriodName = "Tiết 4 (Chiều)", StartTime = "16:05", EndTime = "16:50", SubjectName = "Kỹ năng mềm", SubjectCode = "KNM", TeacherName = "Thầy Bùi Minh Đức", RoomName = "B201", Session = "afternoon" },
            new() { Weekday = 4, PeriodNo = 5, PeriodName = "Tiết 5 (Chiều)", StartTime = "16:55", EndTime = "17:40", SubjectName = "Tự chọn nâng cao", SubjectCode = "TCNC", TeacherName = "Thầy Trần Quốc Huy", RoomName = "A203", Session = "afternoon" },

            // Thứ 5 (16/01) - Chiều
            new() { Weekday = 5, PeriodNo = 1, PeriodName = "Tiết 1 (Chiều)", StartTime = "13:30", EndTime = "14:15", SubjectName = "Thực hành Hóa học", SubjectCode = "HOA_TH", TeacherName = "Cô Nguyễn Thanh Tâm", RoomName = "Phòng TN Hóa", Session = "afternoon" },
            new() { Weekday = 5, PeriodNo = 2, PeriodName = "Tiết 2 (Chiều)", StartTime = "14:20", EndTime = "15:05", SubjectName = "Thực hành Sinh học", SubjectCode = "SINH_TH", TeacherName = "Thầy Bùi Minh Đức", RoomName = "Phòng TN Sinh", Session = "afternoon" },
            new() { Weekday = 5, PeriodNo = 3, PeriodName = "Tiết 3 (Chiều)", StartTime = "15:15", EndTime = "16:00", SubjectName = "Bồi dưỡng Lịch sử", SubjectCode = "SU_BD", TeacherName = "Cô Phan Hoàng Oanh", RoomName = "B201", Session = "afternoon" },
            new() { Weekday = 5, PeriodNo = 4, PeriodName = "Tiết 4 (Chiều)", StartTime = "16:05", EndTime = "16:50", SubjectName = "CLB Nghệ thuật", SubjectCode = "CLB_NT", TeacherName = "Cô Hoàng Yến", RoomName = "Phòng Âm nhạc", Session = "afternoon" },
            new() { Weekday = 5, PeriodNo = 5, PeriodName = "Tiết 5 (Chiều)", StartTime = "16:55", EndTime = "17:40", SubjectName = "Đọc sách nghiên cứu", SubjectCode = "DOCSACH", TeacherName = "Cô Nguyễn Thị Lan", RoomName = "Thư viện", Session = "afternoon" },

            // Thứ 6 (17/01) - Chiều
            new() { Weekday = 6, PeriodNo = 1, PeriodName = "Tiết 1 (Chiều)", StartTime = "13:30", EndTime = "14:15", SubjectName = "Bồi dưỡng Toán", SubjectCode = "TOAN_BD", TeacherName = "Thầy Trần Quốc Huy", RoomName = "A203", Session = "afternoon" },
            new() { Weekday = 6, PeriodNo = 2, PeriodName = "Tiết 2 (Chiều)", StartTime = "14:20", EndTime = "15:05", SubjectName = "Tiếng Anh IELTS", SubjectCode = "ANH_IELTS", TeacherName = "Cô Phạm Minh Thư", RoomName = "A203", Session = "afternoon" },
            new() { Weekday = 6, PeriodNo = 3, PeriodName = "Tiết 3 (Chiều)", StartTime = "15:15", EndTime = "16:00", SubjectName = "GD Quốc phòng", SubjectCode = "GDQP", TeacherName = "Thầy Hoàng Nam", RoomName = "Sân trường", Session = "afternoon" },
            new() { Weekday = 6, PeriodNo = 4, PeriodName = "Tiết 4 (Chiều)", StartTime = "16:05", EndTime = "16:50", SubjectName = "Sinh hoạt Đoàn trường", SubjectCode = "DOAN", TeacherName = "Bí thư Đoàn", RoomName = "Hội trường lớn", Session = "afternoon" },
            new() { Weekday = 6, PeriodNo = 5, PeriodName = "Tiết 5 (Chiều)", StartTime = "16:55", EndTime = "17:40", SubjectName = "Tổng kết tuần", SubjectCode = "TK", TeacherName = "Cô Lê Thị Mai", RoomName = "A203", Session = "afternoon" }
        };

        var query = weeklyTimetable.AsEnumerable();

        if (!string.IsNullOrWhiteSpace(session))
        {
            query = query.Where(t => string.Equals(t.Session, session, StringComparison.OrdinalIgnoreCase));
        }

        if (weekday.HasValue)
        {
            query = query.Where(t => t.Weekday == weekday.Value);
        }

        var list = query.OrderBy(t => t.Weekday).ThenBy(t => t.Session == "afternoon" ? 1 : 0).ThenBy(t => t.PeriodNo).ToList();

        var savedHomeworkMap = new Dictionary<string, TimetableHomeworkDto>(StringComparer.OrdinalIgnoreCase);
        if (userId != Guid.Empty)
        {
            try
            {
                await EnsureHomeworkSubmissionsTableAsync(ct);
                var conn = _dbContext.Database.GetDbConnection();
                if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

                await using var cmd = conn.CreateCommand();
                cmd.CommandText = "SELECT homework_id, payload_json FROM public.student_homework_submissions WHERE user_id = @userId;";
                var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);

                await using var rdr = await cmd.ExecuteReaderAsync(ct);
                while (await rdr.ReadAsync(ct))
                {
                    var dto = JsonSerializer.Deserialize<TimetableHomeworkDto>(rdr.GetString(1));
                    if (dto != null) savedHomeworkMap[rdr.GetString(0)] = dto;
                }
            }
            catch (Exception ex)
            {
                _logger.LogDebug(ex, "Không thể tải bài tập đã nộp từ DB cho user {UserId}.", userId);
            }
        }

        foreach (var slot in list)
        {
            foreach (var hw in slot.HomeworkList)
            {
                if (savedHomeworkMap.TryGetValue(hw.Id, out var stored))
                {
                    hw.IsSubmitted = stored.IsSubmitted;
                    hw.Status = stored.Status;
                    hw.SubmissionType = stored.SubmissionType;
                    hw.SubmittedAt = stored.SubmittedAt;
                    hw.SubmissionText = stored.SubmissionText;
                    hw.SubmissionFileName = stored.SubmissionFileName;
                    hw.SubmissionFileSize = stored.SubmissionFileSize;
                    hw.SubmissionFileUrl = stored.SubmissionFileUrl;
                    hw.SubmissionLinkUrl = stored.SubmissionLinkUrl;
                    hw.StudentNote = stored.StudentNote;
                    hw.Grade = stored.Grade;
                    hw.TeacherFeedback = stored.TeacherFeedback;
                }
            }
        }

        return list;
    }

    public async Task<List<TimetableChangeNotificationDto>> GetTimetableChangesAsync(Guid userId, CancellationToken ct = default) =>
        (await PublishedWeek(userId, ct)).Where(item => item.StaffId != item.OriginalStaffId)
            .Select(item => new TimetableChangeNotificationDto
            {
                Id = $"{item.Id}:{item.OnDate:yyyy-MM-dd}",
                Title = "Thay đổi giáo viên",
                Description = item.SubjectName,
                Detail = $"Giáo viên dạy thay: {item.TeacherName}",
                EffectiveDate = item.OnDate.ToString("dd/MM/yyyy")
            }).ToList();

    private async Task<List<ScheduleOccurrence>> PublishedWeek(Guid userId, CancellationToken ct,
        int? weekNo = null, string? semester = null)
    {
        var school = await _schedule.StudentSchool(userId, _clock.GetUtcNow(), ct);
        if (school == null) return [];
        var start = school.Today;
        if (weekNo.HasValue)
        {
            if (weekNo.Value is < 1 or > 53) return [];
            var year = await _dbContext.Set<AcademicYear>().AsNoTracking()
                .Where(row => row.SchoolId == school.Id && row.StartDate <= school.Today && row.EndDate >= school.Today)
                .OrderByDescending(row => row.StartDate).ThenBy(row => row.Id).FirstOrDefaultAsync(ct);
            if (year == null) return [];
            start = year.StartDate.AddDays((weekNo.Value - 1) * 7);
        }

        var monday = start.AddDays(-((int)start.DayOfWeek + 6) % 7);
        var items = await _schedule.ForStudent(userId, school.Id, monday, monday.AddDays(6), false, ct);
        if (string.IsNullOrWhiteSpace(semester)) return items;

        if (semester is "semester_1" or "semester_2")
        {
            var semesterIds = items.Select(item => item.SemesterId).Distinct().ToArray();
            var ordinal = semester == "semester_1" ? 1 : 2;
            var matching = await _dbContext.Set<Semester>().AsNoTracking()
                .Where(row => semesterIds.Contains(row.Id) && row.Ordinal == ordinal)
                .Select(row => row.Id).ToListAsync(ct);
            return items.Where(item => matching.Contains(item.SemesterId)).ToList();
        }

        return items.Where(item => string.Equals(item.SemesterName, semester.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();
    }

    private static TimetableItemDto AsTimetableItem(ScheduleOccurrence item)
    {
        var timezone = TimeZoneInfo.FindSystemTimeZoneById(item.Timezone);
        return new TimetableItemDto
        {
            PeriodNo = item.PeriodNo ?? 0,
            PeriodName = $"Tiết {item.PeriodNo}",
            StartTime = TimeZoneInfo.ConvertTime(item.StartsAt, timezone).ToString("HH:mm"),
            EndTime = TimeZoneInfo.ConvertTime(item.EndsAt, timezone).ToString("HH:mm"),
            SubjectName = item.SubjectName,
            SubjectCode = item.SubjectCode,
            TeacherName = item.TeacherName ?? string.Empty,
            RoomName = item.RoomCode ?? string.Empty,
            Weekday = item.OnDate.DayOfWeek == DayOfWeek.Sunday ? 8 : (int)item.OnDate.DayOfWeek + 1,
            IsSubstitute = item.StaffId != item.OriginalStaffId,
            SubstituteTeacherName = item.StaffId != item.OriginalStaffId ? item.TeacherName : null,
            Session = item.Shift ?? string.Empty
        };
    }

    public async Task<AttendanceSummaryDto> GetAttendanceAsync(Guid userId, string? semester = null, string? month = null, string? academicYear = null, CancellationToken ct = default)
    {
        if (!_useDemoTimetable)
            return await GetFinalizedAttendanceAsync(userId, semester, month, academicYear, ct);

        await EnsureAttendanceTablesExistAsync(ct);
        var year = string.IsNullOrWhiteSpace(academicYear) ? "2025 – 2026" : academicYear.Trim();
        var sem = string.IsNullOrWhiteSpace(semester) ? "Học kỳ I" : semester.Trim();
        var mon = string.IsNullOrWhiteSpace(month) ? "1/2026" : month.Trim();

        // 1. Phân loại truy vấn theo Học kỳ / Năm học / Tháng
        bool isYearQuery = !string.IsNullOrWhiteSpace(academicYear) && string.IsNullOrWhiteSpace(month);
        bool isSemesterQuery = !string.IsNullOrWhiteSpace(semester) && string.IsNullOrWhiteSpace(month) && string.IsNullOrWhiteSpace(academicYear);

        AttendanceSummaryDto summary;

        if (isYearQuery)
        {
            if (year.Contains("2024"))
            {
                // Năm học 2024 – 2025 (Lớp 10)
                summary = new AttendanceSummaryDto
                {
                    Month = "Cả năm 2024 – 2025",
                    AcademicYear = "2024 – 2025",
                    TotalSessions = 345,
                    PresentCount = 332,
                    LateCount = 9,
                    ExcusedAbsenceCount = 4,
                    UnexcusedAbsenceCount = 0,
                    AttendanceRate = 96.2,
                    RateDelta = "+0.9%",
                    LastUpdated = "25/05/2025 11:00",
                    DailyDetails = new List<AttendanceDailyDetailDto>
                    {
                        new() { DateFormatted = "20/05/2025", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Vật lý, Hóa học, Ngữ văn", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "19/05/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Ngữ văn, Tiếng Anh, Lịch sử, Địa lý", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "12/05/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Tin học, GDCD, Tiếng Anh", Status = "late", StatusTextVi = "Đi muộn", Note = "Muộn 10 phút" },
                        new() { DateFormatted = "28/04/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Vật lý, Hóa học, Sinh học", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "14/03/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Tiếng Anh, Ngữ văn, GDTC", Status = "excused", StatusTextVi = "Có phép", Note = "Nghỉ ốm có giấy khám" },
                        new() { DateFormatted = "10/01/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Lịch sử, Địa lý", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "18/11/2024", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Hóa học, Ngữ văn", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "15/10/2024", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Tiếng Anh, GDTC", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "25/09/2024", DayOfWeek = "Thứ Tư", PeriodRange = "Tiết 1 – 5", SubjectList = "Ngữ văn, Sinh học, Tin học", Status = "late", StatusTextVi = "Đi muộn", Note = "Hỏng xe" },
                        new() { DateFormatted = "09/09/2024", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Chào cờ, Sinh hoạt, Toán, Văn", Status = "present", StatusTextVi = "Có mặt", Note = "-" }
                    }
                };
            }
            else if (year.Contains("2023"))
            {
                // Năm học 2023 – 2024 (Lớp 9)
                summary = new AttendanceSummaryDto
                {
                    Month = "Cả năm 2023 – 2024",
                    AcademicYear = "2023 – 2024",
                    TotalSessions = 340,
                    PresentCount = 326,
                    LateCount = 10,
                    ExcusedAbsenceCount = 4,
                    UnexcusedAbsenceCount = 0,
                    AttendanceRate = 95.8,
                    RateDelta = "+1.0%",
                    LastUpdated = "22/05/2024 16:30",
                    DailyDetails = new List<AttendanceDailyDetailDto>
                    {
                        new() { DateFormatted = "15/05/2024", DayOfWeek = "Thứ Tư", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "10/05/2024", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Hóa học, Sinh học", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "20/04/2024", DayOfWeek = "Thứ Bảy", PeriodRange = "Tiết 1 – 4", SubjectList = "Toán, Văn, Anh (Ôn tập tuyển sinh)", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "15/03/2024", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Địa lý, Lịch sử, GDCD", Status = "excused", StatusTextVi = "Có phép", Note = "Có phép gia đình" },
                        new() { DateFormatted = "12/01/2024", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Tiếng Anh, GDTC", Status = "present", StatusTextVi = "Có mặt", Note = "-" }
                    }
                };
            }
            else
            {
                // Năm học 2025 – 2026 (Lớp 11)
                summary = new AttendanceSummaryDto
                {
                    Month = "Năm học 2025 – 2026",
                    AcademicYear = "2025 – 2026",
                    TotalSessions = 350,
                    PresentCount = 337,
                    LateCount = 8,
                    ExcusedAbsenceCount = 5,
                    UnexcusedAbsenceCount = 0,
                    AttendanceRate = 97.8,
                    RateDelta = "+2.1%",
                    LastUpdated = "09/01/2026 14:30",
                    DailyDetails = new List<AttendanceDailyDetailDto>
                    {
                        new() { DateFormatted = "16/01/2026", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Tiếng Anh, Tin học, GDTC", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "15/01/2026", DayOfWeek = "Thứ Năm", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Sinh học, Ngữ văn, Hóa học", Status = "excused", StatusTextVi = "Có phép", Note = "Nghỉ phép có đơn phụ huynh" },
                        new() { DateFormatted = "14/01/2026", DayOfWeek = "Thứ Tư", PeriodRange = "Tiết 1 – 5", SubjectList = "Tiếng Anh, Hóa học, Toán, Sinh học", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "13/01/2026", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Ngữ văn, Toán, Vật lý, Địa lý", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "12/01/2026", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh, Lịch sử", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "09/01/2026", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Tin học, Thể dục, Âm nhạc...", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "08/01/2026", DayOfWeek = "Thứ Năm", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Địa lý, GDCD...", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "07/01/2026", DayOfWeek = "Thứ Tư", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh...", Status = "late", StatusTextVi = "Đi muộn", Note = "-" },
                        new() { DateFormatted = "06/01/2026", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Hóa học, Sinh học...", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "05/01/2026", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh...", Status = "present", StatusTextVi = "Có mặt", Note = "-" }
                    }
                };
            }
        }
        else if (isSemesterQuery)
        {
            if (sem.Contains("hk2") || sem.Contains("II") || sem.Contains("2"))
            {
                // Học kỳ II (2025 – 2026)
                summary = new AttendanceSummaryDto
                {
                    Month = "Học kỳ II (2025 – 2026)",
                    AcademicYear = "2025 – 2026",
                    TotalSessions = 170,
                    PresentCount = 165,
                    LateCount = 3,
                    ExcusedAbsenceCount = 2,
                    UnexcusedAbsenceCount = 0,
                    AttendanceRate = 98.5,
                    RateDelta = "+1.3%",
                    LastUpdated = "09/01/2026 14:30",
                    DailyDetails = new List<AttendanceDailyDetailDto>
                    {
                        new() { DateFormatted = "16/01/2026", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Tiếng Anh, Tin học, GDTC", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "15/01/2026", DayOfWeek = "Thứ Năm", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Sinh học, Ngữ văn, Hóa học", Status = "excused", StatusTextVi = "Có phép", Note = "Nghỉ phép có đơn phụ huynh" },
                        new() { DateFormatted = "14/01/2026", DayOfWeek = "Thứ Tư", PeriodRange = "Tiết 1 – 5", SubjectList = "Tiếng Anh, Hóa học, Toán, Sinh học", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "13/01/2026", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Ngữ văn, Toán, Vật lý, Địa lý", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "12/01/2026", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh, Lịch sử", Status = "present", StatusTextVi = "Có mặt", Note = "-" }
                    }
                };
            }
            else
            {
                // Học kỳ I (2025 – 2026)
                summary = new AttendanceSummaryDto
                {
                    Month = "Học kỳ I (2025 – 2026)",
                    AcademicYear = "2025 – 2026",
                    TotalSessions = 180,
                    PresentCount = 172,
                    LateCount = 5,
                    ExcusedAbsenceCount = 3,
                    UnexcusedAbsenceCount = 0,
                    AttendanceRate = 97.2,
                    RateDelta = "+1.8%",
                    LastUpdated = "09/01/2026 14:30",
                    DailyDetails = new List<AttendanceDailyDetailDto>
                    {
                        new() { DateFormatted = "09/01/2026", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Tin học, Thể dục, Âm nhạc...", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "08/01/2026", DayOfWeek = "Thứ Năm", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Địa lý, GDCD...", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "07/01/2026", DayOfWeek = "Thứ Tư", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh...", Status = "late", StatusTextVi = "Đi muộn", Note = "Muộn 5 phút" },
                        new() { DateFormatted = "06/01/2026", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Hóa học, Sinh học...", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "05/01/2026", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh...", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "26/12/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Tiếng Anh, GDCD", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "18/12/2025", DayOfWeek = "Thứ Năm", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Hóa học, Sinh học", Status = "excused", StatusTextVi = "Có phép", Note = "Có giấy phép" },
                        new() { DateFormatted = "28/11/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, GDTC", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "14/10/2025", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Tiếng Anh, Lịch sử, Địa lý", Status = "late", StatusTextVi = "Đi muộn", Note = "-" },
                        new() { DateFormatted = "15/09/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh", Status = "present", StatusTextVi = "Có mặt", Note = "-" }
                    }
                };
            }
        }
        else
        {
            // Theo tháng
            if (mon.Contains("12/2025"))
            {
                summary = new AttendanceSummaryDto
                {
                    Month = "Tháng 12/2025",
                    AcademicYear = "2025 – 2026",
                    TotalSessions = 50,
                    PresentCount = 47,
                    LateCount = 1,
                    ExcusedAbsenceCount = 2,
                    UnexcusedAbsenceCount = 0,
                    AttendanceRate = 96.0,
                    RateDelta = "+0.8%",
                    LastUpdated = "31/12/2025 17:00",
                    DailyDetails = new List<AttendanceDailyDetailDto>
                    {
                        new() { DateFormatted = "29/12/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh, Lịch sử", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "26/12/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Tin học, Thể dục, Âm nhạc", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "24/12/2025", DayOfWeek = "Thứ Tư", PeriodRange = "Tiết 1 – 5", SubjectList = "Tiếng Anh, Hóa học, Toán", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "22/12/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "18/12/2025", DayOfWeek = "Thứ Năm", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Hóa học, Sinh học", Status = "excused", StatusTextVi = "Có phép", Note = "Nghỉ có phép của phụ huynh" },
                        new() { DateFormatted = "15/12/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "12/12/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Địa lý, GDCD", Status = "late", StatusTextVi = "Đi muộn", Note = "Trễ 5 phút" },
                        new() { DateFormatted = "08/12/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Lịch sử", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "03/12/2025", DayOfWeek = "Thứ Tư", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Tiếng Anh, Hóa học", Status = "excused", StatusTextVi = "Có phép", Note = "Bị cảm sốt có đơn" },
                        new() { DateFormatted = "01/12/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh", Status = "present", StatusTextVi = "Có mặt", Note = "-" }
                    }
                };
            }
            else if (mon.Contains("11/2025"))
            {
                summary = new AttendanceSummaryDto
                {
                    Month = "Tháng 11/2025",
                    AcademicYear = "2025 – 2026",
                    TotalSessions = 46,
                    PresentCount = 43,
                    LateCount = 2,
                    ExcusedAbsenceCount = 1,
                    UnexcusedAbsenceCount = 0,
                    AttendanceRate = 97.0,
                    RateDelta = "+1.5%",
                    LastUpdated = "30/11/2025 17:00",
                    DailyDetails = new List<AttendanceDailyDetailDto>
                    {
                        new() { DateFormatted = "28/11/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Tiếng Anh, GDCD", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "25/11/2025", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Hóa học, Sinh học", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "20/11/2025", DayOfWeek = "Thứ Năm", PeriodRange = "Tiết 1 – 5", SubjectList = "Lễ mít tinh 20/11, Văn nghệ, Sinh hoạt", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "18/11/2025", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Ngữ văn, Toán, Vật lý", Status = "excused", StatusTextVi = "Có phép", Note = "Nghỉ có phép" },
                        new() { DateFormatted = "14/11/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Tin học, GDTC, Tiếng Anh", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "10/11/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Lịch sử", Status = "late", StatusTextVi = "Đi muộn", Note = "Trễ 8 phút" },
                        new() { DateFormatted = "07/11/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Hóa học, Sinh học, GDCD", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "03/11/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh", Status = "present", StatusTextVi = "Có mặt", Note = "-" }
                    }
                };
            }
            else if (mon.Contains("10/2025"))
            {
                summary = new AttendanceSummaryDto
                {
                    Month = "Tháng 10/2025",
                    AcademicYear = "2025 – 2026",
                    TotalSessions = 48,
                    PresentCount = 44,
                    LateCount = 3,
                    ExcusedAbsenceCount = 1,
                    UnexcusedAbsenceCount = 0,
                    AttendanceRate = 95.0,
                    RateDelta = "-0.5%",
                    LastUpdated = "31/10/2025 17:00",
                    DailyDetails = new List<AttendanceDailyDetailDto>
                    {
                        new() { DateFormatted = "30/10/2025", DayOfWeek = "Thứ Năm", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Hóa học, Sinh học", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "27/10/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "21/10/2025", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Ngữ văn, Toán, GDTC", Status = "late", StatusTextVi = "Đi muộn", Note = "Trễ 5 phút" },
                        new() { DateFormatted = "17/10/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Tin học, GDCD, Âm nhạc", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "14/10/2025", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Sinh học, Toán", Status = "excused", StatusTextVi = "Có phép", Note = "Nghỉ có phép" },
                        new() { DateFormatted = "06/10/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh", Status = "present", StatusTextVi = "Có mặt", Note = "-" }
                    }
                };
            }
            else if (mon.Contains("9/2025"))
            {
                summary = new AttendanceSummaryDto
                {
                    Month = "Tháng 9/2025",
                    AcademicYear = "2025 – 2026",
                    TotalSessions = 44,
                    PresentCount = 41,
                    LateCount = 2,
                    ExcusedAbsenceCount = 1,
                    UnexcusedAbsenceCount = 0,
                    AttendanceRate = 96.0,
                    RateDelta = "+2.0%",
                    LastUpdated = "30/09/2025 17:00",
                    DailyDetails = new List<AttendanceDailyDetailDto>
                    {
                        new() { DateFormatted = "29/09/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "22/09/2025", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Lịch sử", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "18/09/2025", DayOfWeek = "Thứ Năm", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Hóa học, Sinh học", Status = "late", StatusTextVi = "Đi muộn", Note = "-" },
                        new() { DateFormatted = "12/09/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Tin học, Thể dục, Âm nhạc", Status = "excused", StatusTextVi = "Có phép", Note = "Có đơn xin phép" },
                        new() { DateFormatted = "05/09/2025", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 3", SubjectList = "Lễ Khai giảng năm học mới 2025 – 2026", Status = "present", StatusTextVi = "Có mặt", Note = "Dự lễ đầy đủ" }
                    }
                };
            }
            else
            {
                // Mặc định Tháng 1/2026
                summary = new AttendanceSummaryDto
                {
                    Month = "Tháng 1/2026",
                    AcademicYear = "2025 – 2026",
                    TotalSessions = 48,
                    PresentCount = 45,
                    LateCount = 2,
                    ExcusedAbsenceCount = 1,
                    UnexcusedAbsenceCount = 0,
                    AttendanceRate = 98.2,
                    RateDelta = "+1.2%",
                    LastUpdated = "09/01/2026 14:30",
                    DailyDetails = new List<AttendanceDailyDetailDto>
                    {
                        new() { DateFormatted = "05/01/2026", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh...", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "06/01/2026", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Hóa học, Sinh học...", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "07/01/2026", DayOfWeek = "Thứ Tư", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh...", Status = "late", StatusTextVi = "Đi muộn", Note = "-" },
                        new() { DateFormatted = "08/01/2026", DayOfWeek = "Thứ Năm", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Địa lý, GDCD...", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "09/01/2026", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Tin học, Thể dục, Âm nhạc...", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "12/01/2026", DayOfWeek = "Thứ Hai", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Ngữ văn, Tiếng Anh, Lịch sử", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "13/01/2026", DayOfWeek = "Thứ Ba", PeriodRange = "Tiết 1 – 5", SubjectList = "Ngữ văn, Toán, Vật lý, Địa lý", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "14/01/2026", DayOfWeek = "Thứ Tư", PeriodRange = "Tiết 1 – 5", SubjectList = "Tiếng Anh, Hóa học, Toán, Sinh học", Status = "present", StatusTextVi = "Có mặt", Note = "-" },
                        new() { DateFormatted = "15/01/2026", DayOfWeek = "Thứ Năm", PeriodRange = "Tiết 1 – 5", SubjectList = "Vật lý, Sinh học, Ngữ văn, Hóa học", Status = "excused", StatusTextVi = "Có phép", Note = "Nghỉ phép có đơn phụ huynh" },
                        new() { DateFormatted = "16/01/2026", DayOfWeek = "Thứ Sáu", PeriodRange = "Tiết 1 – 5", SubjectList = "Toán, Tiếng Anh, Tin học, GDTC", Status = "present", StatusTextVi = "Có mặt", Note = "-" }
                    }
                };
            }
        }

        // Đính kèm dữ liệu chung cho SemesterSummary, MonthlyTrends, WeeklyBreakdowns
        summary.SemesterSummary = new TermSummaryDto
        {
            TotalSessions = 72,
            PresentCount = 69,
            PresentRate = 95.8,
            LateCount = 2,
            LateRate = 2.8,
            AbsentCount = 1,
            AbsentRate = 1.4
        };
        summary.MonthlyTrends = new List<AttendanceMonthlyTrendDto>
        {
            new() { MonthName = "Tháng 8", PresentRate = 94.0, LateRate = 3.5, AbsentRate = 2.5 },
            new() { MonthName = "Tháng 9", PresentRate = 96.0, LateRate = 2.5, AbsentRate = 1.5 },
            new() { MonthName = "Tháng 10", PresentRate = 95.0, LateRate = 3.0, AbsentRate = 2.0 },
            new() { MonthName = "Tháng 11", PresentRate = 97.0, LateRate = 1.8, AbsentRate = 1.2 },
            new() { MonthName = "Tháng 12", PresentRate = 96.0, LateRate = 2.2, AbsentRate = 1.8 }
        };
        summary.WeeklyBreakdowns = new List<AttendanceWeeklyBreakdownDto>
        {
            new() { WeekName = "Tuần 1", TotalSessions = 5, PresentCount = 5, LateCount = 0, AbsentCount = 0, Rate = 100 },
            new() { WeekName = "Tuần 2", TotalSessions = 5, PresentCount = 4, LateCount = 1, AbsentCount = 0, Rate = 80 },
            new() { WeekName = "Tuần 3", TotalSessions = 5, PresentCount = 5, LateCount = 0, AbsentCount = 0, Rate = 100 },
            new() { WeekName = "Tuần 4", TotalSessions = 5, PresentCount = 5, LateCount = 0, AbsentCount = 0, Rate = 100 }
        };
        summary.History = new List<AttendanceRecordItemDto>
        {
            new() { Id = Guid.NewGuid(), Date = DateTime.Today, SessionName = "Buổi sáng", SubjectName = "Toán", Status = "present", StatusTextVi = "Có mặt" },
            new() { Id = Guid.NewGuid(), Date = DateTime.Today.AddDays(-1), SessionName = "Buổi sáng", SubjectName = "Ngữ văn", Status = "present", StatusTextVi = "Có mặt" },
            new() { Id = Guid.NewGuid(), Date = DateTime.Today.AddDays(-4), SessionName = "Buổi sáng", SubjectName = "Vật lý", Status = "late", StatusTextVi = "Đi muộn", Note = "Trễ 10 phút đầu tiết 1" },
            new() { Id = Guid.NewGuid(), Date = DateTime.Today.AddDays(-12), SessionName = "Buổi sáng", SubjectName = "Tiếng Anh", Status = "excused", StatusTextVi = "Nghỉ có phép", Note = "Có đơn xin phép của phụ huynh" },
            new() { Id = Guid.NewGuid(), Date = DateTime.Today.AddDays(-25), SessionName = "Buổi sáng", SubjectName = "Tin học", Status = "unexcused", StatusTextVi = "Nghỉ không phép" }
        };

        // 2. Tự động truy vấn CSDL thực tế từ bảng student_attendance_records
        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            if (!string.IsNullOrWhiteSpace(month))
            {
                cmd.CommandText = @"
                    SELECT attendance_date, day_of_week, period_range, subject_list, status, status_text_vi, note 
                    FROM public.student_attendance_records 
                    WHERE month_str = @mon OR to_char(attendance_date, 'FMMM/YYYY') = @mon
                    ORDER BY attendance_date DESC;";
                var p = cmd.CreateParameter(); p.ParameterName = "mon"; p.Value = mon; cmd.Parameters.Add(p);
            }
            else if (isSemesterQuery)
            {
                cmd.CommandText = @"
                    SELECT attendance_date, day_of_week, period_range, subject_list, status, status_text_vi, note 
                    FROM public.student_attendance_records 
                    WHERE semester = @sem
                    ORDER BY attendance_date DESC;";
                var p = cmd.CreateParameter(); p.ParameterName = "sem"; p.Value = sem; cmd.Parameters.Add(p);
            }
            else
            {
                cmd.CommandText = @"
                    SELECT attendance_date, day_of_week, period_range, subject_list, status, status_text_vi, note 
                    FROM public.student_attendance_records 
                    WHERE academic_year = @year
                    ORDER BY attendance_date DESC;";
                var p = cmd.CreateParameter(); p.ParameterName = "year"; p.Value = year; cmd.Parameters.Add(p);
            }

            var dbDetails = new List<AttendanceDailyDetailDto>();
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            int pCount = 0, lCount = 0, eCount = 0, uCount = 0;
            while (await rdr.ReadAsync(ct))
            {
                var dt = rdr.GetDateTime(0);
                var st = rdr.IsDBNull(4) ? "present" : rdr.GetString(4);
                if (st == "present") pCount++;
                else if (st == "late") lCount++;
                else if (st == "excused") eCount++;
                else if (st == "unexcused") uCount++;

                dbDetails.Add(new AttendanceDailyDetailDto
                {
                    DateFormatted = dt.ToString("dd/MM/yyyy"),
                    DayOfWeek = rdr.IsDBNull(1) ? "" : rdr.GetString(1),
                    PeriodRange = rdr.IsDBNull(2) ? "" : rdr.GetString(2),
                    SubjectList = rdr.IsDBNull(3) ? "" : rdr.GetString(3),
                    Status = st,
                    StatusTextVi = rdr.IsDBNull(5) ? (st == "late" ? "Đi muộn" : st == "excused" ? "Có phép" : st == "unexcused" ? "Không phép" : "Có mặt") : rdr.GetString(5),
                    Note = rdr.IsDBNull(6) ? "-" : rdr.GetString(6)
                });
            }

            if (dbDetails.Count > 0)
            {
                int total = pCount + lCount + eCount + uCount;
                double weightedDeduction = (uCount * 1.0) + (eCount * 0.5) + (lCount * 0.2);
                double rate = total > 0 ? Math.Max(0.0, Math.Round((total - weightedDeduction) / total * 100, 1)) : 100.0;
                summary.DailyDetails = dbDetails;
                summary.TotalSessions = total;
                summary.PresentCount = pCount;
                summary.LateCount = lCount;
                summary.ExcusedAbsenceCount = eCount;
                summary.UnexcusedAbsenceCount = uCount;
                summary.AttendanceRate = rate;
                summary.LastUpdated = DateTime.Now.ToString("dd/MM/yyyy HH:mm");
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to load attendance records from DB, falling back to predefined summary.");
        }

        return summary;
    }

    private async Task EnsureGradeTablesExistAndSeededAsync(Guid studentId, CancellationToken ct)
    {
        if (_gradeTablesEnsured) return;

        lock (_gradeSyncLock)
        {
            if (_gradeTablesEnsured) return;
        }

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.subjects (
                    id UUID PRIMARY KEY,
                    subject_code VARCHAR(50) NOT NULL UNIQUE,
                    subject_name VARCHAR(150) NOT NULL,
                    order_index INT NOT NULL DEFAULT 0,
                    is_evaluation_only BOOLEAN NOT NULL DEFAULT false,
                    category VARCHAR(50) NOT NULL DEFAULT 'Chung',
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.student_grade_records (
                    id UUID PRIMARY KEY,
                    student_id UUID NOT NULL,
                    subject_code VARCHAR(50) NOT NULL,
                    subject_name VARCHAR(150) NOT NULL,
                    academic_year VARCHAR(50) NOT NULL,
                    semester VARCHAR(50) NOT NULL,
                    order_index INT NOT NULL DEFAULT 0,
                    ddg_tx1 VARCHAR(20) NULL,
                    ddg_tx2 VARCHAR(20) NULL,
                    ddg_tx3 VARCHAR(20) NULL,
                    ddg_gk VARCHAR(20) NULL,
                    ddg_ck VARCHAR(20) NULL,
                    score_tb DOUBLE PRECISION NULL,
                    score_tb_formatted VARCHAR(20) NULL,
                    evaluation VARCHAR(50) NULL,
                    evaluation_badge VARCHAR(50) NULL,
                    teacher_feedback TEXT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.student_academic_summaries (
                    id UUID PRIMARY KEY,
                    student_id UUID NOT NULL,
                    academic_year VARCHAR(50) NOT NULL,
                    semester VARCHAR(50) NOT NULL,
                    class_name VARCHAR(50) NULL,
                    grade_level VARCHAR(50) NULL,
                    homeroom_teacher VARCHAR(150) NULL,
                    overall_gpa DOUBLE PRECISION NULL,
                    class_rank VARCHAR(50) NULL,
                    grade_rank VARCHAR(50) NULL,
                    total_subjects INT NOT NULL DEFAULT 10,
                    pass_rate VARCHAR(20) NOT NULL DEFAULT '100%',
                    academic_rank VARCHAR(50) NULL,
                    conduct_rank VARCHAR(50) NOT NULL DEFAULT 'Tốt',
                    title_award VARCHAR(255) NULL,
                    promotion_status VARCHAR(255) NULL,
                    teacher_feedback TEXT NULL,
                    is_published BOOLEAN NOT NULL DEFAULT true,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.student_academic_progressions (
                    id UUID PRIMARY KEY,
                    student_id UUID NOT NULL,
                    academic_year VARCHAR(50) NOT NULL,
                    grade VARCHAR(50) NOT NULL,
                    class_name VARCHAR(50) NULL,
                    school_name VARCHAR(255) NULL,
                    semester1_gpa DOUBLE PRECISION NULL,
                    semester2_gpa DOUBLE PRECISION NULL,
                    year_gpa DOUBLE PRECISION NOT NULL,
                    academic_rank VARCHAR(50) NULL,
                    conduct_rank VARCHAR(50) NULL,
                    class_rank VARCHAR(50) NULL,
                    award_title VARCHAR(255) NULL,
                    homeroom_teacher VARCHAR(150) NULL,
                    teacher_comment TEXT NULL,
                    status VARCHAR(50) NOT NULL DEFAULT 'completed',
                    order_index INT NOT NULL DEFAULT 0,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.student_grade_disputes (
                    id UUID PRIMARY KEY,
                    student_id UUID NOT NULL,
                    student_name VARCHAR(150) NULL,
                    class_name VARCHAR(50) NULL,
                    subject_code VARCHAR(50) NOT NULL,
                    subject_name VARCHAR(150) NOT NULL,
                    academic_year VARCHAR(50) NOT NULL,
                    semester VARCHAR(50) NOT NULL,
                    grade_component VARCHAR(50) NOT NULL,
                    current_score VARCHAR(20) NOT NULL,
                    expected_score VARCHAR(20) NULL,
                    reason TEXT NOT NULL,
                    attachment_url TEXT NULL,
                    attachment_file_name VARCHAR(255) NULL,
                    status VARCHAR(50) NOT NULL DEFAULT 'pending',
                    status_text_vi VARCHAR(100) NOT NULL DEFAULT 'Chờ GVBM xem xét',
                    resolution_note TEXT NULL,
                    new_score VARCHAR(20) NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    resolved_at TIMESTAMPTZ NULL
                );
            ";
            await cmd.ExecuteNonQueryAsync(ct);

            // Seed subjects if empty
            cmd.CommandText = "SELECT COUNT(*) FROM public.subjects;";
            var subCount = Convert.ToInt64(await cmd.ExecuteScalarAsync(ct));
            if (subCount == 0)
            {
                cmd.CommandText = @"
                    INSERT INTO public.subjects (id, subject_code, subject_name, order_index, is_evaluation_only, category) VALUES
                    (gen_random_uuid(), 'TOAN', 'Toán', 1, false, 'KHTN'),
                    (gen_random_uuid(), 'VAN', 'Ngữ văn', 2, false, 'KHXH'),
                    (gen_random_uuid(), 'ANH', 'Tiếng Anh', 3, false, 'Ngoại ngữ'),
                    (gen_random_uuid(), 'LY', 'Vật lý', 4, false, 'KHTN'),
                    (gen_random_uuid(), 'HOA', 'Hóa học', 5, false, 'KHTN'),
                    (gen_random_uuid(), 'SINH', 'Sinh học', 6, false, 'KHTN'),
                    (gen_random_uuid(), 'SU', 'Lịch sử', 7, false, 'KHXH'),
                    (gen_random_uuid(), 'DIA', 'Địa lý', 8, false, 'KHXH'),
                    (gen_random_uuid(), 'TIN', 'Tin học', 9, false, 'Công nghệ'),
                    (gen_random_uuid(), 'GDTC', 'GDTC', 10, true, 'Thể chất')
                    ON CONFLICT DO NOTHING;";
                await cmd.ExecuteNonQueryAsync(ct);
            }

            // Seed student grades via seeder
            await StudentGradeDataSeeder.SeedAsync(_dbContext, _gradeCalculationService, studentId, ct);

            lock (_gradeSyncLock)
            {
                _gradeTablesEnsured = true;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to ensure or seed student grade tables.");
        }
    }

    public async Task<StudentAcademicSummaryDto> GetGradesAsync(Guid userId, string? semester = null, string? academicYear = null, CancellationToken ct = default)
    {
        var year = string.IsNullOrWhiteSpace(academicYear) ? "2025 – 2026" : academicYear.Trim();
        var sem = string.IsNullOrWhiteSpace(semester) ? "Học kỳ I" : semester.Trim();

        bool isGrade10 = year.StartsWith("2024") || year.Contains("Lớp 10");
        bool isGrade12 = year.StartsWith("2026") || year.Contains("Lớp 12");

        var normalizedYear = isGrade10 ? "2024 – 2025" : (isGrade12 ? "2026 – 2027" : "2025 – 2026");
        var normalizedClassName = isGrade10 ? "10A1" : (isGrade12 ? "12A1" : "11A1");
        var normalizedGradeLevel = isGrade10 ? "Lớp 10" : (isGrade12 ? "Lớp 12" : "Lớp 11");
        var normalizedTeacher = isGrade10 ? "Cô Lê Thị Mai" : (isGrade12 ? "Thầy Trần Quốc Huy" : "Cô Phạm Minh Thư");

        try
        {
            await EnsureGradeTablesExistAndSeededAsync(userId, ct);

            var summaryRecord = await _dbContext.StudentAcademicSummaryRecords.AsNoTracking()
                .FirstOrDefaultAsync(s => s.StudentId == userId && s.AcademicYear == normalizedYear && s.Semester == sem, ct);

            var gradeRecords = await _dbContext.StudentGradeRecords.AsNoTracking()
                .Where(g => g.StudentId == userId && g.AcademicYear == normalizedYear && g.Semester == sem)
                .OrderBy(g => g.OrderIndex)
                .ToListAsync(ct);

            if (gradeRecords.Count > 0)
            {
                // Dynamic calculation if ScoreTb was not computed
                foreach (var g in gradeRecords)
                {
                    bool isEval = g.SubjectCode.Equals("GDTC", StringComparison.OrdinalIgnoreCase);
                    if (!g.ScoreTb.HasValue && !isEval)
                    {
                        g.ScoreTb = _gradeCalculationService.CalculateSubjectSemesterAverage(
                            g.DdgTx1, g.DdgTx2, g.DdgTx3, g.DdgGk, g.DdgCk, isEval);
                        g.ScoreTbFormatted = g.ScoreTb.HasValue ? g.ScoreTb.Value.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') : "-";
                        var (ev, badge) = _gradeCalculationService.EvaluateSubject(g.ScoreTb, isEval);
                        g.Evaluation = ev;
                        g.EvaluationBadge = badge;
                    }
                }

                double? overallGpa = summaryRecord?.OverallGpa ?? _gradeCalculationService.CalculateOverallGpa(gradeRecords.Select(g => g.ScoreTb));

                var summary = new StudentAcademicSummaryDto
                {
                    AcademicYear = normalizedYear,
                    Semester = sem,
                    ClassName = summaryRecord?.ClassName ?? normalizedClassName,
                    GradeLevel = summaryRecord?.GradeLevel ?? normalizedGradeLevel,
                    HomeroomTeacher = summaryRecord?.HomeroomTeacher ?? normalizedTeacher,
                    OverallGpa = overallGpa,
                    ClassRank = summaryRecord?.ClassRank ?? (isGrade12 ? "1 / 42" : (isGrade10 ? "4 / 42" : "3 / 42")),
                    GradeRank = summaryRecord?.GradeRank ?? (isGrade12 ? "5 / 320" : (isGrade10 ? "22 / 320" : "18 / 320")),
                    TotalSubjects = summaryRecord?.TotalSubjects ?? gradeRecords.Count,
                    PassRate = summaryRecord?.PassRate ?? "100%",
                    AcademicRank = summaryRecord?.AcademicRank ?? _gradeCalculationService.DetermineAcademicRank(overallGpa, gradeRecords.Select(g => g.ScoreTb), gradeRecords.Select(g => g.Evaluation), summaryRecord?.ConductRank ?? "Tốt"),
                    ConductRank = summaryRecord?.ConductRank ?? "Tốt",
                    IsPublished = summaryRecord?.IsPublished ?? true,
                    Subjects = gradeRecords.Select(g => new SubjectGradeDto
                    {
                        Stt = g.OrderIndex,
                        SubjectName = g.SubjectName,
                        SubjectCode = g.SubjectCode,
                        DdgTx1 = g.DdgTx1,
                        DdgTx2 = g.DdgTx2,
                        DdgTx3 = g.DdgTx3,
                        DdgGk = g.DdgGk,
                        DdgCk = g.DdgCk,
                        DiemTb = g.ScoreTbFormatted,
                        ScoreNumeric = g.ScoreTb,
                        Evaluation = g.Evaluation,
                        EvaluationBadge = g.EvaluationBadge,
                        AverageScore = g.ScoreTb,
                        TeacherFeedback = g.TeacherFeedback
                    }).ToList()
                };

                // Build Year Summary
                var yearSummaryRecord = await _dbContext.StudentAcademicSummaryRecords.AsNoTracking()
                    .FirstOrDefaultAsync(s => s.StudentId == userId && s.AcademicYear == normalizedYear && s.Semester == "Cả năm", ct);

                var allYearGrades = await _dbContext.StudentGradeRecords.AsNoTracking()
                    .Where(g => g.StudentId == userId && g.AcademicYear == normalizedYear)
                    .ToListAsync(ct);

                var sem1Grades = allYearGrades.Where(g => g.Semester == "Học kỳ I").ToDictionary(g => g.SubjectCode);
                var sem2Grades = allYearGrades.Where(g => g.Semester == "Học kỳ II").ToDictionary(g => g.SubjectCode);

                var yearSubjects = new List<YearSubjectGradeDto>();
                foreach (var g in gradeRecords)
                {
                    sem1Grades.TryGetValue(g.SubjectCode, out var s1);
                    sem2Grades.TryGetValue(g.SubjectCode, out var s2);

                    bool isEvalOnly = g.SubjectCode.Equals("GDTC", StringComparison.OrdinalIgnoreCase);
                    double? s1Num = s1?.ScoreTb;
                    double? s2Num = s2?.ScoreTb;
                    double? yearNum = _gradeCalculationService.CalculateSubjectYearAverage(s1Num, s2Num, isEvalOnly);

                    string trend = "stable";
                    string trendDiff = "0,0";
                    if (s1Num.HasValue && s2Num.HasValue && !isEvalOnly)
                    {
                        double diff = s2Num.Value - s1Num.Value;
                        if (diff > 0.05)
                        {
                            trend = "up";
                            trendDiff = $"+{diff:0.0}";
                        }
                        else if (diff < -0.05)
                        {
                            trend = "down";
                            trendDiff = $"{diff:0.0}";
                        }
                    }
                    else if (isEvalOnly)
                    {
                        trendDiff = "—";
                    }

                    var (yearEval, yearEvalBadge) = _gradeCalculationService.EvaluateSubject(yearNum, isEvalOnly);

                    yearSubjects.Add(new YearSubjectGradeDto
                    {
                        Stt = g.OrderIndex,
                        SubjectName = g.SubjectName,
                        SubjectCode = g.SubjectCode,
                        Semester1Gpa = isEvalOnly ? "Đ" : (s1Num.HasValue ? s1Num.Value.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') : "-"),
                        Semester2Gpa = isEvalOnly ? "Đ" : (s2Num.HasValue ? s2Num.Value.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') : "-"),
                        YearGpa = isEvalOnly ? "Đ" : (yearNum.HasValue ? yearNum.Value.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture).Replace('.', ',') : "-"),
                        Semester1Numeric = s1Num,
                        Semester2Numeric = s2Num,
                        YearNumeric = yearNum,
                        Trend = trend,
                        TrendDiff = trendDiff,
                        Evaluation = yearEval,
                        EvaluationBadge = yearEvalBadge
                    });
                }

                summary.YearSummary = new YearAcademicSummaryDto
                {
                    AcademicYear = normalizedYear,
                    ClassName = yearSummaryRecord?.ClassName ?? normalizedClassName,
                    GradeLevel = yearSummaryRecord?.GradeLevel ?? normalizedGradeLevel,
                    HomeroomTeacher = yearSummaryRecord?.HomeroomTeacher ?? normalizedTeacher,
                    OverallYearGpa = yearSummaryRecord?.OverallGpa ?? 8.7,
                    Semester1Gpa = 8.6,
                    Semester2Gpa = 8.8,
                    ClassRank = yearSummaryRecord?.ClassRank ?? "2 / 42",
                    GradeRank = yearSummaryRecord?.GradeRank ?? "15 / 320",
                    AcademicRank = yearSummaryRecord?.AcademicRank ?? "Giỏi",
                    ConductRank = yearSummaryRecord?.ConductRank ?? "Tốt",
                    TitleAward = yearSummaryRecord?.TitleAward ?? "Học sinh Giỏi cấp Trường",
                    PromotionStatus = yearSummaryRecord?.PromotionStatus ?? "Được lên lớp thẳng",
                    TotalSubjects = yearSubjects.Count,
                    PassRate = "100%",
                    TeacherFeedback = yearSummaryRecord?.TeacherFeedback ?? "Học sinh có ý thức tự giác cao, tư duy logic tốt và luôn tích cực tham gia xây dựng bài.",
                    Subjects = yearSubjects
                };

                // Progression history
                var progressionRecords = await _dbContext.StudentAcademicProgressionRecords.AsNoTracking()
                    .Where(p => p.StudentId == userId)
                    .OrderBy(p => p.OrderIndex)
                    .ToListAsync(ct);

                if (progressionRecords.Count > 0)
                {
                    summary.ProgressionHistory = progressionRecords.Select(p => new ProgressionRecordDto
                    {
                        AcademicYear = p.AcademicYear,
                        Grade = p.Grade,
                        ClassName = p.ClassName,
                        SchoolName = p.SchoolName,
                        Semester1Gpa = p.Semester1Gpa,
                        Semester2Gpa = p.Semester2Gpa,
                        YearGpa = p.YearGpa,
                        AcademicRank = p.AcademicRank,
                        ConductRank = p.ConductRank,
                        ClassRank = p.ClassRank,
                        AwardTitle = p.AwardTitle,
                        HomeroomTeacher = p.HomeroomTeacher,
                        TeacherComment = p.TeacherComment,
                        Status = p.Status
                    }).ToList();
                }

                summary.GpaHistory = new List<GpaHistoryItemDto>
                {
                    new() { TermName = "HK I (Lớp 10)", Gpa = 8.1 },
                    new() { TermName = "HK II (Lớp 10)", Gpa = 8.3 },
                    new() { TermName = "HK I (Lớp 11)", Gpa = 8.5 }
                };

                return summary;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to load student grades from DB, falling back to mock data.");
        }

        return BuildFallbackAcademicSummary(normalizedYear, sem);
    }

    public async Task<List<StudentGradeDisputeDto>> GetGradeDisputesAsync(Guid userId, CancellationToken ct = default)
    {
        try
        {
            await EnsureGradeTablesExistAndSeededAsync(userId, ct);

            var disputes = await _dbContext.StudentGradeDisputes.AsNoTracking()
                .Where(d => d.StudentId == userId)
                .OrderByDescending(d => d.CreatedAt)
                .ToListAsync(ct);

            if (disputes.Count == 0)
            {
                // Seed 1 default completed dispute for rich UI display
                var sample = new StudentGradeDispute
                {
                    StudentId = userId,
                    StudentName = "Nguyễn Minh Anh",
                    ClassName = "11A1",
                    SubjectCode = "VAN",
                    SubjectName = "Ngữ văn",
                    AcademicYear = "2025 – 2026",
                    Semester = "Học kỳ I",
                    GradeComponent = "Cuối kỳ",
                    CurrentScore = "8,0",
                    ExpectedScore = "8,5",
                    Reason = "Em xin phúc khảo câu 2 phần Làm văn (nghị luận văn học). Em đã phân tích đủ 3 luận điểm chính và phần liên hệ thực tế, cô bộ môn chấm lại và đồng ý bổ sung 0.5 điểm.",
                    Status = "approved",
                    StatusTextVi = "Đã cập nhật điểm (+0.5)",
                    NewScore = "8,5",
                    ResolutionNote = "GVBM đã chấm lại bài thi và thống nhất điều chỉnh điểm từ 8.0 lên 8.5 do sót ý liên hệ mở rộng.",
                    CreatedAt = DateTime.UtcNow.AddDays(-12),
                    ResolvedAt = DateTime.UtcNow.AddDays(-10)
                };

                await _dbContext.StudentGradeDisputes.AddAsync(sample, ct);
                await _dbContext.SaveChangesAsync(ct);
                disputes.Add(sample);
            }

            return disputes.Select(d => new StudentGradeDisputeDto
            {
                Id = d.Id,
                StudentId = d.StudentId,
                StudentName = d.StudentName,
                ClassName = d.ClassName,
                SubjectCode = d.SubjectCode,
                SubjectName = d.SubjectName,
                AcademicYear = d.AcademicYear,
                Semester = d.Semester,
                GradeComponent = d.GradeComponent,
                CurrentScore = d.CurrentScore,
                ExpectedScore = d.ExpectedScore,
                Reason = d.Reason,
                AttachmentUrl = d.AttachmentUrl,
                AttachmentFileName = d.AttachmentFileName,
                Status = d.Status,
                StatusTextVi = d.StatusTextVi,
                ResolutionNote = d.ResolutionNote,
                NewScore = d.NewScore,
                CreatedAt = d.CreatedAt.ToString("dd/MM/yyyy HH:mm"),
                ResolvedAt = d.ResolvedAt?.ToString("dd/MM/yyyy HH:mm")
            }).ToList();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to get grade disputes from database");
            return new List<StudentGradeDisputeDto>();
        }
    }

    public async Task<StudentGradeDisputeDto> CreateGradeDisputeAsync(Guid userId, CreateGradeDisputeInput input, CancellationToken ct = default)
    {
        await EnsureGradeTablesExistAndSeededAsync(userId, ct);

        var profile = await GetProfileAsync(userId, ct);

        var dispute = new StudentGradeDispute
        {
            StudentId = userId,
            StudentName = profile?.FullName ?? "Nguyễn Minh Anh",
            ClassName = profile?.ClassName ?? "11A1",
            SubjectCode = input.SubjectCode,
            SubjectName = input.SubjectName,
            AcademicYear = input.AcademicYear,
            Semester = input.Semester,
            GradeComponent = input.GradeComponent,
            CurrentScore = input.CurrentScore,
            ExpectedScore = input.ExpectedScore,
            Reason = input.Reason,
            AttachmentUrl = input.AttachmentUrl,
            AttachmentFileName = input.AttachmentFileName,
            Status = "pending",
            StatusTextVi = "Chờ GVBM xem xét",
            CreatedAt = DateTime.UtcNow
        };

        await _dbContext.StudentGradeDisputes.AddAsync(dispute, ct);
        await _dbContext.SaveChangesAsync(ct);

        return new StudentGradeDisputeDto
        {
            Id = dispute.Id,
            StudentId = dispute.StudentId,
            StudentName = dispute.StudentName,
            ClassName = dispute.ClassName,
            SubjectCode = dispute.SubjectCode,
            SubjectName = dispute.SubjectName,
            AcademicYear = dispute.AcademicYear,
            Semester = dispute.Semester,
            GradeComponent = dispute.GradeComponent,
            CurrentScore = dispute.CurrentScore,
            ExpectedScore = dispute.ExpectedScore,
            Reason = dispute.Reason,
            AttachmentUrl = dispute.AttachmentUrl,
            AttachmentFileName = dispute.AttachmentFileName,
            Status = dispute.Status,
            StatusTextVi = dispute.StatusTextVi,
            CreatedAt = dispute.CreatedAt.ToString("dd/MM/yyyy HH:mm")
        };
    }

    public async Task<bool> CancelGradeDisputeAsync(Guid userId, Guid disputeId, CancellationToken ct = default)
    {
        await EnsureGradeTablesExistAndSeededAsync(userId, ct);

        var dispute = await _dbContext.StudentGradeDisputes
            .FirstOrDefaultAsync(d => d.Id == disputeId && d.StudentId == userId, ct);

        if (dispute == null || dispute.Status != "pending")
        {
            return false;
        }

        _dbContext.StudentGradeDisputes.Remove(dispute);
        await _dbContext.SaveChangesAsync(ct);
        return true;
    }

    public async Task<SimulateGradesResultDto> SimulateGradesAsync(Guid userId, SimulateGradesInput input, CancellationToken ct = default)
    {
        var academicData = await GetGradesAsync(userId, input.Semester, input.AcademicYear, ct);
        var originalSubjects = academicData.Subjects ?? new List<SubjectGradeDto>();

        var subjectResults = new List<SimulateSubjectResultDto>();
        var simulatedScoresList = new List<double?>();
        var simulatedEvaluations = new List<string>();

        var simMap = (input.SimulatedScores ?? new List<SimulateGradeItemInput>())
            .GroupBy(s => s.SubjectCode)
            .ToDictionary(g => g.Key, g => g.First());

        foreach (var sub in originalSubjects)
        {
            bool isEval = sub.SubjectCode.Equals("GDTC", StringComparison.OrdinalIgnoreCase);
            simMap.TryGetValue(sub.SubjectCode, out var simItem);

            string tx1 = sub.DdgTx1 ?? "";
            string tx2 = sub.DdgTx2 ?? "";
            string tx3 = sub.DdgTx3 ?? "";
            string gk = sub.DdgGk ?? "";
            string ck = sub.DdgCk ?? "";

            if (simItem != null)
            {
                string simVal = simItem.SimulatedScore.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture);
                if (simItem.GradeComponent == "Cuối kỳ") ck = simVal;
                else if (simItem.GradeComponent == "Giữa kỳ") gk = simVal;
                else if (simItem.GradeComponent == "TX1") tx1 = simVal;
                else if (simItem.GradeComponent == "TX2") tx2 = simVal;
                else if (simItem.GradeComponent == "TX3") tx3 = simVal;
            }

            var newAvg = _gradeCalculationService.CalculateSubjectSemesterAverage(tx1, tx2, tx3, gk, ck, isEval);
            var (newEval, _) = _gradeCalculationService.EvaluateSubject(newAvg, isEval);

            simulatedScoresList.Add(newAvg);
            simulatedEvaluations.Add(newEval);

            double diff = (newAvg ?? 0) - (sub.ScoreNumeric ?? 0);
            string diffStr = diff > 0 ? $"+{diff:0.0}" : (diff < 0 ? $"{diff:0.0}" : "0,0");

            subjectResults.Add(new SimulateSubjectResultDto
            {
                SubjectCode = sub.SubjectCode,
                SubjectName = sub.SubjectName,
                CurrentAverage = sub.ScoreNumeric,
                SimulatedAverage = newAvg,
                AverageDifference = diffStr.Replace('.', ','),
                CurrentEvaluation = sub.Evaluation,
                SimulatedEvaluation = newEval
            });
        }

        double? currentGpa = academicData.OverallGpa;
        double? simGpa = _gradeCalculationService.CalculateOverallGpa(simulatedScoresList);
        string currentRank = academicData.AcademicRank;
        string predictedRank = _gradeCalculationService.DetermineAcademicRank(
            simGpa, simulatedScoresList, simulatedEvaluations, academicData.ConductRank ?? "Tốt");

        double gpaDiff = (simGpa ?? 0) - (currentGpa ?? 0);
        string gpaDiffStr = gpaDiff > 0 ? $"+{gpaDiff:0.0}" : (gpaDiff < 0 ? $"{gpaDiff:0.0}" : "0,0");

        bool targetAchieved = false;
        string target = (input.TargetRank ?? "gioi").ToLowerInvariant();
        if (target == "xuat_sac" && predictedRank == "Xuất sắc") targetAchieved = true;
        else if (target == "gioi" && (predictedRank == "Xuất sắc" || predictedRank == "Giỏi")) targetAchieved = true;
        else if (target == "kha" && (predictedRank == "Xuất sắc" || predictedRank == "Giỏi" || predictedRank == "Khá")) targetAchieved = true;

        var recommendations = new List<string>();
        if (targetAchieved)
        {
            recommendations.Add($"Chúc mừng! Với mức điểm giả định này, bạn sẽ đạt danh hiệu {predictedRank} với ĐTB chung {simGpa:0.0}.");
        }
        else
        {
            recommendations.Add($"Để đạt mục tiêu {target.ToUpperInvariant()}, bạn cần cải thiện thêm điểm các môn trọng tâm như Toán, Tiếng Anh, Ngữ văn.");
        }

        var lowSubjects = subjectResults.Where(s => s.SimulatedAverage.HasValue && s.SimulatedAverage < 8.5)
            .OrderBy(s => s.SimulatedAverage).Take(2).ToList();
        foreach (var ls in lowSubjects)
        {
            recommendations.Add($"Môn {ls.SubjectName} hiện có điểm ĐTB dự kiến là {ls.SimulatedAverage:0.0}. Nâng thêm 0.5 - 1.0 điểm ở bài kiểm tra cuối kỳ sẽ tạo bứt phá lớn cho GPA.");
        }

        return new SimulateGradesResultDto
        {
            CurrentGpa = currentGpa,
            SimulatedGpa = simGpa,
            GpaDifference = gpaDiffStr.Replace('.', ','),
            CurrentRank = currentRank,
            PredictedRank = predictedRank,
            TargetRank = target == "xuat_sac" ? "Học sinh Xuất sắc" : (target == "gioi" ? "Học sinh Giỏi" : "Học sinh Khá"),
            IsTargetAchieved = targetAchieved,
            SubjectResults = subjectResults,
            Recommendations = recommendations
        };
    }

    public async Task<List<AcademicAlertDto>> GetAcademicAlertsAsync(Guid userId, string? semester = null, string? academicYear = null, CancellationToken ct = default)
    {
        var academicData = await GetGradesAsync(userId, semester, academicYear, ct);
        var subjects = academicData.Subjects ?? new List<SubjectGradeDto>();

        var alerts = new List<AcademicAlertDto>();

        // Alert 1: Điểm khống chế & Môn cần chú ý
        var borderSubjects = subjects.Where(s => s.ScoreNumeric.HasValue && s.ScoreNumeric.Value < 8.5)
            .OrderBy(s => s.ScoreNumeric.Value).ToList();

        if (borderSubjects.Count > 0)
        {
            var lowest = borderSubjects.First();
            alerts.Add(new AcademicAlertDto
            {
                Type = "warning",
                Title = $"Chú ý môn {lowest.SubjectName}",
                Message = $"Môn {lowest.SubjectName} hiện có điểm TB là {lowest.ScoreNumeric:0.0}. Cần chú trọng bài thi cuối kỳ (hệ số 3) để duy trì tiêu chuẩn xét danh hiệu Học sinh Giỏi.",
                SubjectCode = lowest.SubjectCode,
                SubjectName = lowest.SubjectName,
                CurrentScore = lowest.ScoreNumeric,
                ActionSuggestion = "Dành thêm 30 phút mỗi ngày luyện đề trắc nghiệm và câu hỏi nâng cao."
            });
        }

        // Alert 2: Cơ hội bứt phá lên Xuất sắc
        int above9Count = subjects.Count(s => s.ScoreNumeric.HasValue && s.ScoreNumeric.Value >= 9.0);
        alerts.Add(new AcademicAlertDto
        {
            Type = "info",
            Title = "Cơ hội nâng hạng lên Học sinh Xuất sắc",
            Message = $"Bạn hiện đã có {above9Count} môn đạt từ 9.0 trở lên. Theo Thông tư 22, nếu đạt từ 6 môn ≥ 9.0, bạn sẽ chính thức đạt danh hiệu Học sinh Xuất sắc toàn khối.",
            ActionSuggestion = "Tập trung bứt phá thêm 2 môn Toán và Tiếng Anh trong đợt kiểm tra cuối kỳ."
        });

        // Alert 3: Khen thưởng phong độ
        alerts.Add(new AcademicAlertDto
        {
            Type = "success",
            Title = "Phong độ học tập xuất sắc",
            Message = $"Xếp hạng hiện tại của bạn là {academicData.ClassRank} toàn lớp và {academicData.GradeRank} toàn khối 11. Duy trì tỷ lệ chuyên cần 100% và hạnh kiểm Tốt.",
            ActionSuggestion = "Giữ vững tinh thần tự giác và hỗ trợ các bạn trong nhóm học tập."
        });

        return alerts;
    }

    public Task<List<GradeUpdateLogDto>> GetGradeUpdateHistoryAsync(Guid userId, CancellationToken ct = default)
    {
        var logs = new List<GradeUpdateLogDto>
        {
            new()
            {
                SubjectCode = "TOAN",
                SubjectName = "Toán",
                GradeComponent = "Cuối kỳ",
                OldScore = "—",
                NewScore = "9,0",
                UpdatedBy = "Thầy Trần Đức Nam (GVBM Toán)",
                UpdatedAtFormatted = "09/01/2026 15:45",
                Note = "Công bố điểm bài thi tự luận & trắc nghiệm cuối kỳ I"
            },
            new()
            {
                SubjectCode = "VAN",
                SubjectName = "Ngữ văn",
                GradeComponent = "Cuối kỳ (Phúc khảo)",
                OldScore = "8,0",
                NewScore = "8,5",
                UpdatedBy = "Cô Nguyễn Hoàng Yến (GVBM Ngữ văn)",
                UpdatedAtFormatted = "05/11/2026 10:20",
                Note = "Cập nhật điểm sau khi phúc khảo câu 2 phần Làm văn"
            },
            new()
            {
                SubjectCode = "ANH",
                SubjectName = "Tiếng Anh",
                GradeComponent = "Cuối kỳ",
                OldScore = "—",
                NewScore = "9,0",
                UpdatedBy = "Cô Vũ Thùy Linh (GVBM Tiếng Anh)",
                UpdatedAtFormatted = "08/01/2026 11:30",
                Note = "Hoàn thành chấm thi Listening & Reading"
            },
            new()
            {
                SubjectCode = "TIN",
                SubjectName = "Tin học",
                GradeComponent = "Thường xuyên 3",
                OldScore = "—",
                NewScore = "9,5",
                UpdatedBy = "Thầy Bùi Quang Hưng (GVBM Tin học)",
                UpdatedAtFormatted = "24/12/2025 09:15",
                Note = "Kiểm tra thực hành lập trình Python trên máy"
            },
            new()
            {
                SubjectCode = "GDTC",
                SubjectName = "GDTC",
                GradeComponent = "Cuối kỳ",
                OldScore = "—",
                NewScore = "Đ",
                UpdatedBy = "Thầy Lê Văn Thành (GVBM GDTC)",
                UpdatedAtFormatted = "20/12/2025 14:00",
                Note = "Đánh giá nội dung chạy cự ly ngắn và bóng chuyền: Đạt"
            }
        };

        return Task.FromResult(logs);
    }

    private StudentAcademicSummaryDto BuildFallbackAcademicSummary(string year, string sem)
    {
        bool isGrade10 = year.StartsWith("2024") || year.Contains("Lớp 10");
        bool isGrade12 = year.StartsWith("2026") || year.Contains("Lớp 12");
        bool isGrade11 = !isGrade10 && !isGrade12;

        var normalizedYear = isGrade10 ? "2024 – 2025" : (isGrade12 ? "2026 – 2027" : "2025 – 2026");
        var normalizedClassName = isGrade10 ? "10A1" : (isGrade12 ? "12A1" : "11A1");
        var normalizedGradeLevel = isGrade10 ? "Lớp 10" : (isGrade12 ? "Lớp 12" : "Lớp 11");
        var normalizedTeacher = isGrade10 ? "Cô Lê Thị Mai" : (isGrade12 ? "Thầy Trần Quốc Huy" : "Cô Phạm Minh Thư");

        var summary = new StudentAcademicSummaryDto
        {
            AcademicYear = normalizedYear,
            Semester = sem,
            ClassName = normalizedClassName,
            GradeLevel = normalizedGradeLevel,
            HomeroomTeacher = normalizedTeacher,
            IsPublished = true,
            TotalSubjects = 10,
            PassRate = "100%",
            ConductRank = "Tốt"
        };

        if (isGrade12)
        {
            // === NĂM HỌC 2026 – 2027 (LỚP 12A1 - THPT CHUYÊN “HỌC LẠI” - NĂM CUỐI CẤP THPT) ===
            summary.OverallGpa = sem.Contains("II") ? 9.0 : 8.8;
            summary.ClassRank = "1 / 42";
            summary.GradeRank = sem.Contains("II") ? "5 / 320" : "8 / 320";
            summary.AcademicRank = "Xuất sắc";
            summary.Subjects = new List<SubjectGradeDto>
            {
                new() { Stt = 1, SubjectName = "Toán", SubjectCode = "TOAN", DdgTx1 = "9,5", DdgTx2 = "9,5", DdgTx3 = "9,0", DdgGk = "9,5", DdgCk = sem.Contains("II") ? "9,5" : "9,0", DiemTb = sem.Contains("II") ? "9,4" : "9,2", ScoreNumeric = sem.Contains("II") ? 9.4 : 9.2, Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac", AverageScore = sem.Contains("II") ? 9.4 : 9.2 },
                new() { Stt = 2, SubjectName = "Ngữ văn", SubjectCode = "VAN", DdgTx1 = "8,5", DdgTx2 = "8,5", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = sem.Contains("II") ? "9,0" : "8,5", DiemTb = sem.Contains("II") ? "8,7" : "8,6", ScoreNumeric = sem.Contains("II") ? 8.7 : 8.6, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = sem.Contains("II") ? 8.7 : 8.6 },
                new() { Stt = 3, SubjectName = "Tiếng Anh", SubjectCode = "ANH", DdgTx1 = "9,5", DdgTx2 = "9,0", DdgTx3 = "9,0", DdgGk = "9,0", DdgCk = "9,5", DiemTb = "9,2", ScoreNumeric = 9.2, Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac", AverageScore = 9.2 },
                new() { Stt = 4, SubjectName = "Vật lý", SubjectCode = "LY", DdgTx1 = "9,0", DdgTx2 = "9,0", DdgTx3 = "8,5", DdgGk = "9,0", DdgCk = sem.Contains("II") ? "9,0" : "8,5", DiemTb = sem.Contains("II") ? "9,0" : "8,8", ScoreNumeric = sem.Contains("II") ? 9.0 : 8.8, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = sem.Contains("II") ? 9.0 : 8.8 },
                new() { Stt = 5, SubjectName = "Hóa học", SubjectCode = "HOA", DdgTx1 = "8,5", DdgTx2 = "9,0", DdgTx3 = "8,5", DdgGk = "9,0", DdgCk = sem.Contains("II") ? "9,0" : "8,5", DiemTb = sem.Contains("II") ? "8,9" : "8,7", ScoreNumeric = sem.Contains("II") ? 8.9 : 8.7, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = sem.Contains("II") ? 8.9 : 8.7 },
                new() { Stt = 6, SubjectName = "Sinh học", SubjectCode = "SINH", DdgTx1 = "8,5", DdgTx2 = "9,0", DdgTx3 = "8,5", DdgGk = "9,0", DdgCk = "9,0", DiemTb = "8,9", ScoreNumeric = 8.9, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.9 },
                new() { Stt = 7, SubjectName = "Lịch sử", SubjectCode = "SU", DdgTx1 = "8,5", DdgTx2 = "8,5", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "8,5", DiemTb = "8,5", ScoreNumeric = 8.5, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.5 },
                new() { Stt = 8, SubjectName = "Địa lý", SubjectCode = "DIA", DdgTx1 = "8,5", DdgTx2 = "8,5", DdgTx3 = "9,0", DdgGk = "8,5", DdgCk = "9,0", DiemTb = "8,8", ScoreNumeric = 8.8, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.8 },
                new() { Stt = 9, SubjectName = "Tin học", SubjectCode = "TIN", DdgTx1 = "9,5", DdgTx2 = "9,5", DdgTx3 = "9,5", DdgGk = "9,5", DdgCk = "9,5", DiemTb = "9,5", ScoreNumeric = 9.5, Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac", AverageScore = 9.5 },
                new() { Stt = 10, SubjectName = "GDTC", SubjectCode = "GDTC", DdgTx1 = "Đ", DdgTx2 = "Đ", DdgTx3 = "Đ", DdgGk = "Đ", DdgCk = "Đ", DiemTb = "Đ", ScoreNumeric = null, Evaluation = "Đạt", EvaluationBadge = "dat", AverageScore = null }
            };

            summary.GpaHistory = new List<GpaHistoryItemDto>
            {
                new() { TermName = "HK I (Lớp 11)", Gpa = 8.6 },
                new() { TermName = "HK II (Lớp 11)", Gpa = 8.8 },
                new() { TermName = "HK I (Lớp 12)", Gpa = 8.8 }
            };

            summary.YearSummary = new YearAcademicSummaryDto
            {
                AcademicYear = "2026 – 2027",
                ClassName = "12A1",
                GradeLevel = "Lớp 12",
                HomeroomTeacher = "Thầy Trần Quốc Huy",
                OverallYearGpa = 8.9,
                Semester1Gpa = 8.8,
                Semester2Gpa = 9.0,
                ClassRank = "1 / 42",
                GradeRank = "5 / 320",
                AcademicRank = "Xuất sắc",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Xuất sắc – Tốt nghiệp THPT loại Xuất sắc",
                PromotionStatus = "Đủ điều kiện xét tuyển Đại học",
                TotalSubjects = 10,
                PassRate = "100%",
                TeacherFeedback = "Học sinh có ý chí phấn đấu cao, năng lực tư duy toàn diện, hoàn thành xuất sắc chương trình THPT Quốc gia.",
                Subjects = new List<YearSubjectGradeDto>
                {
                    new() { Stt = 1, SubjectName = "Toán", SubjectCode = "TOAN", Semester1Gpa = "9,2", Semester2Gpa = "9,4", YearGpa = "9,3", Semester1Numeric = 9.2, Semester2Numeric = 9.4, YearNumeric = 9.3, Trend = "up", TrendDiff = "+0,2", Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac" },
                    new() { Stt = 2, SubjectName = "Ngữ văn", SubjectCode = "VAN", Semester1Gpa = "8,6", Semester2Gpa = "8,7", YearGpa = "8,7", Semester1Numeric = 8.6, Semester2Numeric = 8.7, YearNumeric = 8.7, Trend = "up", TrendDiff = "+0,1", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 3, SubjectName = "Tiếng Anh", SubjectCode = "ANH", Semester1Gpa = "9,2", Semester2Gpa = "9,2", YearGpa = "9,2", Semester1Numeric = 9.2, Semester2Numeric = 9.2, YearNumeric = 9.2, Trend = "stable", TrendDiff = "0,0", Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac" },
                    new() { Stt = 4, SubjectName = "Vật lý", SubjectCode = "LY", Semester1Gpa = "8,8", Semester2Gpa = "9,0", YearGpa = "8,9", Semester1Numeric = 8.8, Semester2Numeric = 9.0, YearNumeric = 8.9, Trend = "up", TrendDiff = "+0,2", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 5, SubjectName = "Hóa học", SubjectCode = "HOA", Semester1Gpa = "8,7", Semester2Gpa = "8,9", YearGpa = "8,8", Semester1Numeric = 8.7, Semester2Numeric = 8.9, YearNumeric = 8.8, Trend = "up", TrendDiff = "+0,2", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 6, SubjectName = "Sinh học", SubjectCode = "SINH", Semester1Gpa = "8,9", Semester2Gpa = "8,9", YearGpa = "8,9", Semester1Numeric = 8.9, Semester2Numeric = 8.9, YearNumeric = 8.9, Trend = "stable", TrendDiff = "0,0", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 7, SubjectName = "Lịch sử", SubjectCode = "SU", Semester1Gpa = "8,5", Semester2Gpa = "8,5", YearGpa = "8,5", Semester1Numeric = 8.5, Semester2Numeric = 8.5, YearNumeric = 8.5, Trend = "stable", TrendDiff = "0,0", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 8, SubjectName = "Địa lý", SubjectCode = "DIA", Semester1Gpa = "8,8", Semester2Gpa = "8,8", YearGpa = "8,8", Semester1Numeric = 8.8, Semester2Numeric = 8.8, YearNumeric = 8.8, Trend = "stable", TrendDiff = "0,0", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 9, SubjectName = "Tin học", SubjectCode = "TIN", Semester1Gpa = "9,5", Semester2Gpa = "9,5", YearGpa = "9,5", Semester1Numeric = 9.5, Semester2Numeric = 9.5, YearNumeric = 9.5, Trend = "stable", TrendDiff = "0,0", Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac" },
                    new() { Stt = 10, SubjectName = "GDTC", SubjectCode = "GDTC", Semester1Gpa = "Đ", Semester2Gpa = "Đ", YearGpa = "Đ", Semester1Numeric = null, Semester2Numeric = null, YearNumeric = null, Trend = "stable", TrendDiff = "—", Evaluation = "Đạt", EvaluationBadge = "dat" }
                }
            };
        }
        else if (isGrade10)
        {
            // === NĂM HỌC 2024 – 2025 (LỚP 10A1 - THPT CHUYÊN “HỌC LẠI”) ===
            if (sem.Contains("II"))
            {
                summary.OverallGpa = 8.3;
                summary.ClassRank = "4 / 42";
                summary.GradeRank = "22 / 320";
                summary.AcademicRank = "Giỏi";
                summary.Subjects = new List<SubjectGradeDto>
                {
                    new() { Stt = 1, SubjectName = "Toán", SubjectCode = "TOAN", DdgTx1 = "8,5", DdgTx2 = "8,5", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "8,5", DiemTb = "8,5", ScoreNumeric = 8.5, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.5 },
                    new() { Stt = 2, SubjectName = "Ngữ văn", SubjectCode = "VAN", DdgTx1 = "8,0", DdgTx2 = "8,5", DdgTx3 = "8,0", DdgGk = "8,5", DdgCk = "8,0", DiemTb = "8,2", ScoreNumeric = 8.2, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.2 },
                    new() { Stt = 3, SubjectName = "Tiếng Anh", SubjectCode = "ANH", DdgTx1 = "8,5", DdgTx2 = "9,0", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "8,5", DiemTb = "8,6", ScoreNumeric = 8.6, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.6 },
                    new() { Stt = 4, SubjectName = "Vật lý", SubjectCode = "LY", DdgTx1 = "8,0", DdgTx2 = "8,5", DdgTx3 = "8,0", DdgGk = "8,5", DdgCk = "8,0", DiemTb = "8,2", ScoreNumeric = 8.2, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.2 },
                    new() { Stt = 5, SubjectName = "Hóa học", SubjectCode = "HOA", DdgTx1 = "8,0", DdgTx2 = "8,5", DdgTx3 = "8,0", DdgGk = "8,0", DdgCk = "8,5", DiemTb = "8,2", ScoreNumeric = 8.2, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.2 },
                    new() { Stt = 6, SubjectName = "Sinh học", SubjectCode = "SINH", DdgTx1 = "8,5", DdgTx2 = "8,5", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "8,5", DiemTb = "8,4", ScoreNumeric = 8.4, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.4 },
                    new() { Stt = 7, SubjectName = "Lịch sử", SubjectCode = "SU", DdgTx1 = "8,0", DdgTx2 = "8,0", DdgTx3 = "8,5", DdgGk = "8,0", DdgCk = "8,0", DiemTb = "8,1", ScoreNumeric = 8.1, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.1 },
                    new() { Stt = 8, SubjectName = "Địa lý", SubjectCode = "DIA", DdgTx1 = "8,5", DdgTx2 = "8,5", DdgTx3 = "8,0", DdgGk = "8,5", DdgCk = "8,5", DiemTb = "8,4", ScoreNumeric = 8.4, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.4 },
                    new() { Stt = 9, SubjectName = "Tin học", SubjectCode = "TIN", DdgTx1 = "9,0", DdgTx2 = "9,0", DdgTx3 = "9,0", DdgGk = "9,0", DdgCk = "9,0", DiemTb = "9,0", ScoreNumeric = 9.0, Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac", AverageScore = 9.0 },
                    new() { Stt = 10, SubjectName = "GDTC", SubjectCode = "GDTC", DdgTx1 = "Đ", DdgTx2 = "Đ", DdgTx3 = "Đ", DdgGk = "Đ", DdgCk = "Đ", DiemTb = "Đ", ScoreNumeric = null, Evaluation = "Đạt", EvaluationBadge = "dat", AverageScore = null }
                };
            }
            else
            {
                // Học kỳ I Lớp 10
                summary.OverallGpa = 8.1;
                summary.ClassRank = "5 / 42";
                summary.GradeRank = "28 / 320";
                summary.AcademicRank = "Giỏi";
                summary.Subjects = new List<SubjectGradeDto>
                {
                    new() { Stt = 1, SubjectName = "Toán", SubjectCode = "TOAN", DdgTx1 = "8,0", DdgTx2 = "8,5", DdgTx3 = "8,0", DdgGk = "8,0", DdgCk = "8,5", DiemTb = "8,2", ScoreNumeric = 8.2, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.2 },
                    new() { Stt = 2, SubjectName = "Ngữ văn", SubjectCode = "VAN", DdgTx1 = "8,0", DdgTx2 = "8,0", DdgTx3 = "8,0", DdgGk = "8,0", DdgCk = "8,0", DiemTb = "8,0", ScoreNumeric = 8.0, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.0 },
                    new() { Stt = 3, SubjectName = "Tiếng Anh", SubjectCode = "ANH", DdgTx1 = "8,5", DdgTx2 = "8,5", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "8,5", DiemTb = "8,5", ScoreNumeric = 8.5, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.5 },
                    new() { Stt = 4, SubjectName = "Vật lý", SubjectCode = "LY", DdgTx1 = "8,0", DdgTx2 = "8,0", DdgTx3 = "8,0", DdgGk = "8,0", DdgCk = "8,0", DiemTb = "8,0", ScoreNumeric = 8.0, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.0 },
                    new() { Stt = 5, SubjectName = "Hóa học", SubjectCode = "HOA", DdgTx1 = "8,0", DdgTx2 = "7,5", DdgTx3 = "8,0", DdgGk = "8,0", DdgCk = "8,0", DiemTb = "7,9", ScoreNumeric = 7.9, Evaluation = "Khá", EvaluationBadge = "gioi", AverageScore = 7.9 },
                    new() { Stt = 6, SubjectName = "Sinh học", SubjectCode = "SINH", DdgTx1 = "8,0", DdgTx2 = "8,5", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "8,0", DiemTb = "8,3", ScoreNumeric = 8.3, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.3 },
                    new() { Stt = 7, SubjectName = "Lịch sử", SubjectCode = "SU", DdgTx1 = "8,0", DdgTx2 = "8,0", DdgTx3 = "8,0", DdgGk = "8,0", DdgCk = "8,0", DiemTb = "8,0", ScoreNumeric = 8.0, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.0 },
                    new() { Stt = 8, SubjectName = "Địa lý", SubjectCode = "DIA", DdgTx1 = "8,0", DdgTx2 = "8,5", DdgTx3 = "8,0", DdgGk = "8,0", DdgCk = "8,5", DiemTb = "8,2", ScoreNumeric = 8.2, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.2 },
                    new() { Stt = 9, SubjectName = "Tin học", SubjectCode = "TIN", DdgTx1 = "9,0", DdgTx2 = "8,5", DdgTx3 = "9,0", DdgGk = "8,5", DdgCk = "9,0", DiemTb = "8,8", ScoreNumeric = 8.8, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.8 },
                    new() { Stt = 10, SubjectName = "GDTC", SubjectCode = "GDTC", DdgTx1 = "Đ", DdgTx2 = "Đ", DdgTx3 = "Đ", DdgGk = "Đ", DdgCk = "Đ", DiemTb = "Đ", ScoreNumeric = null, Evaluation = "Đạt", EvaluationBadge = "dat", AverageScore = null }
                };
            }

            summary.GpaHistory = new List<GpaHistoryItemDto>
            {
                new() { TermName = "Đầu năm (Lớp 10)", Gpa = 8.0 },
                new() { TermName = "HK I (Lớp 10)", Gpa = 8.1 },
                new() { TermName = "HK II (Lớp 10)", Gpa = 8.3 }
            };

            summary.YearSummary = new YearAcademicSummaryDto
            {
                AcademicYear = "2024 – 2025",
                ClassName = "10A1",
                GradeLevel = "Lớp 10",
                HomeroomTeacher = "Cô Lê Thị Mai",
                OverallYearGpa = 8.2,
                Semester1Gpa = 8.1,
                Semester2Gpa = 8.3,
                ClassRank = "4 / 42",
                GradeRank = "22 / 320",
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Giỏi cấp Trường – Giải Nhì HSG Toán Cụm",
                PromotionStatus = "Được lên lớp 11A1 thẳng",
                TotalSubjects = 10,
                PassRate = "100%",
                TeacherFeedback = "Thích nghi rất tốt với môi trường THPT. Học sinh tự giác, hoàn thành xuất sắc các nội dung học tập và thi đua của lớp 10A1.",
                Subjects = new List<YearSubjectGradeDto>
                {
                    new() { Stt = 1, SubjectName = "Toán", SubjectCode = "TOAN", Semester1Gpa = "8,2", Semester2Gpa = "8,5", YearGpa = "8,4", Semester1Numeric = 8.2, Semester2Numeric = 8.5, YearNumeric = 8.4, Trend = "up", TrendDiff = "+0,3", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 2, SubjectName = "Ngữ văn", SubjectCode = "VAN", Semester1Gpa = "8,0", Semester2Gpa = "8,2", YearGpa = "8,1", Semester1Numeric = 8.0, Semester2Numeric = 8.2, YearNumeric = 8.1, Trend = "up", TrendDiff = "+0,2", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 3, SubjectName = "Tiếng Anh", SubjectCode = "ANH", Semester1Gpa = "8,5", Semester2Gpa = "8,6", YearGpa = "8,6", Semester1Numeric = 8.5, Semester2Numeric = 8.6, YearNumeric = 8.6, Trend = "up", TrendDiff = "+0,1", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 4, SubjectName = "Vật lý", SubjectCode = "LY", Semester1Gpa = "8,0", Semester2Gpa = "8,2", YearGpa = "8,1", Semester1Numeric = 8.0, Semester2Numeric = 8.2, YearNumeric = 8.1, Trend = "up", TrendDiff = "+0,2", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 5, SubjectName = "Hóa học", SubjectCode = "HOA", Semester1Gpa = "7,9", Semester2Gpa = "8,2", YearGpa = "8,1", Semester1Numeric = 7.9, Semester2Numeric = 8.2, YearNumeric = 8.1, Trend = "up", TrendDiff = "+0,3", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 6, SubjectName = "Sinh học", SubjectCode = "SINH", Semester1Gpa = "8,3", Semester2Gpa = "8,4", YearGpa = "8,4", Semester1Numeric = 8.3, Semester2Numeric = 8.4, YearNumeric = 8.4, Trend = "up", TrendDiff = "+0,1", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 7, SubjectName = "Lịch sử", SubjectCode = "SU", Semester1Gpa = "8,0", Semester2Gpa = "8,1", YearGpa = "8,1", Semester1Numeric = 8.0, Semester2Numeric = 8.1, YearNumeric = 8.1, Trend = "up", TrendDiff = "+0,1", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 8, SubjectName = "Địa lý", SubjectCode = "DIA", Semester1Gpa = "8,2", Semester2Gpa = "8,4", YearGpa = "8,3", Semester1Numeric = 8.2, Semester2Numeric = 8.4, YearNumeric = 8.3, Trend = "up", TrendDiff = "+0,2", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 9, SubjectName = "Tin học", SubjectCode = "TIN", Semester1Gpa = "8,8", Semester2Gpa = "9,0", YearGpa = "8,9", Semester1Numeric = 8.8, Semester2Numeric = 9.0, YearNumeric = 8.9, Trend = "up", TrendDiff = "+0,2", Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac" },
                    new() { Stt = 10, SubjectName = "GDTC", SubjectCode = "GDTC", Semester1Gpa = "Đ", Semester2Gpa = "Đ", YearGpa = "Đ", Semester1Numeric = null, Semester2Numeric = null, YearNumeric = null, Trend = "stable", TrendDiff = "—", Evaluation = "Đạt", EvaluationBadge = "dat" }
                }
            };
        }
        else
        {
            // === NĂM HỌC 2025 – 2026 (LỚP 11A1 - HIỆN TẠI) ===
            if (sem.Contains("II"))
            {
                summary.OverallGpa = 8.8;
                summary.ClassRank = "2 / 42";
                summary.GradeRank = "12 / 320";
                summary.AcademicRank = "Giỏi";
                summary.Subjects = new List<SubjectGradeDto>
                {
                    new() { Stt = 1, SubjectName = "Toán", SubjectCode = "TOAN", DdgTx1 = "9,0", DdgTx2 = "9,5", DdgTx3 = "8,5", DdgGk = "9,0", DdgCk = "9,0", DiemTb = "9,0", ScoreNumeric = 9.0, Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac", AverageScore = 9.0 },
                    new() { Stt = 2, SubjectName = "Ngữ văn", SubjectCode = "VAN", DdgTx1 = "8,5", DdgTx2 = "8,5", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "8,5", DiemTb = "8,5", ScoreNumeric = 8.5, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.5 },
                    new() { Stt = 3, SubjectName = "Tiếng Anh", SubjectCode = "ANH", DdgTx1 = "9,0", DdgTx2 = "9,5", DdgTx3 = "9,0", DdgGk = "9,0", DdgCk = "9,0", DiemTb = "9,1", ScoreNumeric = 9.1, Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac", AverageScore = 9.1 },
                    new() { Stt = 4, SubjectName = "Vật lý", SubjectCode = "LY", DdgTx1 = "8,5", DdgTx2 = "8,0", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "8,5", DiemTb = "8,4", ScoreNumeric = 8.4, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.4 },
                    new() { Stt = 5, SubjectName = "Hóa học", SubjectCode = "HOA", DdgTx1 = "8,5", DdgTx2 = "9,0", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "8,5", DiemTb = "8,6", ScoreNumeric = 8.6, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.6 },
                    new() { Stt = 6, SubjectName = "Sinh học", SubjectCode = "SINH", DdgTx1 = "8,5", DdgTx2 = "9,0", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "9,0", DiemTb = "8,8", ScoreNumeric = 8.8, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.8 },
                    new() { Stt = 7, SubjectName = "Lịch sử", SubjectCode = "SU", DdgTx1 = "8,5", DdgTx2 = "8,5", DdgTx3 = "8,0", DdgGk = "8,5", DdgCk = "8,5", DiemTb = "8,4", ScoreNumeric = 8.4, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.4 },
                    new() { Stt = 8, SubjectName = "Địa lý", SubjectCode = "DIA", DdgTx1 = "8,5", DdgTx2 = "9,0", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "9,0", DiemTb = "8,8", ScoreNumeric = 8.8, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.8 },
                    new() { Stt = 9, SubjectName = "Tin học", SubjectCode = "TIN", DdgTx1 = "9,5", DdgTx2 = "9,0", DdgTx3 = "9,5", DdgGk = "9,5", DdgCk = "9,5", DiemTb = "9,4", ScoreNumeric = 9.4, Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac", AverageScore = 9.4 },
                    new() { Stt = 10, SubjectName = "GDTC", SubjectCode = "GDTC", DdgTx1 = "Đ", DdgTx2 = "Đ", DdgTx3 = "Đ", DdgGk = "Đ", DdgCk = "Đ", DiemTb = "Đ", ScoreNumeric = null, Evaluation = "Đạt", EvaluationBadge = "dat", AverageScore = null }
                };
            }
            else
            {
                // Học kỳ I Lớp 11 (Chuẩn 100% khớp ảnh mẫu)
                summary.OverallGpa = 8.6;
                summary.ClassRank = "3 / 42";
                summary.GradeRank = "18 / 320";
                summary.AcademicRank = "Giỏi";
                summary.Subjects = new List<SubjectGradeDto>
                {
                    new() { Stt = 1, SubjectName = "Toán", SubjectCode = "TOAN", DdgTx1 = "8,5", DdgTx2 = "9,0", DdgTx3 = "8,0", DdgGk = "8,5", DdgCk = "9,0", DiemTb = "8,7", ScoreNumeric = 8.7, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.7 },
                    new() { Stt = 2, SubjectName = "Ngữ văn", SubjectCode = "VAN", DdgTx1 = "8,0", DdgTx2 = "8,5", DdgTx3 = "8,5", DdgGk = "8,0", DdgCk = "8,5", DiemTb = "8,3", ScoreNumeric = 8.3, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.3 },
                    new() { Stt = 3, SubjectName = "Tiếng Anh", SubjectCode = "ANH", DdgTx1 = "9,0", DdgTx2 = "9,0", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "9,0", DiemTb = "8,9", ScoreNumeric = 8.9, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.9 },
                    new() { Stt = 4, SubjectName = "Vật lý", SubjectCode = "LY", DdgTx1 = "8,0", DdgTx2 = "8,0", DdgTx3 = "8,5", DdgGk = "8,0", DdgCk = "8,5", DiemTb = "8,3", ScoreNumeric = 8.3, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.3 },
                    new() { Stt = 5, SubjectName = "Hóa học", SubjectCode = "HOA", DdgTx1 = "8,5", DdgTx2 = "8,5", DdgTx3 = "8,0", DdgGk = "8,0", DdgCk = "8,5", DiemTb = "8,3", ScoreNumeric = 8.3, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.3 },
                    new() { Stt = 6, SubjectName = "Sinh học", SubjectCode = "SINH", DdgTx1 = "8,5", DdgTx2 = "9,0", DdgTx3 = "8,5", DdgGk = "8,5", DdgCk = "9,0", DiemTb = "8,8", ScoreNumeric = 8.8, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.8 },
                    new() { Stt = 7, SubjectName = "Lịch sử", SubjectCode = "SU", DdgTx1 = "8,0", DdgTx2 = "8,5", DdgTx3 = "8,0", DdgGk = "8,0", DdgCk = "8,5", DiemTb = "8,2", ScoreNumeric = 8.2, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.2 },
                    new() { Stt = 8, SubjectName = "Địa lý", SubjectCode = "DIA", DdgTx1 = "8,5", DdgTx2 = "8,5", DdgTx3 = "8,5", DdgGk = "8,0", DdgCk = "9,0", DiemTb = "8,6", ScoreNumeric = 8.6, Evaluation = "Giỏi", EvaluationBadge = "gioi", AverageScore = 8.6 },
                    new() { Stt = 9, SubjectName = "Tin học", SubjectCode = "TIN", DdgTx1 = "9,0", DdgTx2 = "9,0", DdgTx3 = "9,0", DdgGk = "9,0", DdgCk = "9,5", DiemTb = "9,2", ScoreNumeric = 9.2, Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac", AverageScore = 9.2 },
                    new() { Stt = 10, SubjectName = "GDTC", SubjectCode = "GDTC", DdgTx1 = "Đ", DdgTx2 = "Đ", DdgTx3 = "Đ", DdgGk = "Đ", DdgCk = "Đ", DiemTb = "Đ", ScoreNumeric = null, Evaluation = "Đạt", EvaluationBadge = "dat", AverageScore = null }
                };
            }

            summary.GpaHistory = new List<GpaHistoryItemDto>
            {
                new() { TermName = "HK I (Lớp 10)", Gpa = 8.1 },
                new() { TermName = "HK II (Lớp 10)", Gpa = 8.3 },
                new() { TermName = "HK I (Lớp 11)", Gpa = 8.5 }
            };

            summary.YearSummary = new YearAcademicSummaryDto
            {
                AcademicYear = "2025 – 2026",
                ClassName = "11A1",
                GradeLevel = "Lớp 11",
                HomeroomTeacher = "Cô Phạm Minh Thư",
                OverallYearGpa = 8.7,
                Semester1Gpa = 8.6,
                Semester2Gpa = 8.8,
                ClassRank = "2 / 42",
                GradeRank = "15 / 320",
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                TitleAward = "Học sinh Giỏi cấp Trường",
                PromotionStatus = "Được lên lớp thẳng",
                TotalSubjects = 10,
                PassRate = "100%",
                TeacherFeedback = "Học sinh Nguyễn Minh Anh có năng lực học tập vững vàng, tư duy nhạy bén và ý thức kỷ luật rất tốt. Đảm nhiệm vai trò Lớp phó học tập đầy trách nhiệm và gương mẫu.",
                Subjects = new List<YearSubjectGradeDto>
                {
                    new() { Stt = 1, SubjectName = "Toán", SubjectCode = "TOAN", Semester1Gpa = "8,7", Semester2Gpa = "9,0", YearGpa = "8,9", Semester1Numeric = 8.7, Semester2Numeric = 9.0, YearNumeric = 8.9, Trend = "up", TrendDiff = "+0,3", Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac" },
                    new() { Stt = 2, SubjectName = "Ngữ văn", SubjectCode = "VAN", Semester1Gpa = "8,3", Semester2Gpa = "8,5", YearGpa = "8,4", Semester1Numeric = 8.3, Semester2Numeric = 8.5, YearNumeric = 8.4, Trend = "up", TrendDiff = "+0,2", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 3, SubjectName = "Tiếng Anh", SubjectCode = "ANH", Semester1Gpa = "8,9", Semester2Gpa = "9,1", YearGpa = "9,0", Semester1Numeric = 8.9, Semester2Numeric = 9.1, YearNumeric = 9.0, Trend = "up", TrendDiff = "+0,2", Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac" },
                    new() { Stt = 4, SubjectName = "Vật lý", SubjectCode = "LY", Semester1Gpa = "8,3", Semester2Gpa = "8,4", YearGpa = "8,4", Semester1Numeric = 8.3, Semester2Numeric = 8.4, YearNumeric = 8.4, Trend = "up", TrendDiff = "+0,1", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 5, SubjectName = "Hóa học", SubjectCode = "HOA", Semester1Gpa = "8,3", Semester2Gpa = "8,6", YearGpa = "8,5", Semester1Numeric = 8.3, Semester2Numeric = 8.6, YearNumeric = 8.5, Trend = "up", TrendDiff = "+0,3", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 6, SubjectName = "Sinh học", SubjectCode = "SINH", Semester1Gpa = "8,8", Semester2Gpa = "8,8", YearGpa = "8,8", Semester1Numeric = 8.8, Semester2Numeric = 8.8, YearNumeric = 8.8, Trend = "stable", TrendDiff = "0,0", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 7, SubjectName = "Lịch sử", SubjectCode = "SU", Semester1Gpa = "8,2", Semester2Gpa = "8,4", YearGpa = "8,3", Semester1Numeric = 8.2, Semester2Numeric = 8.4, YearNumeric = 8.3, Trend = "up", TrendDiff = "+0,2", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 8, SubjectName = "Địa lý", SubjectCode = "DIA", Semester1Gpa = "8,6", Semester2Gpa = "8,8", YearGpa = "8,7", Semester1Numeric = 8.6, Semester2Numeric = 8.8, YearNumeric = 8.7, Trend = "up", TrendDiff = "+0,2", Evaluation = "Giỏi", EvaluationBadge = "gioi" },
                    new() { Stt = 9, SubjectName = "Tin học", SubjectCode = "TIN", Semester1Gpa = "9,2", Semester2Gpa = "9,4", YearGpa = "9,3", Semester1Numeric = 9.2, Semester2Numeric = 9.4, YearNumeric = 9.3, Trend = "up", TrendDiff = "+0,2", Evaluation = "Xuất sắc", EvaluationBadge = "xuat_sac" },
                    new() { Stt = 10, SubjectName = "GDTC", SubjectCode = "GDTC", Semester1Gpa = "Đ", Semester2Gpa = "Đ", YearGpa = "Đ", Semester1Numeric = null, Semester2Numeric = null, YearNumeric = null, Trend = "stable", TrendDiff = "—", Evaluation = "Đạt", EvaluationBadge = "dat" }
                }
            };
        }

        // Progression history strictly covering THPT: Lớp 10, Lớp 11, Lớp 12
        summary.ProgressionHistory = new List<ProgressionRecordDto>
        {
            new()
            {
                AcademicYear = "2024 – 2025",
                Grade = "Lớp 10",
                ClassName = "10A1",
                SchoolName = "Trường THPT Chuyên “Học Lại”",
                Semester1Gpa = 8.1,
                Semester2Gpa = 8.3,
                YearGpa = 8.2,
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                ClassRank = "4 / 42",
                AwardTitle = "Học sinh Giỏi cấp Trường – Giải Nhì HSG môn Toán cấp Cụm",
                HomeroomTeacher = "Cô Lê Thị Mai",
                TeacherComment = "Thích nghi rất tốt với chương trình giáo dục phổ thông THPT. Tư duy phản biện và khả năng tự nghiên cứu cao.",
                Status = "completed"
            },
            new()
            {
                AcademicYear = "2025 – 2026",
                Grade = "Lớp 11",
                ClassName = "11A1",
                SchoolName = "Trường THPT Chuyên “Học Lại”",
                Semester1Gpa = 8.6,
                Semester2Gpa = 8.8,
                YearGpa = 8.7,
                AcademicRank = "Giỏi",
                ConductRank = "Tốt",
                ClassRank = "2 / 42",
                AwardTitle = "Học sinh Giỏi cấp Trường – Lớp phó Học tập",
                HomeroomTeacher = "Cô Phạm Minh Thư",
                TeacherComment = "Giữ vững phong độ học tập xuất sắc, hoàn thành tốt nhiệm vụ ban cán sự lớp, tinh thần đồng đội cao.",
                Status = "in_progress"
            },
            new()
            {
                AcademicYear = "2026 – 2027",
                Grade = "Lớp 12",
                ClassName = "12A1",
                SchoolName = "Trường THPT Chuyên “Học Lại”",
                Semester1Gpa = 8.8,
                Semester2Gpa = 9.0,
                YearGpa = 8.9,
                AcademicRank = "Xuất sắc",
                ConductRank = "Tốt",
                ClassRank = "1 / 42",
                AwardTitle = "Học sinh Xuất sắc – Tốt nghiệp THPT loại Xuất sắc",
                HomeroomTeacher = "Thầy Trần Quốc Huy",
                TeacherComment = "Nỗ lực học tập vượt bậc, làm chủ kiến thức toàn diện chuẩn bị cho kỳ thi tốt nghiệp THPT Quốc gia.",
                Status = "completed"
            }
        };

        return summary;
    }

    public async Task<List<ExamItemDto>> GetExamsAsync(Guid userId, CancellationToken ct = default)
    {
        var now = _clock.GetUtcNow();
        var school = await _schedule.StudentSchool(userId, now, ct);
        if (school == null) return [];
        var published = await _schedule.ForStudent(userId, school.Id, school.Today, school.Today.AddDays(61), true, ct);
        return published.Where(item => item.StartsAt >= now).Select((item, index) => AsExamItem(item, index, now)).ToList();
    }

    public async Task<ExamScheduleSummaryDto> GetExamScheduleSummaryAsync(Guid userId, string? semester = null,
        string? academicYear = null, string? examPeriod = null, CancellationToken ct = default)
    {
        var now = _clock.GetUtcNow();
        var school = await _schedule.StudentSchool(userId, now, ct);
        var schedule = school == null ? [] : await _schedule.ForStudent(userId, school.Id, school.Today.AddDays(-365),
            school.Today.AddDays(365), true, ct);
        var exams = schedule.Where(item => (string.IsNullOrWhiteSpace(semester) || item.SemesterName == semester)
                && (string.IsNullOrWhiteSpace(academicYear) || item.AcademicYearName == academicYear))
            .Select((item, index) => AsExamItem(item, index, now)).ToList();
        var upcoming = exams.Where(item => item.Status == "upcoming").ToList();
        return new ExamScheduleSummaryDto
        {
            Semester = semester ?? string.Empty,
            AcademicYear = academicYear ?? string.Empty,
            CurrentExamPeriod = string.Empty,
            TotalExams = exams.Count,
            CompletedExams = exams.Count(item => item.Status == "completed"),
            UpcomingExams = upcoming.Count,
            RemainingExams = exams.Count(item => item.Status != "completed"),
            Exams = exams,
            NextExam = upcoming.FirstOrDefault(),
            UpcomingList = upcoming
        };
    }

    public Task<ExamRegulationsDto> GetExamRegulationsAsync(CancellationToken ct = default)
    {
        var dto = new ExamRegulationsDto
        {
            Title = "Quy chế & Lưu ý phòng thi THPT",
            CircularRef = "Theo Quy chế kiểm tra đánh giá định kỳ - Trường THPT Chuyên “Học Lại”",
            GeneralRules = new List<string>
            {
                "Có mặt tại phòng thi trước giờ mở cửa phòng thi ít nhất 15 phút (07:15 đối với ca sáng, 13:45 đối với ca chiều).",
                "Xuất trình Thẻ học sinh hoặc CCCD cho Cán bộ coi thi trước khi vào phòng.",
                "Ngồi đúng vị trí bàn ghi Số báo danh của mình được phân công trong sơ đồ phòng thi.",
                "Chỉ được sử dụng một màu mực (xanh hoặc đen) trong toàn bộ bài thi; tuyệt đối không dùng bút đỏ, bút xóa.",
                "Bài thi trắc nghiệm phải dùng bút chì 2B để tô kín ô đáp án và mang theo gôm tẩy sạch.",
                "Không được trao đổi, quay cóp, mang tài liệu trái phép hoặc có hành vi gian lận trong phòng thi."
            },
            ApprovedCalculators = new List<string>
            {
                "Casio fx-580VN X",
                "Casio fx-880BTG",
                "Casio fx-570VN Plus (cũ & mới)",
                "Casio fx-570MS, fx-500MS",
                "Vinacal 570ES Plus, 680EX Plus",
                "Thiên Long FX680VN",
                "Quy chuẩn: Máy tính không có chức năng soạn thảo văn bản, không có thẻ nhớ và không thể truyền nhận tín hiệu âm thanh/hình ảnh."
            },
            ProhibitedItems = new List<string>
            {
                "Điện thoại di động, máy tính bảng (phải tắt nguồn và để tại khu vực quy định)",
                "Đồng hồ thông minh (Apple Watch, Galaxy Watch, Smartband các loại)",
                "Tai nghe có dây/không dây, thiết bị thu phát sóng bluetooth/wifi",
                "Bút xóa hóa học, giấy than, bút dạ quang",
                "Vũ khí, chất gây cháy nổ, đồ ăn thức uống có mùi"
            },
            Checklist = new List<ExamChecklistItemDto>
            {
                new() { Id = "c1", Title = "Thẻ học sinh / CCCD", Description = "Bắt buộc xuất trình khi gọi tên vào phòng thi", IsMandatory = true, Category = "giay_to" },
                new() { Id = "c2", Title = "Bút viết (xanh hoặc đen)", Description = "Tối thiểu 2 cây cùng màu mực, không dùng bút đỏ/bút mực tím đặc biệt", IsMandatory = true, Category = "dung_cu" },
                new() { Id = "c3", Title = "Bút chì 2B & Gôm tẩy", Description = "Dùng riêng cho phiếu trả lời trắc nghiệm (tô đậm và đều)", IsMandatory = true, Category = "dung_cu" },
                new() { Id = "c4", Title = "Máy tính bỏ túi hợp chuẩn", Description = "Được phép mang cho các môn Toán, Lý, Hóa, Sinh, Địa", IsMandatory = false, Category = "dung_cu" },
                new() { Id = "c5", Title = "Thước kẻ, Compa, Êke", Description = "Dụng cụ vẽ hình và đo đạc không gắn chip điện tử", IsMandatory = false, Category = "dung_cu" },
                new() { Id = "c6", Title = "Atlat Địa lý Việt Nam", Description = "Bản in chính thống của NXB Giáo dục, không ghi chép thêm", IsMandatory = false, Category = "dung_cu" },
                new() { Id = "c7", Title = "Đồng hồ kim cơ học", Description = "Để theo dõi thời gian làm bài (nghiêm cấm đồng hồ thông minh)", IsMandatory = false, Category = "dung_cu" }
            }
        };
        return Task.FromResult(dto);
    }

    private static ExamItemDto AsExamItem(ScheduleOccurrence item, int index, DateTimeOffset now)
    {
        var minutes = (int)(item.EndsAt - item.StartsAt).TotalMinutes;
        var finished = item.EndsAt <= now;
        var underway = !finished && item.StartsAt <= now;
        return new ExamItemDto
        {
            Id = item.Id,
            Stt = index + 1,
            SubjectName = item.SubjectName,
            SubjectCode = item.SubjectCode,
            ExamTitle = $"Kiểm tra {item.SubjectName}",
            ExamType = "Kiểm tra",
            ExamFormat = string.Empty,
            ExamDateFormatted = item.OnDate.ToString("dd/MM/yyyy"),
            DurationFormatted = $"{minutes} phút",
            DurationMinutes = minutes,
            StartsAt = item.StartsAt.UtcDateTime,
            EndsAt = item.EndsAt.UtcDateTime,
            RoomName = item.RoomCode ?? string.Empty,
            Semester = item.SemesterName,
            AcademicYear = item.AcademicYearName,
            Status = finished ? "completed" : underway ? "pending" : "upcoming",
            StatusTextVi = finished ? "Đã kết thúc" : underway ? "Đang diễn ra" : "Chưa diễn ra"
        };
    }


    public async Task<List<AnnouncementItemDto>> GetAnnouncementsAsync(Guid userId, CancellationToken ct = default)
    {
        await Task.CompletedTask;
        var list = new List<AnnouncementItemDto>
        {
            // 1. Lịch kiểm tra giữa kỳ I đã được cập nhật
            new()
            {
                Id = Guid.Parse("10000000-0000-0000-0000-000000000001"),
                Title = "Lịch kiểm tra giữa kỳ I đã được cập nhật",
                Body = "Nhà trường thông báo lịch kiểm tra giữa kỳ I năm học 2025 – 2026 cho toàn thể học sinh khối 11.",
                Audience = "grade_11",
                PublishedAt = new DateTime(2026, 11, 8, 14, 26, 0, DateTimeKind.Utc),
                PublishedDateFormatted = "08/11/2026",
                PublishedTimeFormatted = "14:26",
                AuthorName = "Phòng Giáo vụ",
                Category = "exam",
                CategoryNameVi = "Kiểm tra – Thi",
                IsImportant = true,
                IsRead = false,
                ViewsCount = 112,
                Salutation = "Kính gửi: Toàn thể học sinh khối 11,",
                Intro = "Nhà trường thông báo lịch kiểm tra giữa kỳ I năm học 2025 – 2026 như sau:",
                TableRows = new List<AnnouncementTableRowDto>
                {
                    new() { Col1 = "Ngữ văn", Col2 = "Thứ Hai, 17/11/2025", Col3 = "90 phút", Col4 = "Tự luận" },
                    new() { Col1 = "Toán", Col2 = "Thứ Ba, 18/11/2025", Col3 = "90 phút", Col4 = "Tự luận" },
                    new() { Col1 = "Tiếng Anh", Col2 = "Thứ Tư, 19/11/2025", Col3 = "60 phút", Col4 = "Trắc nghiệm + Tự luận" },
                    new() { Col1 = "Vật lý", Col2 = "Thứ Năm, 20/11/2025", Col3 = "60 phút", Col4 = "Trắc nghiệm" },
                    new() { Col1 = "Hóa học", Col2 = "Thứ Sáu, 21/11/2025", Col3 = "60 phút", Col4 = "Trắc nghiệm + Tự luận" }
                },
                Notes = new List<string>
                {
                    "Học sinh có mặt tại phòng kiểm tra trước 15 phút.",
                    "Mang theo đầy đủ dụng cụ học tập theo quy định.",
                    "Tuân thủ nghiêm túc nội quy và quy chế kiểm tra của nhà trường."
                },
                Attachments = new List<AnnouncementAttachmentDto>
                {
                    new() { FileName = "Lich_kiem_tra_Giua_ky_I_2025-2026.pdf", FileSize = "1.2 MB", FileType = "pdf" }
                }
            },

            // 2. Kế hoạch hoạt động ngoại khóa tháng 11
            new()
            {
                Id = Guid.Parse("10000000-0000-0000-0000-000000000002"),
                Title = "Kế hoạch hoạt động ngoại khóa tháng 11",
                Body = "Đoàn trường tổ chức chuỗi hoạt động văn hóa, văn nghệ và thể thao chào mừng ngày 20/11.",
                Audience = "school",
                PublishedAt = new DateTime(2026, 11, 7, 9, 15, 0, DateTimeKind.Utc),
                PublishedDateFormatted = "07/11/2026",
                PublishedTimeFormatted = "09:15",
                AuthorName = "Đoàn trường",
                Category = "activity",
                CategoryNameVi = "Hoạt động",
                IsImportant = true,
                IsRead = false,
                ViewsCount = 245,
                Salutation = "Kính gửi: Toàn thể đoàn viên, thanh niên và học sinh các chi đoàn,",
                Intro = "Đoàn trường THPT Chuyên “Học Lại” ban hành kế hoạch tổ chức chuỗi hoạt động ngoại khóa tháng 11:",
                TableRows = new List<AnnouncementTableRowDto>
                {
                    new() { Col1 = "Thi đua Hoa điểm 10", Col2 = "01/11 – 18/11/2026", Col3 = "Toàn trường", Col4 = "Cá nhân & Lớp" },
                    new() { Col1 = "Hội diễn Văn nghệ Tri ân", Col2 = "Thứ Sáu, 14/11/2026", Col3 = "14:00 – 17:00", Col4 = "Hội trường A" },
                    new() { Col1 = "Giải Bóng đá mini nam nữ", Col2 = "Thứ Bảy, 15/11/2026", Col3 = "07:30 – 11:30", Col4 = "Sân trường" },
                    new() { Col1 = "Thi Tập san & Báo tường", Col2 = "Hạn nộp 17/11/2026", Col3 = "Văn phòng Đoàn", Col4 = "Tập thể lớp" }
                },
                Notes = new List<string>
                {
                    "Bí thư chi đoàn hoàn thiện danh sách đăng ký văn nghệ trước 17h00 ngày 10/11.",
                    "Trang phục thi đấu thể thao đúng điều lệ ban tổ chức giải.",
                    "Cổ vũ nhiệt tình, văn minh, đảm bảo vệ sinh môi trường sau mỗi sự kiện."
                },
                Attachments = new List<AnnouncementAttachmentDto>
                {
                    new() { FileName = "Ke_hoach_ngoai_khoa_Thang_11_2026.pdf", FileSize = "2.4 MB", FileType = "pdf" }
                }
            },

            // 3. Hướng dẫn nộp học phí học kỳ II
            new()
            {
                Id = Guid.Parse("10000000-0000-0000-0000-000000000003"),
                Title = "Hướng dẫn nộp học phí học kỳ II",
                Body = "Phòng Kế toán hướng dẫn phụ huynh và học sinh hoàn tất nghĩa vụ học phí và các khoản thu học kỳ II.",
                Audience = "school",
                PublishedAt = new DateTime(2026, 11, 6, 8, 30, 0, DateTimeKind.Utc),
                PublishedDateFormatted = "06/11/2026",
                PublishedTimeFormatted = "08:30",
                AuthorName = "Phòng Kế toán",
                Category = "important",
                CategoryNameVi = "Quan trọng",
                IsImportant = true,
                IsRead = false,
                ViewsCount = 420,
                Salutation = "Kính gửi: Quý Phụ huynh và các em Học sinh toàn trường,",
                Intro = "Phòng Kế toán nhà trường thông báo kế hoạch và danh mục thu nộp học phí học kỳ II năm học 2025 – 2026:",
                TableRows = new List<AnnouncementTableRowDto>
                {
                    new() { Col1 = "Học phí chính khóa", Col2 = "Học kỳ II", Col3 = "1.800.000 đ", Col4 = "Đến hết 25/11/2026" },
                    new() { Col1 = "Bảo hiểm Y tế học sinh", Col2 = "Bắt buộc 12 tháng", Col3 = "680.000 đ", Col4 = "Đến hết 20/11/2026" },
                    new() { Col1 = "Tiền học phẩm chuyên đề", Col2 = "Cả năm", Col3 = "350.000 đ", Col4 = "Đến hết 25/11/2026" },
                    new() { Col1 = "Quỹ phụ huynh học sinh", Col2 = "Tự nguyện", Col3 = "200.000 đ", Col4 = "Đến hết 30/11/2026" }
                },
                Notes = new List<string>
                {
                    "Phụ huynh thanh toán trực tiếp qua chuyển khoản hoặc ứng dụng SOMS Pay.",
                    "Nội dung chuyển khoản: [Mã HS] [Họ và tên] [Lớp] (VD: HS230145 Nguyen Minh Anh 11A1).",
                    "Hệ thống sẽ tự động gạch nợ và cấp biên lai điện tử trong vòng 24 giờ sau khi nhận thanh toán."
                },
                Attachments = new List<AnnouncementAttachmentDto>
                {
                    new() { FileName = "Huong_dan_nop_hoc_phi_HK2_2025-2026.pdf", FileSize = "950 KB", FileType = "pdf" }
                }
            },

            // 4. Thông báo đăng ký câu lạc bộ học thuật
            new()
            {
                Id = Guid.Parse("10000000-0000-0000-0000-000000000004"),
                Title = "Thông báo đăng ký câu lạc bộ học thuật",
                Body = "Mở cổng đăng ký thành viên các câu lạc bộ học thuật: STEM, Tin học trẻ, Tiếng Anh tranh biện và Thiên văn học.",
                Audience = "school",
                PublishedAt = new DateTime(2026, 11, 4, 15, 45, 0, DateTimeKind.Utc),
                PublishedDateFormatted = "04/11/2026",
                PublishedTimeFormatted = "15:45",
                AuthorName = "Phòng Giáo vụ",
                Category = "study",
                CategoryNameVi = "Học tập",
                IsImportant = false,
                IsRead = true,
                ViewsCount = 180,
                Salutation = "Kính gửi: Các em học sinh yêu thích nghiên cứu khoa học và học thuật,",
                Intro = "Nhà trường mở đơn đăng ký tuyển thành viên các câu lạc bộ học thuật năm học 2025 – 2026:",
                TableRows = new List<AnnouncementTableRowDto>
                {
                    new() { Col1 = "CLB STEM & Robotics", Col2 = "Thứ Ba & Thứ Năm", Col3 = "16:30 – 18:00", Col4 = "Phòng Lab Tin học B201" },
                    new() { Col1 = "CLB Tiếng Anh (NEC)", Col2 = "Thứ Tư & Thứ Bảy", Col3 = "15:30 – 17:00", Col4 = "Phòng Ngoại ngữ A105" },
                    new() { Col1 = "CLB Thiên văn & Vật lý", Col2 = "Thứ Sáu", Col3 = "17:00 – 18:30", Col4 = "Sân thượng Dãy B" },
                    new() { Col1 = "CLB Báo chí & Văn học", Col2 = "Sáng Thứ Bảy", Col3 = "08:30 – 10:30", Col4 = "Thư viện Trường" }
                },
                Notes = new List<string>
                {
                    "Mỗi học sinh được đăng ký tối đa 2 câu lạc bộ để đảm bảo lịch học chính khóa.",
                    "Thời hạn đóng cổng đăng ký trực tuyến: 23h59 ngày 10/11/2026.",
                    "Lịch phỏng vấn thành viên mới sẽ được gửi về email học sinh vào ngày 12/11/2026."
                },
                Attachments = new List<AnnouncementAttachmentDto>
                {
                    new() { FileName = "Don_dang_ky_thanh_vien_CLB_2026.docx", FileSize = "340 KB", FileType = "docx" }
                }
            },

            // 5. Kết quả cuộc thi Khoa học kỹ thuật
            new()
            {
                Id = Guid.Parse("10000000-0000-0000-0000-000000000005"),
                Title = "Kết quả cuộc thi Khoa học kỹ thuật",
                Body = "Công bố danh sách các dự án xuất sắc đạt giải Vòng chung kết Cuộc thi Sáng tạo KHKT cấp trường năm 2026.",
                Audience = "school",
                PublishedAt = new DateTime(2026, 11, 2, 10, 0, 0, DateTimeKind.Utc),
                PublishedDateFormatted = "02/11/2026",
                PublishedTimeFormatted = "10:00",
                AuthorName = "Ban Thi đua – Khen thưởng",
                Category = "study",
                CategoryNameVi = "Học tập",
                IsImportant = false,
                IsRead = true,
                ViewsCount = 310,
                Salutation = "Nhiệt liệt biểu dương tinh thần nghiên cứu sáng tạo của các em học sinh!",
                Intro = "Hội đồng Ban Giám khảo Cuộc thi Sáng tạo Khoa học Kỹ thuật trường THPT Chuyên “Học Lại” thông báo kết quả chính thức:",
                TableRows = new List<AnnouncementTableRowDto>
                {
                    new() { Col1 = "Giải Nhất", Col2 = "Thiết bị lọc nước thông minh IoT", Col3 = "Nhóm 11A1 (Minh Anh, Tuấn Kiệt)", Col4 = "Cô Lê Thị Mai HD" },
                    new() { Col1 = "Giải Nhì", Col2 = "Ứng dụng AI phân loại rác thải", Col3 = "Nhóm 11A3 (Quốc Bảo, Hà My)", Col4 = "Thầy Bùi Hoàng Long HD" },
                    new() { Col1 = "Giải Ba", Col2 = "Mô hình thủy canh tuần hoàn", Col3 = "Nhóm 10A2 (Đức Minh, Bảo Châu)", Col4 = "Cô Nguyễn Mai Trang HD" },
                    new() { Col1 = "Khuyến khích", Col2 = "Hệ thống cảnh báo cháy sớm", Col3 = "Nhóm 12A1 (Gia Huy, Thùy Linh)", Col4 = "Thầy Lê Viết Nam HD" }
                },
                Notes = new List<string>
                {
                    "Lễ trao giải sẽ được tổ chức trọng thể tại buổi Lễ Chào cờ đầu tuần ngày 10/11/2026.",
                    "Dự án đạt Giải Nhất và Giải Nhì sẽ được nhà trường cấp kinh phí hoàn thiện để tham gia Hội thi cấp Thành phố."
                },
                Attachments = new List<AnnouncementAttachmentDto>
                {
                    new() { FileName = "Quyet_dinh_khen_thuong_KHKT_2026.pdf", FileSize = "1.5 MB", FileType = "pdf" }
                }
            }
        };

        // Thêm các thông báo phụ nhằm đáp ứng đầy đủ số lượng cho các tab danh mục:
        // Tổng số: 24 (Quan trọng: 5, Học tập: 8, Kiểm tra - Thi: 4, Hoạt động: 5, Đoàn - Đội: 2, Khác: 0)
        string[] moreTitles = new[]
        {
            "Lịch thi thử Tốt nghiệp THPT đợt 1 dành cho khối 12",
            "Đăng ký tham gia Kỳ thi Học sinh giỏi các môn văn hóa cấp cụm",
            "Phát động phong trào Nuôi heo đất giúp bạn vượt khó",
            "Thông báo lịch nghỉ Tết Dương lịch 2027 của nhà trường",
            "Kế hoạch kiểm tra sức khỏe và khám thị lực định kỳ",
            "Tập huấn kỹ năng PCCC và sơ cấp cứu ban đầu cho học sinh",
            "Lễ trao học bổng Khuyến học Nguyễn Trãi - Học kỳ I",
            "Quy định sử dụng điện thoại và thiết bị điện tử trong giờ học",
            "Lịch mở cửa Thư viện và phòng tự học buổi tối",
            "Thông báo danh sách học sinh đạt giải Cuộc thi Hùng biện Tiếng Anh",
            "Kế hoạch giao lưu thể thao với Trường THPT Chu Văn An",
            "Lịch sinh hoạt chuyên đề Kỹ năng quản lý thời gian và giảm stress",
            "Đăng ký mượn sách giáo khoa và tài liệu tham khảo nâng cao",
            "Thông báo lịch thi nghề phổ thông Tin học và Điện dân dụng",
            "Kế hoạch tổng dọn vệ sinh khuôn viên trường lớp và trồng cây xanh",
            "Thông báo bình chọn Cán bộ Đoàn xuất sắc quý IV",
            "Phổ biến quy chế thi THPT Quốc gia mới của Bộ GD&ĐT",
            "Khai mạc Triển lãm tranh vẽ Sắc màu tri ân thầy cô",
            "Lịch kiểm tra bù dành cho học sinh có lý do chính đáng"
        };

        int index = 6;
        foreach (var t in moreTitles)
        {
            var cat = (index % 5) switch
            {
                0 => "exam",
                1 => "study",
                2 => "activity",
                3 => "union",
                _ => (index <= 8 ? "important" : "study")
            };

            var catName = cat switch
            {
                "exam" => "Kiểm tra – Thi",
                "study" => "Học tập",
                "activity" => "Hoạt động",
                "union" => "Đoàn – Đội",
                _ => "Quan trọng"
            };

            var author = cat switch
            {
                "exam" => "Hội đồng Khảo thí",
                "study" => "Phòng Giáo vụ",
                "activity" => "Ban Văn thể mỹ",
                "union" => "Đoàn trường",
                _ => "Ban Giám hiệu"
            };

            list.Add(new AnnouncementItemDto
            {
                Id = Guid.NewGuid(),
                Title = t,
                Body = $"Nhà trường thông báo chi tiết về: {t}. Đề nghị các chi đoàn và học sinh nghiêm túc thực hiện.",
                Audience = "school",
                PublishedAt = DateTime.UtcNow.AddDays(-(index - 5)),
                PublishedDateFormatted = DateTime.Now.AddDays(-(index - 5)).ToString("dd/MM/yyyy"),
                PublishedTimeFormatted = "08:00",
                AuthorName = author,
                Category = cat,
                CategoryNameVi = catName,
                IsImportant = cat == "important" || index <= 7,
                IsRead = true,
                ViewsCount = 50 + index * 12,
                Salutation = "Kính gửi: Toàn thể cán bộ, giáo viên và học sinh trường THPT Chuyên “Học Lại”,",
                Intro = $"Ban Giám hiệu nhà trường thông báo kế hoạch thực hiện {t} như sau:",
                TableRows = new List<AnnouncementTableRowDto>
                {
                    new() { Col1 = "Hạng mục 1", Col2 = "Theo kế hoạch", Col3 = "Đúng tiến độ", Col4 = "Nghiêm túc" },
                    new() { Col1 = "Hạng mục 2", Col2 = "Tại trường", Col3 = "Theo phân công", Col4 = "Hiệu quả" }
                },
                Notes = new List<string>
                {
                    "Các lớp trưởng và bí thư chi đoàn đôn đốc đoàn viên tham gia đầy đủ.",
                    "Mọi ý kiến thắc mắc gửi về văn phòng nhà trường để được hỗ trợ kịp thời."
                },
                Attachments = new List<AnnouncementAttachmentDto>
                {
                    new() { FileName = $"Thong_bao_{index}.pdf", FileSize = "1.1 MB", FileType = "pdf" }
                }
            });
            index++;
        }

        // Overlay persisted read / acknowledge / RSVP states from DB
        if (userId != Guid.Empty && list.Count > 0)
        {
            try
            {
                await EnsureAnnouncementPersistenceTablesAsync(ct);
                var stateConn = _dbContext.Database.GetDbConnection();
                if (stateConn.State != ConnectionState.Open) await stateConn.OpenAsync(ct);

                await using var stateCmd = stateConn.CreateCommand();
                stateCmd.CommandText = @"
                    SELECT announcement_id, is_read, is_acknowledged, rsvp_status
                    FROM public.student_announcement_states
                    WHERE user_id = @userId;";
                var pStateUser = stateCmd.CreateParameter(); pStateUser.ParameterName = "userId"; pStateUser.Value = userId; stateCmd.Parameters.Add(pStateUser);

                var stateMap = new Dictionary<Guid, (bool IsRead, bool IsAck, string? Rsvp)>();
                await using var stateRdr = await stateCmd.ExecuteReaderAsync(ct);
                while (await stateRdr.ReadAsync(ct))
                {
                    stateMap[stateRdr.GetGuid(0)] = (
                        stateRdr.GetBoolean(1),
                        stateRdr.GetBoolean(2),
                        stateRdr.IsDBNull(3) ? null : stateRdr.GetString(3)
                    );
                }

                foreach (var item in list)
                {
                    if (stateMap.TryGetValue(item.Id, out var st))
                    {
                        item.IsRead = st.IsRead;
                        if (st.IsAck) item.IsAcknowledged = true;
                        if (!string.IsNullOrWhiteSpace(st.Rsvp))
                        {
                            item.IsRsvpSubmitted = true;
                            item.RsvpData = new AnnouncementRsvpDataDto
                            {
                                ParticipationType = st.Rsvp,
                                ActivityName = item.Title
                            };
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogDebug(ex, "Không thể áp dụng trạng thái thông báo đã lưu từ DB.");
            }
        }

        return list;
    }

    private static bool _announcementTablesEnsured = false;

    private async Task EnsureAnnouncementPersistenceTablesAsync(CancellationToken ct)
    {
        if (_announcementTablesEnsured) return;
        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_announcement_states (
                    user_id UUID NOT NULL,
                    announcement_id UUID NOT NULL,
                    is_read BOOLEAN NOT NULL DEFAULT false,
                    is_acknowledged BOOLEAN NOT NULL DEFAULT false,
                    rsvp_status VARCHAR(30) NULL,
                    rsvp_note TEXT NULL,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    PRIMARY KEY (user_id, announcement_id)
                );

                CREATE TABLE IF NOT EXISTS public.student_announcement_inquiries (
                    id UUID PRIMARY KEY,
                    announcement_id VARCHAR(100) NOT NULL,
                    user_id UUID NOT NULL,
                    payload_json TEXT NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE INDEX IF NOT EXISTS idx_sai_ann_created
                    ON public.student_announcement_inquiries (announcement_id, created_at DESC);";
            await cmd.ExecuteNonQueryAsync(ct);
            _announcementTablesEnsured = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tạo bảng lưu trạng thái & hỏi đáp thông báo.");
        }
    }

    public async Task<bool> MarkAnnouncementAsReadAsync(Guid userId, Guid announcementId, CancellationToken ct = default)
    {
        if (userId == Guid.Empty) return true;
        try
        {
            await EnsureAnnouncementPersistenceTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_announcement_states (user_id, announcement_id, is_read, updated_at)
                VALUES (@userId, @annId, true, now())
                ON CONFLICT (user_id, announcement_id)
                DO UPDATE SET is_read = true, updated_at = now();";
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);
            var pAnn = cmd.CreateParameter(); pAnn.ParameterName = "annId"; pAnn.Value = announcementId; cmd.Parameters.Add(pAnn);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lưu trạng thái đã đọc thông báo {AnnouncementId}.", announcementId);
        }
        return true;
    }

    public async Task<bool> AcknowledgeAnnouncementAsync(Guid userId, Guid announcementId, CancellationToken ct = default)
    {
        if (userId == Guid.Empty) return true;
        try
        {
            await EnsureAnnouncementPersistenceTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_announcement_states (user_id, announcement_id, is_read, is_acknowledged, updated_at)
                VALUES (@userId, @annId, true, true, now())
                ON CONFLICT (user_id, announcement_id)
                DO UPDATE SET is_read = true, is_acknowledged = true, updated_at = now();";
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);
            var pAnn = cmd.CreateParameter(); pAnn.ParameterName = "annId"; pAnn.Value = announcementId; cmd.Parameters.Add(pAnn);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lưu xác nhận đã đọc thông báo {AnnouncementId}.", announcementId);
        }
        return true;
    }

    public async Task<bool> RsvpAnnouncementAsync(Guid userId, Guid announcementId, AnnouncementRsvpInput input, CancellationToken ct = default)
    {
        if (userId == Guid.Empty) return true;
        try
        {
            await EnsureAnnouncementPersistenceTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_announcement_states (user_id, announcement_id, is_read, rsvp_status, rsvp_note, updated_at)
                VALUES (@userId, @annId, true, @status, @note, now())
                ON CONFLICT (user_id, announcement_id)
                DO UPDATE SET is_read = true, rsvp_status = EXCLUDED.rsvp_status, rsvp_note = EXCLUDED.rsvp_note, updated_at = now();";
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);
            var pAnn = cmd.CreateParameter(); pAnn.ParameterName = "annId"; pAnn.Value = announcementId; cmd.Parameters.Add(pAnn);
            var pStatus = cmd.CreateParameter(); pStatus.ParameterName = "status"; pStatus.Value = (object?)input.ParticipationType ?? "individual"; cmd.Parameters.Add(pStatus);
            var pNote = cmd.CreateParameter(); pNote.ParameterName = "note"; pNote.Value = (object?)input.Notes ?? DBNull.Value; cmd.Parameters.Add(pNote);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lưu RSVP thông báo {AnnouncementId}.", announcementId);
        }
        return true;
    }

    private static StudentNotificationPreferencesDto _notificationPreferences = new();
    private static readonly List<AnnouncementInquiryDto> _announcementInquiries = new()
    {
        new AnnouncementInquiryDto
        {
            Id = Guid.Parse("11111111-0000-0000-0000-000000000001"),
            AnnouncementId = "ann-01",
            StudentName = "Nguyễn Minh Anh",
            StudentClass = "11A1",
            Question = "Thầy cô cho em hỏi môn Tiếng Anh có phần nghe (Listening) không ạ?",
            IsAnonymous = false,
            AskedAt = "15:10 ngày 08/11/2026",
            Answer = "Chào em, bài kiểm tra Giữa kỳ I môn Tiếng Anh khối 11 có 15 phút phần nghe (Listening comprehension) ở đầu giờ nhé.",
            AnsweredBy = "Cô Hoàng Thị Thu (Tổ trưởng Ngoại ngữ)",
            AnsweredAt = "16:20 ngày 08/11/2026"
        },
        new AnnouncementInquiryDto
        {
            Id = Guid.Parse("11111111-0000-0000-0000-000000000002"),
            AnnouncementId = "ann-02",
            StudentName = "Học sinh khối 11",
            StudentClass = "Khối 11",
            Question = "Giải bóng đá mini mỗi đội được đăng ký tối đa bao nhiêu cầu thủ dự bị ạ?",
            IsAnonymous = true,
            AskedAt = "10:30 ngày 07/11/2026",
            Answer = "Chào em, mỗi đội gồm 5 cầu thủ chính thức và tối đa 5 cầu thủ dự bị nhé.",
            AnsweredBy = "Thầy Trần Hữu Dũng (Bí thư Đoàn trường)",
            AnsweredAt = "11:45 ngày 07/11/2026"
        }
    };

    private static bool _notifPrefsTableEnsured = false;

    private async Task EnsureNotificationPreferencesTableAsync(CancellationToken ct)
    {
        if (_notifPrefsTableEnsured) return;
        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_notification_preferences (
                    user_id UUID PRIMARY KEY,
                    payload_json TEXT NOT NULL,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );";
            await cmd.ExecuteNonQueryAsync(ct);
            _notifPrefsTableEnsured = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tạo bảng public.student_notification_preferences.");
        }
    }

    public async Task<StudentNotificationPreferencesDto> GetNotificationPreferencesAsync(Guid userId, CancellationToken ct = default)
    {
        if (userId == Guid.Empty) return new StudentNotificationPreferencesDto();

        try
        {
            await EnsureNotificationPreferencesTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = "SELECT payload_json FROM public.student_notification_preferences WHERE user_id = @userId LIMIT 1;";
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);

            var jsonObj = await cmd.ExecuteScalarAsync(ct);
            if (jsonObj != null && jsonObj != DBNull.Value)
            {
                var dto = JsonSerializer.Deserialize<StudentNotificationPreferencesDto>(jsonObj.ToString()!);
                if (dto != null) return dto;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể đọc cài đặt thông báo từ DB cho user {UserId}.", userId);
        }

        return new StudentNotificationPreferencesDto();
    }

    public async Task<bool> UpdateNotificationPreferencesAsync(Guid userId, UpdateNotificationPreferencesInput input, CancellationToken ct = default)
    {
        var pref = new StudentNotificationPreferencesDto
        {
            InAppPopupEnabled = input.InAppPopupEnabled,
            InAppSoundEnabled = input.InAppSoundEnabled,
            EmailNotificationEnabled = input.EmailNotificationEnabled,
            EmailDigestFrequency = string.IsNullOrWhiteSpace(input.EmailDigestFrequency) ? "instant_urgent" : input.EmailDigestFrequency,
            SmsNotificationEnabled = input.SmsNotificationEnabled,
            ZaloNotificationEnabled = input.ZaloNotificationEnabled,
            SubscribeExams = input.SubscribeExams,
            SubscribeGrades = input.SubscribeGrades,
            SubscribeAttendance = input.SubscribeAttendance,
            SubscribeFees = input.SubscribeFees,
            SubscribeActivities = input.SubscribeActivities,
            QuietHoursEnabled = input.QuietHoursEnabled,
            QuietHoursStart = string.IsNullOrWhiteSpace(input.QuietHoursStart) ? "22:00" : input.QuietHoursStart,
            QuietHoursEnd = string.IsNullOrWhiteSpace(input.QuietHoursEnd) ? "06:00" : input.QuietHoursEnd
        };

        await EnsureNotificationPreferencesTableAsync(ct);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
            INSERT INTO public.student_notification_preferences (user_id, payload_json, updated_at)
            VALUES (@userId, @payload, now())
            ON CONFLICT (user_id) DO UPDATE SET payload_json = EXCLUDED.payload_json, updated_at = now();";
        var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);
        var pPayload = cmd.CreateParameter(); pPayload.ParameterName = "payload"; pPayload.Value = JsonSerializer.Serialize(pref); cmd.Parameters.Add(pPayload);
        await cmd.ExecuteNonQueryAsync(ct);
        return true;
    }

    public async Task<List<AnnouncementInquiryDto>> GetAnnouncementInquiriesAsync(string announcementId, CancellationToken ct = default)
    {
        var merged = new Dictionary<Guid, AnnouncementInquiryDto>();

        try
        {
            await EnsureAnnouncementPersistenceTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT payload_json
                FROM public.student_announcement_inquiries
                WHERE announcement_id = @annId
                ORDER BY created_at DESC;";
            var pAnn = cmd.CreateParameter(); pAnn.ParameterName = "annId"; pAnn.Value = announcementId; cmd.Parameters.Add(pAnn);

            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var dto = JsonSerializer.Deserialize<AnnouncementInquiryDto>(rdr.GetString(0));
                if (dto != null) merged[dto.Id] = dto;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tải câu hỏi thông báo từ DB.");
        }

        foreach (var seed in _announcementInquiries.Where(q => q.AnnouncementId == announcementId))
        {
            if (!merged.ContainsKey(seed.Id)) merged[seed.Id] = seed;
        }

        return merged.Values.ToList();
    }

    public async Task<AnnouncementInquiryDto> CreateAnnouncementInquiryAsync(Guid userId, string announcementId, CreateAnnouncementInquiryInput input, CancellationToken ct = default)
    {
        var profile = await GetProfileAsync(userId, ct);
        var inquiry = new AnnouncementInquiryDto
        {
            Id = Guid.NewGuid(),
            AnnouncementId = announcementId,
            StudentName = input.IsAnonymous ? "Học sinh ẩn danh" : (profile?.FullName ?? "Nguyễn Minh Anh"),
            StudentClass = profile?.ClassName ?? "11A1",
            Question = input.Question,
            IsAnonymous = input.IsAnonymous,
            AskedAt = DateTime.Now.ToString("HH:mm") + " ngày " + DateTime.Now.ToString("dd/MM/yyyy")
        };

        try
        {
            await EnsureAnnouncementPersistenceTablesAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_announcement_inquiries (id, announcement_id, user_id, payload_json, created_at)
                VALUES (@id, @annId, @userId, @payload, now());";
            var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = inquiry.Id; cmd.Parameters.Add(pId);
            var pAnn = cmd.CreateParameter(); pAnn.ParameterName = "annId"; pAnn.Value = announcementId; cmd.Parameters.Add(pAnn);
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);
            var pPayload = cmd.CreateParameter(); pPayload.ParameterName = "payload"; pPayload.Value = JsonSerializer.Serialize(inquiry); cmd.Parameters.Add(pPayload);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lưu câu hỏi thông báo vào DB.");
        }

        return inquiry;
    }

    public Task<StudentFeeSummaryDto> GetFeesAsync(Guid userId, CancellationToken ct = default)
    {
        return GetFeesAsync(userId, null, null, ct);
    }

    public async Task<StudentFeeSummaryDto> GetFeesAsync(Guid userId, string? academicYear, string? semester, CancellationToken ct = default)
    {
        var targetYear = string.IsNullOrWhiteSpace(academicYear) ? "2025 – 2026" : academicYear.Trim();
        var targetSemester = string.IsNullOrWhiteSpace(semester) ? "Học kỳ I" : semester.Trim();

        try
        {
            // Đảm bảo dữ liệu các khoản thu học đường đã được tạo trong Database
            await StudentFeeDataSeeder.SeedAsync(_dbContext, userId, ct);

            // Truy vấn công nợ học sinh theo Năm học & Học kỳ
            var query = _dbContext.StudentFeeRecords.AsNoTracking()
                .Where(r => r.StudentId == userId && r.AcademicYear == targetYear);

            if (!targetSemester.Equals("Cả năm", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(r => r.Semester == targetSemester);
            }

            var records = await query.OrderBy(r => r.DueDate).ToListAsync(ct);

            // Tính toán động các chỉ số KPI tài chính
            var totalPayable = records.Sum(r => r.FinalAmount);
            var totalPaid = records.Where(r => r.Status == "paid").Sum(r => r.PaidAmount);
            var remainingBalance = records.Where(r => r.Status == "unpaid").Sum(r => r.RemainingAmount);

            var viCulture = new System.Globalization.CultureInfo("vi-VN");

            var feeItems = records.Select(r => new StudentFeeItemDto
            {
                Id = r.Id,
                Title = r.Title,
                Category = r.Category,
                AcademicYear = r.AcademicYear,
                Semester = r.Semester,
                Amount = r.OriginalAmount,
                Discount = r.DiscountAmount,
                DiscountReason = r.DiscountReason,
                FinalAmount = r.FinalAmount,
                PaidAmount = r.PaidAmount,
                RemainingAmount = r.RemainingAmount,
                AmountFormatted = r.FinalAmount.ToString("N0", viCulture) + "đ",
                DueDate = r.DueDate,
                DueDateFormatted = r.DueDate.ToString("dd/MM/yyyy"),
                Status = r.Status,
                StatusTextVi = r.StatusTextVi,
                ReceiptCode = r.ReceiptCode,
                PaidAt = r.PaidAt,
                PaidAtFormatted = r.PaidAt?.ToString("dd/MM/yyyy – HH:mm"),
                Description = r.Description
            }).ToList();

            return new StudentFeeSummaryDto
            {
                AcademicYear = targetYear,
                Semester = targetSemester,
                TotalPayable = totalPayable,
                TotalPaid = totalPaid,
                RemainingBalance = remainingBalance,
                TotalPayableFormatted = totalPayable.ToString("N0", viCulture) + "đ",
                TotalPaidFormatted = totalPaid.ToString("N0", viCulture) + "đ",
                RemainingBalanceFormatted = remainingBalance.ToString("N0", viCulture) + "đ",
                FeeItems = feeItems
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Lỗi truy vấn dữ liệu khoản thu từ CSDL cho học sinh {UserId}", userId);

            // Fallback an toàn nếu có sự cố kết nối CSDL Supabase
            return new StudentFeeSummaryDto
            {
                AcademicYear = targetYear,
                Semester = targetSemester,
                TotalPayable = 1200000,
                TotalPaid = 850000,
                RemainingBalance = 350000,
                TotalPayableFormatted = "1.200.000đ",
                TotalPaidFormatted = "850.000đ",
                RemainingBalanceFormatted = "350.000đ",
                FeeItems = new List<StudentFeeItemDto>
                {
                    new()
                    {
                        Id = Guid.Parse("fee00001-0000-0000-0000-000000000001"),
                        Title = "Bảo hiểm y tế",
                        Category = "insurance",
                        AcademicYear = "2025 – 2026",
                        Semester = "Học kỳ I",
                        Amount = 850000,
                        Discount = 0,
                        FinalAmount = 850000,
                        PaidAmount = 850000,
                        RemainingAmount = 0,
                        AmountFormatted = "850.000đ",
                        DueDate = new DateTime(2025, 10, 15),
                        DueDateFormatted = "15/10/2025",
                        Status = "paid",
                        StatusTextVi = "Đã thanh toán",
                        ReceiptCode = "BL-2025-10-8542",
                        PaidAt = new DateTime(2025, 10, 14, 9, 30, 0),
                        PaidAtFormatted = "14/10/2025 – 09:30",
                        Description = "Bảo hiểm y tế học sinh bắt buộc 12 tháng năm học 2025 – 2026 theo quy định của BHXH Việt Nam."
                    },
                    new()
                    {
                        Id = Guid.Parse("fee00002-0000-0000-0000-000000000002"),
                        Title = "Khoản dịch vụ theo quy định",
                        Category = "service",
                        AcademicYear = "2025 – 2026",
                        Semester = "Học kỳ I",
                        Amount = 350000,
                        Discount = 0,
                        FinalAmount = 350000,
                        PaidAmount = 0,
                        RemainingAmount = 350000,
                        AmountFormatted = "350.000đ",
                        DueDate = new DateTime(2025, 11, 20),
                        DueDateFormatted = "20/11/2025",
                        Status = "unpaid",
                        StatusTextVi = "Chưa thanh toán",
                        Description = "Học phẩm kiểm tra định kỳ, ứng dụng sổ liên lạc điện tử SOMS và vệ sinh môi trường học đường HKI."
                    },
                    new()
                    {
                        Id = Guid.Parse("fee00003-0000-0000-0000-000000000003"),
                        Title = "Hoạt động trải nghiệm, hướng nghiệp",
                        Category = "activity",
                        AcademicYear = "2025 – 2026",
                        Semester = "Học kỳ I",
                        Amount = 200000,
                        Discount = 0,
                        FinalAmount = 200000,
                        PaidAmount = 0,
                        RemainingAmount = 200000,
                        AmountFormatted = "200.000đ",
                        DueDate = new DateTime(2025, 11, 30),
                        DueDateFormatted = "30/11/2025",
                        Status = "pending",
                        StatusTextVi = "Chưa đến hạn",
                        Description = "Kinh phí tổ chức chương trình trải nghiệm thực tế và tư vấn hướng nghiệp Khối 11 tại Trung tâm Khởi nghiệp."
                    }
                }
            };
        }
    }

    public async Task<ElectronicReceiptDto?> GetReceiptDetailAsync(Guid userId, string receiptCode, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(receiptCode)) return null;

        var cleanCode = receiptCode.Trim();
        var viCulture = new System.Globalization.CultureInfo("vi-VN");

        try
        {
            var receipt = await _dbContext.ElectronicReceipts.AsNoTracking()
                .FirstOrDefaultAsync(r => r.ReceiptCode == cleanCode, ct);

            if (receipt == null) return null;

            return new ElectronicReceiptDto
            {
                Id = receipt.Id,
                ReceiptCode = receipt.ReceiptCode,
                FormNumber = receipt.FormNumber,
                SerialNumber = receipt.SerialNumber,
                StudentName = receipt.StudentName,
                StudentCode = receipt.StudentCode,
                ClassName = receipt.ClassName,
                SchoolName = receipt.SchoolName,
                SchoolTaxCode = receipt.SchoolTaxCode,
                FeeTitle = receipt.FeeItemsJson.Contains("title") ? "Khoản thu học đường đã xác nhận" : receipt.ReceiptCode,
                TotalAmount = receipt.TotalAmount,
                TotalAmountFormatted = receipt.TotalAmount.ToString("N0", viCulture) + "đ",
                TotalAmountInWords = receipt.TotalAmountInWords,
                PaymentMethod = receipt.PaymentMethod,
                IssuedAt = receipt.IssuedAt,
                IssuedAtFormatted = receipt.IssuedAt.ToString("dd/MM/yyyy – HH:mm"),
                IsDigitallySigned = receipt.IsDigitallySigned,
                SignerName = receipt.SignerName ?? _paymentSettings.SignerName,
                VerificationQrUrl = receipt.VerificationQrUrl,
                PdfUrl = receipt.PdfUrl
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Lỗi truy vấn biên lai điện tử {ReceiptCode}", receiptCode);
            return null;
        }
    }

    public async Task<CreatePaymentResponseDto> CreatePaymentAsync(Guid userId, CreatePaymentRequestDto request, CancellationToken ct = default)
    {
        await StudentFeeDataSeeder.SeedAsync(_dbContext, userId, ct);

        // Lấy danh sách các khoản nợ cần thanh toán
        var feeQuery = _dbContext.StudentFeeRecords.Where(r => r.StudentId == userId);
        if (request.FeeIds != null && request.FeeIds.Count > 0)
        {
            feeQuery = feeQuery.Where(r => request.FeeIds.Contains(r.Id));
        }
        else
        {
            feeQuery = feeQuery.Where(r => r.Status != "paid");
        }

        var feeRecords = await feeQuery.ToListAsync(ct);
        if (feeRecords.Count == 0)
        {
            // Fallback: nếu không tìm thấy record cụ thể, lấy bản ghi chưa thanh toán đầu tiên
            feeRecords = await _dbContext.StudentFeeRecords
                .Where(r => r.StudentId == userId && r.Status != "paid")
                .ToListAsync(ct);
        }

        decimal totalAmount = feeRecords.Count > 0
            ? feeRecords.Sum(r => r.RemainingAmount > 0 ? r.RemainingAmount : r.FinalAmount)
            : 350000;

        if (totalAmount <= 0) totalAmount = 350000;

        // Sinh mã đơn hàng số nguyên 6-8 chữ số độc nhất cho VietQR Napas / PayOS
        long orderCode = (DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() % 9000000) + 1000000;
        var txnCode = $"TXN-{DateTime.UtcNow:yyyyMMdd}-{new Random().Next(1000, 9999)}";
        var transferContent = $"SOMS{orderCode}";
        var createdAt = DateTime.UtcNow;
        var expiresAt = createdAt.AddMinutes(_paymentSettings.PaymentExpiryMinutes);

        // Cấu hình tài khoản ngân hàng mặc định từ PaymentSettings
        var bankName = _paymentSettings.BankName;
        var bankBin = _paymentSettings.BankBin;
        var bankAccount = _paymentSettings.BankAccount;
        var accountName = _paymentSettings.AccountName;
        var provider = "vietqr";
        string? checkoutUrl = null;
        string? providerTransactionId = null;

        // Lấy tên học sinh để hiển thị tên chủ tài khoản theo định dạng: Tên học sinh - Tên trường - Mã code tự động
        var (studentNameForPay, _, _, _) = await GetStudentIdentityForFeeAsync(userId, ct);
        const string displaySchoolName = "THPT Chuyên “Học Lại”";
        var displayAccountName = $"{studentNameForPay} - {displaySchoolName} - {transferContent}";

        // Chuẩn URL VietQR Napas 24/7 mặc định (fallback)
        var encodedAccountName = Uri.EscapeDataString(displayAccountName);
        var qrCodeUrl = $"https://img.vietqr.io/image/{bankBin}-{bankAccount}-qr_only.png?amount={Convert.ToInt64(totalAmount)}&addInfo={Uri.EscapeDataString(transferContent)}&accountName={encodedAccountName}";
        var qrCardUrl = $"https://img.vietqr.io/image/{bankBin}-{bankAccount}-compact2.png?amount={Convert.ToInt64(totalAmount)}&addInfo={Uri.EscapeDataString(transferContent)}&accountName={encodedAccountName}";

        // Ưu tiên gọi PayOS thật nếu đã cấu hình PayOS ClientId / ApiKey / ChecksumKey
        if (_payOsClient != null && _payOsClient.IsConfigured)
        {
            var payOsResult = await _payOsClient.CreatePaymentLinkAsync(
                orderCode,
                Convert.ToInt64(totalAmount),
                transferContent,
                expiresAt,
                ct);

            if (payOsResult != null)
            {
                provider = "payos";
                providerTransactionId = payOsResult.PaymentLinkId;
                checkoutUrl = payOsResult.CheckoutUrl;

                if (!string.IsNullOrWhiteSpace(payOsResult.Bin)) bankBin = payOsResult.Bin;
                if (!string.IsNullOrWhiteSpace(payOsResult.AccountNumber)) bankAccount = payOsResult.AccountNumber;
                if (!string.IsNullOrWhiteSpace(payOsResult.Description)) transferContent = payOsResult.Description;
                bankName = _payOsClient.ResolveBankName(bankBin, bankName);

                displayAccountName = $"{studentNameForPay} - {displaySchoolName} - {transferContent}";
                var payOsEncodedName = Uri.EscapeDataString(displayAccountName);
                qrCodeUrl = !string.IsNullOrWhiteSpace(payOsResult.QrCode)
                    ? $"https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=10&data={Uri.EscapeDataString(payOsResult.QrCode)}"
                    : $"https://img.vietqr.io/image/{bankBin}-{bankAccount}-qr_only.png?amount={payOsResult.Amount}&addInfo={Uri.EscapeDataString(transferContent)}&accountName={payOsEncodedName}";
                qrCardUrl = $"https://img.vietqr.io/image/{bankBin}-{bankAccount}-compact2.png?amount={payOsResult.Amount}&addInfo={Uri.EscapeDataString(transferContent)}&accountName={payOsEncodedName}";
            }
        }

        accountName = displayAccountName;

        var feeRecordIds = feeRecords.Select(f => f.Id).ToList();

        var txn = new PaymentTransaction
        {
            Id = Guid.NewGuid(),
            TransactionCode = txnCode,
            OrderCode = orderCode,
            StudentId = userId,
            StudentFeeRecordId = feeRecordIds.Count == 1 ? feeRecordIds[0] : null,
            FeeRecordIdsJson = JsonSerializer.Serialize(feeRecordIds),
            Amount = totalAmount,
            PaymentMethod = request.PaymentMethod ?? "vietqr",
            Status = "pending",
            Provider = provider,
            ProviderTransactionId = providerTransactionId,
            BankAccount = bankAccount,
            BankName = bankName,
            TransferContent = transferContent,
            QrCodeUrl = qrCodeUrl,
            CreatedAt = createdAt
        };

        await _dbContext.PaymentTransactions.AddAsync(txn, ct);
        await _dbContext.SaveChangesAsync(ct);

        var viCulture = new System.Globalization.CultureInfo("vi-VN");

        return new CreatePaymentResponseDto
        {
            TransactionId = txn.Id,
            TransactionCode = txn.TransactionCode,
            OrderCode = txn.OrderCode,
            Amount = totalAmount,
            AmountFormatted = totalAmount.ToString("N0", viCulture) + "đ",
            BankName = bankName,
            BankBin = bankBin,
            BankAccount = bankAccount,
            AccountName = accountName,
            TransferContent = transferContent,
            QrCodeUrl = qrCodeUrl,
            QrCardUrl = qrCardUrl,
            CheckoutUrl = checkoutUrl,
            Provider = provider,
            FeeTitles = feeRecords.Select(f => f.Title).ToList(),
            CreatedAt = txn.CreatedAt,
            ExpiresAt = expiresAt
        };
    }

    public async Task<PaymentStatusResponseDto?> GetPaymentStatusAsync(Guid userId, Guid transactionId, CancellationToken ct = default)
    {
        var txn = await _dbContext.PaymentTransactions.AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == transactionId && t.StudentId == userId, ct);

        if (txn == null) return null;

        // Nếu giao dịch đang chờ và sử dụng PayOS -> chủ động đồng bộ trạng thái thật từ PayOS
        // (giúp tự động gạch nợ ngay cả khi chạy localhost không có webhook public)
        if (txn.Status == "pending" &&
            string.Equals(txn.Provider, "payos", StringComparison.OrdinalIgnoreCase) &&
            _payOsClient != null &&
            _payOsClient.IsConfigured)
        {
            var payOsInfo = await _payOsClient.GetPaymentInfoAsync(txn.OrderCode, ct);
            if (payOsInfo != null)
            {
                if (string.Equals(payOsInfo.Status, "PAID", StringComparison.OrdinalIgnoreCase))
                {
                    await ProcessPaymentWebhookAsync(new PaymentWebhookDto
                    {
                        OrderCode = payOsInfo.OrderCode,
                        Amount = payOsInfo.AmountPaid > 0 ? payOsInfo.AmountPaid : txn.Amount,
                        Description = payOsInfo.Description ?? txn.TransferContent,
                        Reference = payOsInfo.Reference ?? $"PAYOS-{payOsInfo.OrderCode}"
                    }, ct);

                    txn = await _dbContext.PaymentTransactions.AsNoTracking()
                        .FirstOrDefaultAsync(t => t.Id == transactionId && t.StudentId == userId, ct) ?? txn;
                }
                else if (string.Equals(payOsInfo.Status, "CANCELLED", StringComparison.OrdinalIgnoreCase) ||
                         string.Equals(payOsInfo.Status, "EXPIRED", StringComparison.OrdinalIgnoreCase))
                {
                    var tracked = await _dbContext.PaymentTransactions
                        .FirstOrDefaultAsync(t => t.Id == transactionId, ct);
                    if (tracked != null && tracked.Status == "pending")
                    {
                        tracked.Status = payOsInfo.Status.ToLowerInvariant();
                        tracked.UpdatedAt = DateTime.UtcNow;
                        await _dbContext.SaveChangesAsync(ct);
                        txn = tracked;
                    }
                }
            }
        }

        string? receiptCode = null;
        if (txn.Status == "completed")
        {
            var receipt = await _dbContext.ElectronicReceipts.AsNoTracking()
                .FirstOrDefaultAsync(r => r.PaymentTransactionId == txn.Id || r.StudentId == userId, ct);
            receiptCode = receipt?.ReceiptCode;
        }

        var effectiveStatus = txn.Status;
        if (effectiveStatus == "pending" && txn.CreatedAt.AddMinutes(_paymentSettings.PaymentExpiryMinutes) < DateTime.UtcNow)
        {
            effectiveStatus = "expired";
        }

        var statusText = effectiveStatus switch
        {
            "completed" => "Thanh toán thành công",
            "expired" => "Phiên thanh toán đã hết hạn",
            "failed" => "Giao dịch thất bại",
            "cancelled" => "Đã hủy",
            _ => "Chờ thanh toán"
        };

        return new PaymentStatusResponseDto
        {
            TransactionId = txn.Id,
            TransactionCode = txn.TransactionCode,
            OrderCode = txn.OrderCode,
            Status = effectiveStatus,
            StatusTextVi = statusText,
            Amount = txn.Amount,
            ReceiptCode = receiptCode,
            PaidAt = txn.PaidAt,
            PaidAtFormatted = txn.PaidAt?.ToString("dd/MM/yyyy – HH:mm")
        };
    }

    public async Task<bool> ProcessPaymentWebhookAsync(PaymentWebhookDto webhook, CancellationToken ct = default)
    {
        // 1. Tìm transaction theo OrderCode hoặc cú pháp SOMS trong Description
        PaymentTransaction? txn = null;
        if (webhook.OrderCode > 0)
        {
            txn = await _dbContext.PaymentTransactions.FirstOrDefaultAsync(t => t.OrderCode == webhook.OrderCode, ct);
        }

        if (txn == null && !string.IsNullOrWhiteSpace(webhook.Description))
        {
            var match = System.Text.RegularExpressions.Regex.Match(webhook.Description, @"SOMS(\d+)", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
            if (match.Success && long.TryParse(match.Groups[1].Value, out var parsedOrderCode))
            {
                txn = await _dbContext.PaymentTransactions.FirstOrDefaultAsync(t => t.OrderCode == parsedOrderCode, ct);
            }
        }

        if (txn == null)
        {
            _logger.LogWarning("Webhook thanh toán: Không tìm thấy giao dịch với OrderCode {OrderCode} hoặc Description '{Desc}'", webhook.OrderCode, webhook.Description);
            return false;
        }

        // Idempotency: nếu đã hoàn thành rồi thì bỏ qua
        if (txn.Status == "completed")
        {
            return true;
        }

        // Kiểm tra hết hạn phiên thanh toán
        if (txn.Status == "expired" || txn.CreatedAt.AddMinutes(_paymentSettings.PaymentExpiryMinutes) < DateTime.UtcNow)
        {
            txn.Status = "expired";
            txn.UpdatedAt = DateTime.UtcNow;
            await _dbContext.SaveChangesAsync(ct);
            _logger.LogWarning("Webhook thanh toán: Giao dịch {TxnCode} đã hết hạn.", txn.TransactionCode);
            return false;
        }

        // Kiểm tra số tiền thực nhận phải khớp hoặc lớn hơn số tiền giao dịch
        if (webhook.Amount > 0 && webhook.Amount < txn.Amount)
        {
            _logger.LogWarning("Webhook thanh toán: Số tiền nhận ({Paid}) nhỏ hơn số tiền yêu cầu ({Expected}) cho giao dịch {TxnCode}.",
                webhook.Amount, txn.Amount, txn.TransactionCode);
            return false;
        }

        // 2. Cập nhật transaction
        txn.Status = "completed";
        txn.PaidAt = DateTime.UtcNow;
        txn.ProviderTransactionId = webhook.Reference ?? $"REF{DateTime.UtcNow:yyyyMMddHHmmss}";
        txn.UpdatedAt = DateTime.UtcNow;

        // 3. Gạch nợ các khoản thu tương ứng
        List<Guid> feeIds = new();
        if (!string.IsNullOrWhiteSpace(txn.FeeRecordIdsJson))
        {
            try
            {
                feeIds = JsonSerializer.Deserialize<List<Guid>>(txn.FeeRecordIdsJson) ?? new();
            }
            catch {}
        }
        else if (txn.StudentFeeRecordId.HasValue)
        {
            feeIds.Add(txn.StudentFeeRecordId.Value);
        }

        var feeRecords = feeIds.Count > 0
            ? await _dbContext.StudentFeeRecords.Where(r => feeIds.Contains(r.Id)).ToListAsync(ct)
            : await _dbContext.StudentFeeRecords.Where(r => r.StudentId == txn.StudentId && r.Status != "paid").ToListAsync(ct);

        var receiptCode = $"BL-{DateTime.UtcNow:yyyy-MM}-{new Random().Next(1000, 9999)}";
        var viCulture = new System.Globalization.CultureInfo("vi-VN");

        foreach (var fee in feeRecords)
        {
            fee.Status = "paid";
            fee.StatusTextVi = "Đã thanh toán";
            fee.PaidAmount = fee.FinalAmount;
            fee.RemainingAmount = 0;
            fee.PaidAt = DateTime.UtcNow;
            fee.PaymentMethod = "vietqr";
            fee.ReceiptCode = receiptCode;
            fee.UpdatedAt = DateTime.UtcNow;
        }

        // 4. Tự động phát hành Biên lai điện tử
        var (studentName, studentCode, className, schoolName) = await GetStudentIdentityForFeeAsync(txn.StudentId, ct);

        var feeItemsJson = JsonSerializer.Serialize(feeRecords.Select(f => new
        {
            title = f.Title,
            amount = f.FinalAmount
        }));

        var receipt = new ElectronicReceipt
        {
            Id = Guid.NewGuid(),
            ReceiptCode = receiptCode,
            FormNumber = "01GTTT0/001",
            SerialNumber = $"SOMS/{DateTime.UtcNow:yy}E",
            StudentId = txn.StudentId,
            StudentName = studentName,
            StudentCode = studentCode,
            ClassName = className,
            SchoolName = schoolName,
            SchoolTaxCode = _paymentSettings.SchoolTaxCode,
            FeeItemsJson = feeItemsJson,
            TotalAmount = txn.Amount,
            TotalAmountInWords = $"{txn.Amount.ToString("N0", viCulture)} đồng chẵn",
            PaymentMethod = "Chuyển khoản QR Napas 24/7 (Vietcombank)",
            PaymentTransactionId = txn.Id,
            IssuedAt = DateTime.UtcNow,
            IsDigitallySigned = true,
            SignerName = _paymentSettings.SignerName,
            VerificationQrUrl = $"https://soms.edu.vn/verify/{receiptCode}",
            CreatedAt = DateTime.UtcNow
        };

        await _dbContext.ElectronicReceipts.AddAsync(receipt, ct);
        await _dbContext.SaveChangesAsync(ct);

        _logger.LogInformation("Webhook gạch nợ thành công cho giao dịch {TxnCode}, phát hành biên lai {ReceiptCode}", txn.TransactionCode, receiptCode);
        return true;
    }

    public async Task<string> GenerateReceiptPrintHtmlAsync(Guid userId, string receiptCode, CancellationToken ct = default)
    {
        await StudentFeeDataSeeder.SeedAsync(_dbContext, userId, ct);

        var cleanCode = (receiptCode ?? string.Empty).Trim();
        var viCulture = new System.Globalization.CultureInfo("vi-VN");

        var receipt = await _dbContext.ElectronicReceipts.AsNoTracking()
            .FirstOrDefaultAsync(r => r.ReceiptCode == cleanCode, ct);

        if (receipt == null)
        {
            var (studentName, studentCode, className, schoolName) = await GetStudentIdentityForFeeAsync(userId, ct);

            // Fallback sample receipt
            receipt = new ElectronicReceipt
            {
                Id = Guid.NewGuid(),
                ReceiptCode = cleanCode.Length > 0 ? cleanCode : "BL-2025-10-8542",
                FormNumber = "01GTTT0/001",
                SerialNumber = $"SOMS/{DateTime.UtcNow:yy}E",
                StudentId = userId,
                StudentName = studentName,
                StudentCode = studentCode,
                ClassName = className,
                SchoolName = schoolName.ToUpperInvariant(),
                SchoolTaxCode = _paymentSettings.SchoolTaxCode,
                FeeItemsJson = "[{\"title\":\"Bảo hiểm y tế học sinh bắt buộc\",\"amount\":850000}]",
                TotalAmount = 850000,
                TotalAmountInWords = "Tám trăm năm mươi nghìn đồng chẵn",
                PaymentMethod = "Chuyển khoản trực tuyến VietQR Napas 24/7",
                IssuedAt = DateTime.UtcNow,
                IsDigitallySigned = true,
                SignerName = _paymentSettings.SignerName,
                VerificationQrUrl = $"https://soms.edu.vn/verify/{cleanCode}"
            };
        }

        // Parse items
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
                    itemsHtml.Append($@"
                    <tr>
                        <td style=""text-align: center;"">{index++}</td>
                        <td><strong>{title}</strong></td>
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

        var html = $@"<!DOCTYPE html>
<html lang=""vi"">
<head>
    <meta charset=""UTF-8"">
    <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
    <title>Biên lai điện tử {receipt.ReceiptCode} – {receipt.StudentName}</title>
    <style>
        * {{ box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }}
        body {{ background-color: #f1f5f9; color: #1e293b; padding: 24px; font-size: 14px; line-height: 1.5; }}
        .actions-bar {{ max-width: 800px; margin: 0 auto 16px auto; display: flex; justify-content: space-between; align-items: center; background: white; padding: 12px 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }}
        .btn {{ display: inline-flex; align-items: center; gap: 8px; padding: 8px 18px; border-radius: 6px; font-weight: 600; cursor: pointer; border: none; font-size: 14px; transition: all 0.2s; }}
        .btn-primary {{ background: #2563eb; color: white; }}
        .btn-primary:hover {{ background: #1d4ed8; }}
        .btn-secondary {{ background: #e2e8f0; color: #334155; }}
        .btn-secondary:hover {{ background: #cbd5e1; }}
        .receipt-card {{ max-width: 800px; margin: 0 auto; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; position: relative; }}
        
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
        .receipt-meta span {{ margin: 0 10px; font-weight: 600; }}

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
        
        .digital-stamp {{ display: inline-flex; flex-direction: column; align-items: center; border: 2px solid #dc2626; padding: 8px 14px; border-radius: 8px; color: #dc2626; text-transform: uppercase; font-weight: 800; font-size: 11px; background: rgba(254, 242, 242, 0.6); position: relative; box-shadow: 0 0 0 2px rgba(220, 38, 38, 0.2); transform: rotate(-3deg); margin: 10px 0; }}
        .digital-stamp svg {{ width: 22px; height: 22px; fill: #dc2626; margin-bottom: 2px; }}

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
            <code style=""background: #e2e8f0; padding: 3px 8px; border-radius: 4px; font-weight: 700;"">{receipt.ReceiptCode}</code>
        </div>
        <div style=""display: flex; gap: 10px;"">
            <button class=""btn btn-primary"" onclick=""window.print()"">
                🖨️ In biên lai / Lưu PDF
            </button>
            <button class=""btn btn-secondary"" onclick=""window.close()"">
                ✕ Đóng
            </button>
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
                <div><strong>Số biên lai (No.):</strong> <span style=""color: #dc2626; font-weight: 700;"">{receipt.ReceiptCode}</span></div>
            </div>
        </div>

        <div class=""title-section"">
            <h1 class=""receipt-title"">BIÊN LAI ĐIỆN TỬ THU HỌC PHÍ VÀ LỆ PHÍ</h1>
            <div class=""receipt-subtitle"">(Bản thể hiện điện tử theo Thông tư 78/2021/TT-BTC & Nghị định 123/2020/NĐ-CP của Bộ Tài chính)</div>
            <div class=""receipt-meta"">
                Ngày phát hành: <span>{receipt.IssuedAt.ToString("dd/MM/yyyy HH:mm:ss")}</span>
            </div>
        </div>

        <div class=""info-section"">
            <div class=""info-grid"">
                <div class=""info-item""><span class=""label"">Họ và tên học sinh:</span> <strong>{receipt.StudentName}</strong></div>
                <div class=""info-item""><span class=""label"">Mã định danh học sinh:</span> <strong>{receipt.StudentCode}</strong></div>
                <div class=""info-item""><span class=""label"">Lớp học:</span> <strong>{receipt.ClassName}</strong></div>
                <div class=""info-item""><span class=""label"">Năm học:</span> <strong>2025 – 2026 (Học kỳ I)</strong></div>
                <div class=""info-item"" style=""grid-column: span 2;""><span class=""label"">Phương thức nộp:</span> <strong>{receipt.PaymentMethod}</strong></div>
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
            <tbody>
                {itemsHtml}
            </tbody>
        </table>

        <div class=""total-section"">
            <div class=""total-row"">
                <span>Tổng số tiền thực nộp:</span>
                <strong>{receipt.TotalAmount.ToString("N0", viCulture)} VNĐ</strong>
            </div>
            <div class=""amount-in-words"">
                Số tiền viết bằng chữ: <strong>{receipt.TotalAmountInWords}</strong>
            </div>
        </div>

        <div class=""signatures-grid"">
            <div class=""sig-block"">
                <div class=""sig-title"">Người nộp tiền</div>
                <div class=""sig-sub"">(Học sinh / Phụ huynh xác nhận)</div>
                <div style=""height: 60px;""></div>
                <div style=""font-weight: 600;"">{receipt.StudentName}</div>
            </div>
            <div class=""sig-block"">
                <div class=""sig-title"">Người thu tiền / Đại diện nhà trường</div>
                <div class=""sig-sub"">(Ký bằng chữ ký số hợp chuẩn)</div>
                <div class=""digital-stamp"">
                    <svg viewBox=""0 0 24 24""><path d=""M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z""/></svg>
                    <div>ĐÃ KÝ ĐIỆN TỬ BỞI</div>
                    <div style=""font-size: 10px; color: #991b1b;"">TRƯỜNG THPT CHUYÊN “HỌC LẠI”</div>
                    <div style=""font-size: 9px; font-weight: normal; margin-top: 2px;"">Ngày ký: {receipt.IssuedAt.ToString("dd/MM/yyyy HH:mm:ss")}</div>
                </div>
                <div style=""font-weight: 600; margin-top: 6px;"">{receipt.SignerName}</div>
            </div>
        </div>

        <div class=""footer-note"">
            <div>
                <div>Biên lai được lưu trữ và có giá trị pháp lý theo Nghị định 123/2020/NĐ-CP.</div>
                <div>Tra cứu hóa đơn điện tử trường học tại: <strong>https://soms.edu.vn/tra-cuu</strong></div>
            </div>
            <div class=""qr-verify"">
                <div style=""text-align: right; font-size: 11px;"">
                    Quét mã tra cứu<br>gốc từ Tổng cục Thuế
                </div>
                <img src=""{verificationQr}"" alt=""QR xác thực"">
            </div>
        </div>
    </div>
</body>
</html>";

        return html;
    }

    public async Task<List<StudentFeeExemptionRequestDto>> GetFeeExemptionsAsync(Guid userId, CancellationToken ct = default)
    {
        await StudentFeeDataSeeder.SeedAsync(_dbContext, userId, ct);

        var viCulture = new System.Globalization.CultureInfo("vi-VN");
        var requests = await _dbContext.StudentFeeExemptionRequests.AsNoTracking()
            .Where(r => r.StudentId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync(ct);

        return requests.Select(r => new StudentFeeExemptionRequestDto
        {
            Id = r.Id,
            StudentId = r.StudentId,
            StudentName = r.StudentName,
            StudentCode = r.StudentCode,
            ClassName = r.ClassName,
            AcademicYear = r.AcademicYear,
            Semester = r.Semester,
            CategoryCode = r.CategoryCode,
            PolicyType = r.PolicyType,
            PolicyTypeName = r.PolicyTypeName,
            DiscountPercentage = r.DiscountPercentage,
            Reason = r.Reason,
            AttachmentUrl = r.AttachmentUrl,
            AttachmentFileName = r.AttachmentFileName,
            Status = r.Status,
            StatusTextVi = r.StatusTextVi,
            ReviewedBy = r.ReviewedBy,
            ReviewedAt = r.ReviewedAt,
            ReviewedAtFormatted = r.ReviewedAt?.ToString("dd/MM/yyyy – HH:mm"),
            ReviewNotes = r.ReviewNotes,
            ApprovedDiscountAmount = r.ApprovedDiscountAmount,
            ApprovedDiscountAmountFormatted = r.ApprovedDiscountAmount.ToString("N0", viCulture) + "đ",
            CreatedAt = r.CreatedAt,
            CreatedAtFormatted = r.CreatedAt.ToString("dd/MM/yyyy – HH:mm")
        }).ToList();
    }

    private async Task<(string StudentName, string StudentCode, string ClassName, string SchoolName)> GetStudentIdentityForFeeAsync(Guid userId, CancellationToken ct)
    {
        try
        {
            var profile = await GetProfileAsync(userId, ct);
            if (profile != null)
            {
                return (
                    string.IsNullOrWhiteSpace(profile.FullName) ? "Nguyễn Minh Anh" : profile.FullName,
                    string.IsNullOrWhiteSpace(profile.StudentCode) ? "HS230145" : profile.StudentCode,
                    string.IsNullOrWhiteSpace(profile.ClassName) ? "11A1" : profile.ClassName,
                    string.IsNullOrWhiteSpace(profile.SchoolName) ? "Trường THPT Chuyên “Học Lại”" : profile.SchoolName
                );
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lấy hồ sơ học sinh từ GetProfileAsync cho {UserId}, dùng fallback Profiles.", userId);
        }

        var dbProfile = await _dbContext.Profiles.AsNoTracking().FirstOrDefaultAsync(p => p.Id == userId, ct);
        return (dbProfile?.FullName ?? "Nguyễn Minh Anh", "HS230145", "11A1", "Trường THPT Chuyên “Học Lại”");
    }

    public async Task<StudentFeeExemptionRequestDto> CreateFeeExemptionAsync(Guid userId, CreateFeeExemptionRequestInput input, CancellationToken ct = default)
    {
        await StudentFeeDataSeeder.SeedAsync(_dbContext, userId, ct);

        var (studentName, studentCode, className, _) = await GetStudentIdentityForFeeAsync(userId, ct);

        var policyName = input.PolicyTypeName;
        if (string.IsNullOrWhiteSpace(policyName))
        {
            policyName = input.PolicyType switch
            {
                "mien_100" => "Miễn 100% học phí (Con liệt sĩ, thương binh nặng, khuyết tật)",
                "giam_70" => "Giảm 70% học phí (Học sinh vùng dân tộc thiểu số đặc biệt khó khăn)",
                "giam_50" => "Giảm 50% học phí (Học sinh thuộc hộ cận nghèo theo quy định)",
                _ => "Miễn giảm theo quy định đối tượng chính sách"
            };
        }

        var entity = new StudentFeeExemptionRequest
        {
            Id = Guid.NewGuid(),
            StudentId = userId,
            StudentName = studentName,
            StudentCode = studentCode,
            ClassName = className,
            AcademicYear = string.IsNullOrWhiteSpace(input.AcademicYear) ? "2025 – 2026" : input.AcademicYear,
            Semester = string.IsNullOrWhiteSpace(input.Semester) ? "Học kỳ I" : input.Semester,
            CategoryCode = string.IsNullOrWhiteSpace(input.CategoryCode) ? "HOC_PHI" : input.CategoryCode,
            PolicyType = input.PolicyType ?? "mien_100",
            PolicyTypeName = policyName,
            DiscountPercentage = input.DiscountPercentage > 0 ? input.DiscountPercentage : (input.PolicyType == "giam_70" ? 70 : (input.PolicyType == "giam_50" ? 50 : 100)),
            Reason = input.Reason ?? string.Empty,
            AttachmentFileName = input.AttachmentFileName ?? "Minh_chung_chinh_sach_ND81.pdf",
            AttachmentUrl = input.AttachmentUrl ?? "https://soms.edu.vn/storage/exemptions/minh_chung_nd81.pdf",
            Status = "pending",
            StatusTextVi = "Chờ phòng Kế toán duyệt",
            ApprovedDiscountAmount = 0,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        await _dbContext.StudentFeeExemptionRequests.AddAsync(entity, ct);
        await _dbContext.SaveChangesAsync(ct);

        var viCulture = new System.Globalization.CultureInfo("vi-VN");
        return new StudentFeeExemptionRequestDto
        {
            Id = entity.Id,
            StudentId = entity.StudentId,
            StudentName = entity.StudentName,
            StudentCode = entity.StudentCode,
            ClassName = entity.ClassName,
            AcademicYear = entity.AcademicYear,
            Semester = entity.Semester,
            CategoryCode = entity.CategoryCode,
            PolicyType = entity.PolicyType,
            PolicyTypeName = entity.PolicyTypeName,
            DiscountPercentage = entity.DiscountPercentage,
            Reason = entity.Reason,
            AttachmentUrl = entity.AttachmentUrl,
            AttachmentFileName = entity.AttachmentFileName,
            Status = entity.Status,
            StatusTextVi = entity.StatusTextVi,
            ApprovedDiscountAmount = 0,
            ApprovedDiscountAmountFormatted = "0đ",
            CreatedAt = entity.CreatedAt,
            CreatedAtFormatted = entity.CreatedAt.ToString("dd/MM/yyyy – HH:mm")
        };
    }

    public async Task<bool> ReviewFeeExemptionAsync(Guid requestId, ReviewFeeExemptionRequestInput input, CancellationToken ct = default)
    {
        var request = await _dbContext.StudentFeeExemptionRequests.FirstOrDefaultAsync(r => r.Id == requestId, ct);
        if (request == null) return false;

        request.UpdatedAt = DateTime.UtcNow;
        request.ReviewedAt = DateTime.UtcNow;
        request.ReviewedBy = string.IsNullOrWhiteSpace(input.ReviewerName) ? _paymentSettings.SignerName : input.ReviewerName;

        if (input.Approve)
        {
            request.Status = "approved";
            request.StatusTextVi = $"Đã phê duyệt miễn giảm {request.DiscountPercentage}%";
            request.ReviewNotes = !string.IsNullOrWhiteSpace(input.ReviewNotes)
                ? input.ReviewNotes
                : "Hồ sơ và căn cứ minh chứng hợp lệ theo Nghị định 81/2021/NĐ-CP.";

            // Tự động cập nhật giảm trừ học phí cho học sinh
            var discountRatio = request.DiscountPercentage / 100m;
            decimal totalDeducted = 0;

            var fees = await _dbContext.StudentFeeRecords
                .Where(f => f.StudentId == request.StudentId && (f.AcademicYear == request.AcademicYear || string.IsNullOrEmpty(request.AcademicYear)))
                .ToListAsync(ct);

            foreach (var fee in fees)
            {
                // Áp dụng cho các khoản chưa thanh toán hoặc khoản học phí
                if (fee.Status != "paid")
                {
                    decimal discount = Math.Round(fee.OriginalAmount * discountRatio, 0);
                    fee.DiscountAmount = discount;
                    fee.DiscountReason = $"Miễn giảm chính sách {request.PolicyTypeName} (NĐ 81/2021)";
                    fee.FinalAmount = Math.Max(0, fee.OriginalAmount - discount);
                    fee.RemainingAmount = Math.Max(0, fee.FinalAmount - fee.PaidAmount);

                    if (fee.RemainingAmount == 0)
                    {
                        fee.Status = "paid";
                        fee.StatusTextVi = "Đã miễn giảm 100%";
                        fee.PaidAt = DateTime.UtcNow;
                    }

                    fee.UpdatedAt = DateTime.UtcNow;
                    totalDeducted += discount;
                }
            }

            request.ApprovedDiscountAmount = input.CustomDiscountAmount ?? (totalDeducted > 0 ? totalDeducted : 1500000);
        }
        else
        {
            request.Status = "rejected";
            request.StatusTextVi = "Hồ sơ bị từ chối / Chưa đủ điều kiện";
            request.ReviewNotes = !string.IsNullOrWhiteSpace(input.ReviewNotes)
                ? input.ReviewNotes
                : "Hồ sơ và giấy tờ minh chứng chưa đáp ứng điều kiện theo Nghị định 81/2021/NĐ-CP.";
        }

        await _dbContext.SaveChangesAsync(ct);
        return true;
    }

    private static bool _examPostponementsTableEnsured = false;
    private static bool _supportRequestsTableEnsured = false;

    private async Task EnsureExamPostponementsTableAsync(CancellationToken ct)
    {
        if (_examPostponementsTableEnsured) return;
        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_exam_postponements (
                    id UUID PRIMARY KEY,
                    student_id UUID NOT NULL,
                    student_name VARCHAR(150) NOT NULL DEFAULT '',
                    class_name VARCHAR(50) NOT NULL DEFAULT '11A1',
                    exam_title VARCHAR(200) NOT NULL DEFAULT '',
                    subject_code VARCHAR(50) NOT NULL DEFAULT '',
                    subject_name VARCHAR(150) NOT NULL DEFAULT '',
                    original_exam_date VARCHAR(100) NOT NULL DEFAULT '',
                    reason_category VARCHAR(50) NOT NULL DEFAULT 'medical',
                    reason TEXT NOT NULL DEFAULT '',
                    parent_phone VARCHAR(50),
                    attachment_url TEXT,
                    attachment_file_name VARCHAR(250),
                    status VARCHAR(30) NOT NULL DEFAULT 'pending',
                    status_text_vi VARCHAR(100) NOT NULL DEFAULT 'Chờ Hội đồng thi duyệt',
                    makeup_exam_date VARCHAR(100),
                    makeup_room_name VARCHAR(100),
                    reviewer_note TEXT,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    reviewed_at TIMESTAMPTZ
                );";
            await cmd.ExecuteNonQueryAsync(ct);
            _examPostponementsTableEnsured = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tự động tạo bảng student_exam_postponements.");
        }
    }

    private async Task EnsureSupportRequestsTableAsync(CancellationToken ct)
    {
        if (_supportRequestsTableEnsured) return;
        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_support_requests (
                    id UUID PRIMARY KEY,
                    student_id UUID NOT NULL,
                    request_code VARCHAR(30) NOT NULL,
                    payload_json TEXT NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );";
            await cmd.ExecuteNonQueryAsync(ct);
            _supportRequestsTableEnsured = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tự động tạo bảng student_support_requests.");
        }
    }

    public async Task<List<SupportRequestDto>> GetSupportRequestsAsync(Guid userId, CancellationToken ct = default)
    {
        var merged = new Dictionary<Guid, SupportRequestDto>();

        try
        {
            await EnsureSupportRequestsTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT payload_json
                FROM public.student_support_requests
                WHERE student_id = @userId
                ORDER BY created_at DESC;";
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);
            await using var reader = await cmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
            {
                var json = reader.GetString(0);
                var dto = JsonSerializer.Deserialize<SupportRequestDto>(json);
                if (dto != null) merged[dto.Id] = dto;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể đọc danh sách phiếu hỗ trợ từ DB, dùng dữ liệu trong bộ nhớ.");
        }

        lock (_syncLock)
        {
            foreach (var r in _mockSupportRequests)
            {
                if (!merged.ContainsKey(r.Id))
                {
                    merged[r.Id] = r;
                }
            }
        }

        return merged.Values.OrderByDescending(r => r.CreatedAt).ToList();
    }

    private async Task<SupportRequestDto?> LoadSupportRequestByIdAsync(Guid userId, Guid requestId, CancellationToken ct)
    {
        try
        {
            await EnsureSupportRequestsTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT payload_json
                FROM public.student_support_requests
                WHERE id = @id AND student_id = @userId
                LIMIT 1;";
            var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = requestId; cmd.Parameters.Add(pId);
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);

            var jsonObj = await cmd.ExecuteScalarAsync(ct);
            if (jsonObj != null && jsonObj != DBNull.Value)
            {
                var dto = JsonSerializer.Deserialize<SupportRequestDto>(jsonObj.ToString()!);
                if (dto != null) return dto;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể đọc chi tiết phiếu hỗ trợ {RequestId} từ DB.", requestId);
        }

        lock (_syncLock)
        {
            return _mockSupportRequests.FirstOrDefault(r => r.Id == requestId);
        }
    }

    private async Task SaveSupportRequestToDbAsync(Guid userId, SupportRequestDto dto, CancellationToken ct)
    {
        lock (_syncLock)
        {
            var idx = _mockSupportRequests.FindIndex(r => r.Id == dto.Id);
            if (idx >= 0) _mockSupportRequests[idx] = dto;
        }

        try
        {
            await EnsureSupportRequestsTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
            await using var persistCmd = conn.CreateCommand();
            persistCmd.CommandText = @"
                INSERT INTO public.student_support_requests (id, student_id, request_code, payload_json, created_at, updated_at)
                VALUES (@id, @studentId, @code, @payload, @createdAt, @now)
                ON CONFLICT (id) DO UPDATE SET payload_json = EXCLUDED.payload_json, updated_at = EXCLUDED.updated_at;";
            var ppId = persistCmd.CreateParameter(); ppId.ParameterName = "id"; ppId.Value = dto.Id; persistCmd.Parameters.Add(ppId);
            var ppStudent = persistCmd.CreateParameter(); ppStudent.ParameterName = "studentId"; ppStudent.Value = userId; persistCmd.Parameters.Add(ppStudent);
            var ppCode = persistCmd.CreateParameter(); ppCode.ParameterName = "code"; ppCode.Value = dto.RequestCode; persistCmd.Parameters.Add(ppCode);
            var ppPayload = persistCmd.CreateParameter(); ppPayload.ParameterName = "payload"; ppPayload.Value = JsonSerializer.Serialize(dto); persistCmd.Parameters.Add(ppPayload);
            var ppCreated = persistCmd.CreateParameter(); ppCreated.ParameterName = "createdAt"; ppCreated.Value = dto.CreatedAt.Kind == DateTimeKind.Utc ? dto.CreatedAt : dto.CreatedAt.ToUniversalTime(); persistCmd.Parameters.Add(ppCreated);
            var ppNow = persistCmd.CreateParameter(); ppNow.ParameterName = "now"; ppNow.Value = DateTime.UtcNow; persistCmd.Parameters.Add(ppNow);
            await persistCmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lưu cập nhật phiếu hỗ trợ {RequestId} vào DB.", dto.Id);
        }
    }

    public async Task<SupportRequestDto?> GetSupportRequestDetailAsync(Guid userId, Guid requestId, CancellationToken ct = default)
    {
        return await LoadSupportRequestByIdAsync(userId, requestId, ct);
    }

    public async Task<SupportRequestMessageDto> AddSupportRequestMessageAsync(Guid userId, Guid requestId, AddSupportRequestMessageInput input, CancellationToken ct = default)
    {
        var req = await LoadSupportRequestByIdAsync(userId, requestId, ct);
        if (req == null)
        {
            throw new KeyNotFoundException("Không tìm thấy yêu cầu hỗ trợ.");
        }

        var profile = await GetProfileAsync(userId, ct);
        var senderLabel = profile != null
            ? $"{profile.FullName} ({profile.ClassName})"
            : "Học sinh SOMS";

        var msg = new SupportRequestMessageDto
        {
            Id = Guid.NewGuid().ToString(),
            SenderRole = "student",
            SenderName = senderLabel,
            Message = input.Message,
            CreatedAt = DateTime.Now,
            AttachmentFileName = input.AttachmentFileName
        };

        req.Messages.Add(msg);

        if (req.Status == "resolved")
        {
            req.Status = "processing";
            req.StatusTextVi = "Đang xử lý tiếp";
        }

        await SaveSupportRequestToDbAsync(userId, req, ct);
        return msg;
    }

    public async Task<SupportRequestDto> CloseSupportRequestAsync(Guid userId, Guid requestId, CloseSupportRequestInput input, CancellationToken ct = default)
    {
        var req = await LoadSupportRequestByIdAsync(userId, requestId, ct);
        if (req == null)
        {
            throw new KeyNotFoundException("Không tìm thấy yêu cầu hỗ trợ.");
        }

        req.Status = "completed";
        req.StatusTextVi = "Đã hoàn tất";
        req.DecidedAt = DateTime.Now;
        req.Rating = new SupportRequestRatingDto
        {
            RatingScore = input.RatingScore,
            Tags = input.Tags ?? new(),
            Feedback = input.Feedback,
            RatedAt = DateTime.Now
        };

        var lastStep = req.Timeline.FirstOrDefault(s => s.StepKey == "completed");
        if (lastStep != null)
        {
            lastStep.IsCompleted = true;
            lastStep.IsCurrent = true;
            lastStep.Timestamp = DateTime.Now;
        }
        foreach (var step in req.Timeline.Where(s => s.StepKey != "completed"))
        {
            step.IsCompleted = true;
            step.IsCurrent = false;
        }

        await SaveSupportRequestToDbAsync(userId, req, ct);
        return req;
    }

    public async Task<SupportRequestDto> ReopenSupportRequestAsync(Guid userId, Guid requestId, ReopenSupportRequestInput input, CancellationToken ct = default)
    {
        var req = await LoadSupportRequestByIdAsync(userId, requestId, ct);
        if (req == null)
        {
            throw new KeyNotFoundException("Không tìm thấy yêu cầu hỗ trợ.");
        }

        var profile = await GetProfileAsync(userId, ct);
        var senderLabel = profile != null
            ? $"{profile.FullName} ({profile.ClassName})"
            : "Học sinh SOMS";

        req.Status = "processing";
        req.StatusTextVi = "Đang xử lý lại";

        if (!string.IsNullOrWhiteSpace(input.Reason))
        {
            req.Messages.Add(new SupportRequestMessageDto
            {
                Id = Guid.NewGuid().ToString(),
                SenderRole = "student",
                SenderName = senderLabel,
                Message = $"[Yêu cầu giải thích thêm / Mở lại phiếu]: {input.Reason}",
                CreatedAt = DateTime.Now
            });
        }

        var procStep = req.Timeline.FirstOrDefault(s => s.StepKey == "processing");
        if (procStep != null)
        {
            procStep.IsCurrent = true;
            procStep.IsCompleted = false;
            procStep.Description = "Học sinh yêu cầu làm rõ thêm nội dung";
        }
        var compStep = req.Timeline.FirstOrDefault(s => s.StepKey == "completed");
        if (compStep != null)
        {
            compStep.IsCurrent = false;
            compStep.IsCompleted = false;
        }

        await SaveSupportRequestToDbAsync(userId, req, ct);
        return req;
    }

    public Task<List<StudentAdministrativeServiceDto>> GetAdministrativeServicesAsync(CancellationToken ct = default)
    {
        lock (_syncLock)
        {
            return Task.FromResult(_mockAdministrativeServices.ToList());
        }
    }

    private static bool _docRequestsTableEnsured = false;

    private async Task EnsureDocumentRequestsTableAsync(CancellationToken ct)
    {
        if (_docRequestsTableEnsured) return;
        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_document_requests (
                    id VARCHAR(64) PRIMARY KEY,
                    student_id UUID NOT NULL,
                    request_code VARCHAR(50) NOT NULL,
                    payload_json TEXT NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );
                CREATE INDEX IF NOT EXISTS idx_sdr_student_created
                    ON public.student_document_requests (student_id, created_at DESC);";
            await cmd.ExecuteNonQueryAsync(ct);
            _docRequestsTableEnsured = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tạo bảng public.student_document_requests.");
        }
    }

    public async Task<List<StudentDocumentRequestDto>> GetDocumentRequestsAsync(Guid userId, CancellationToken ct = default)
    {
        var merged = new Dictionary<string, StudentDocumentRequestDto>(StringComparer.OrdinalIgnoreCase);

        try
        {
            await EnsureDocumentRequestsTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT payload_json
                FROM public.student_document_requests
                WHERE student_id = @userId
                ORDER BY created_at DESC;";
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);

            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var dto = JsonSerializer.Deserialize<StudentDocumentRequestDto>(rdr.GetString(0));
                if (dto != null) merged[dto.Id] = dto;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể đọc đơn cấp giấy tờ từ DB.");
        }

        lock (_syncLock)
        {
            foreach (var item in _mockDocumentRequests)
            {
                if (!merged.ContainsKey(item.Id))
                {
                    merged[item.Id] = item;
                }
            }
        }

        return merged.Values.OrderByDescending(r => r.CreatedAt).ToList();
    }

    public async Task<StudentDocumentRequestDto> CreateDocumentRequestAsync(Guid userId, CreateStudentDocumentRequestInput input, CancellationToken ct = default)
    {
        var profile = await GetProfileAsync(userId, ct);
        StudentAdministrativeServiceDto srv;
        string reqCode;
        int nextNum;
        var now = DateTime.Now;

        lock (_syncLock)
        {
            srv = _mockAdministrativeServices.FirstOrDefault(s => s.Code == input.ServiceCode)
                ?? _mockAdministrativeServices.First();
            nextNum = 90 + Math.Max(0, _mockDocumentRequests.Count - 2) + Random.Shared.Next(1, 900);
            reqCode = $"MC{now.Year}-{nextNum:D4}";
        }

        DateTime? apptDate = null;
        if (DateTime.TryParse(input.AppointmentDate, out var parsedDate))
        {
            apptDate = parsedDate;
        }
        else if (input.DeliveryMethod == "in_person")
        {
            apptDate = now.AddDays(srv.ProcessingDays);
        }

        var newDoc = new StudentDocumentRequestDto
        {
            Id = "doc-req-" + Guid.NewGuid().ToString("N")[..8],
            RequestCode = reqCode,
            ServiceCode = srv.Code,
            ServiceTitle = srv.Title,
            StudentName = profile?.FullName ?? "Nguyễn Minh Anh",
            StudentCode = profile?.StudentCode ?? "HS230145",
            ClassName = profile?.ClassName ?? "11A1",
            Purpose = input.Purpose,
            Quantity = Math.Max(1, input.Quantity),
            DeliveryMethod = input.DeliveryMethod,
            AppointmentDate = apptDate,
            AppointmentTimeSlot = !string.IsNullOrWhiteSpace(input.AppointmentTimeSlot) ? input.AppointmentTimeSlot : "09:00 - 11:00",
            Status = "processing",
            StatusTextVi = "Đang xử lý (Chờ ký duyệt)",
            DocumentNumber = $"XN-{now.Month:D2}/{now.Year}/THPT-{nextNum:D3}",
            DocumentPdfContent = "BẢN ĐIỆN TỬ CÓ DẤU MỘC & CHỮ KÝ SỐ CỦA HIỆU TRƯỞNG TRƯỜNG THPT SOMS",
            CreatedAt = now
        };

        try
        {
            await EnsureDocumentRequestsTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_document_requests (id, student_id, request_code, payload_json, created_at)
                VALUES (@id, @studentId, @code, @payload, @createdAt)
                ON CONFLICT (id) DO UPDATE SET payload_json = EXCLUDED.payload_json;";
            var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = newDoc.Id; cmd.Parameters.Add(pId);
            var pStudent = cmd.CreateParameter(); pStudent.ParameterName = "studentId"; pStudent.Value = userId; cmd.Parameters.Add(pStudent);
            var pCode = cmd.CreateParameter(); pCode.ParameterName = "code"; pCode.Value = newDoc.RequestCode; cmd.Parameters.Add(pCode);
            var pPayload = cmd.CreateParameter(); pPayload.ParameterName = "payload"; pPayload.Value = JsonSerializer.Serialize(newDoc); cmd.Parameters.Add(pPayload);
            var pCreated = cmd.CreateParameter(); pCreated.ParameterName = "createdAt"; pCreated.Value = DateTime.UtcNow; cmd.Parameters.Add(pCreated);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lưu đơn cấp giấy tờ vào DB.");
        }

        return newDoc;
    }

    public Task<List<AdministrativeFormTemplateDto>> GetFormTemplatesAsync(CancellationToken ct = default)
    {
        lock (_syncLock)
        {
            return Task.FromResult(_mockFormTemplates.ToList());
        }
    }

    public async Task<SupportRequestDto> CreateSupportRequestAsync(Guid userId, CreateSupportRequestDto request, CancellationToken ct = default)
    {
        var id = Guid.NewGuid();
        var now = DateTime.Now;

        string nextCode;
        lock (_syncLock)
        {
            var nextNum = 33 + Math.Max(0, _mockSupportRequests.Count - 3);
            nextCode = $"HT{nextNum:D4}";
        }

        string department = !string.IsNullOrWhiteSpace(request.Department)
            ? request.Department
            : (request.RequestType switch
            {
                "exam" => "Phòng Giáo vụ",
                "technical" => "Phòng Công nghệ thông tin",
                "fee" => "Phòng Kế toán",
                "student_record" => "Phòng Giáo vụ",
                _ => "Phòng Giáo vụ"
            });

        var created = new SupportRequestDto
        {
            Id = id,
            RequestCode = nextCode,
            RequestType = request.RequestType,
            RequestTypeTextVi = MapRequestTypeVi(request.RequestType),
            Subject = request.Subject,
            Description = request.Description,
            Department = department,
            Priority = !string.IsNullOrWhiteSpace(request.Priority) ? request.Priority : "normal",
            Status = "processing",
            StatusTextVi = "Đang xử lý",
            CreatedAt = now,
            AttachmentFileName = request.AttachmentFileName,
            Timeline = new()
            {
                new() { StepKey = "submitted", StepName = "Đã gửi yêu cầu", Description = "Học sinh gửi yêu cầu hỗ trợ lên cổng SOMS", Timestamp = now, IsCompleted = true, IsCurrent = false },
                new() { StepKey = "received", StepName = "Tiếp nhận yêu cầu", Description = $"{department} tiếp nhận phiếu hỗ trợ", Timestamp = now.AddMinutes(5), IsCompleted = true, IsCurrent = false },
                new() { StepKey = "processing", StepName = "Đang xử lý", Description = "Chuyên viên thụ lý hồ sơ và xác minh nội dung", Timestamp = now.AddMinutes(15), IsCompleted = true, IsCurrent = true },
                new() { StepKey = "resolved", StepName = "Phản hồi kết quả", Description = "Gửi công văn hoặc hướng dẫn giải quyết cho học sinh", IsCompleted = false, IsCurrent = false },
                new() { StepKey = "completed", StepName = "Hoàn tất & Đóng phiếu", Description = "Học sinh xác nhận hài lòng và đóng phiếu hỗ trợ", IsCompleted = false, IsCurrent = false }
            },
            Messages = new()
            {
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    SenderRole = "student",
                    SenderName = "Nguyễn Minh Anh (11A1)",
                    Message = request.Description,
                    CreatedAt = now,
                    AttachmentFileName = request.AttachmentFileName
                }
            }
        };

        lock (_syncLock)
        {
            _mockSupportRequests.Insert(0, created);
        }

        try
        {
            await EnsureSupportRequestsTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using (var persistCmd = conn.CreateCommand())
            {
                persistCmd.CommandText = @"
                    INSERT INTO public.student_support_requests (id, student_id, request_code, payload_json, created_at, updated_at)
                    VALUES (@id, @studentId, @code, @payload, @now, @now)
                    ON CONFLICT (id) DO UPDATE SET payload_json = EXCLUDED.payload_json, updated_at = EXCLUDED.updated_at;";
                var ppId = persistCmd.CreateParameter(); ppId.ParameterName = "id"; ppId.Value = id; persistCmd.Parameters.Add(ppId);
                var ppStudent = persistCmd.CreateParameter(); ppStudent.ParameterName = "studentId"; ppStudent.Value = userId; persistCmd.Parameters.Add(ppStudent);
                var ppCode = persistCmd.CreateParameter(); ppCode.ParameterName = "code"; ppCode.Value = nextCode; persistCmd.Parameters.Add(ppCode);
                var ppPayload = persistCmd.CreateParameter(); ppPayload.ParameterName = "payload"; ppPayload.Value = JsonSerializer.Serialize(created); persistCmd.Parameters.Add(ppPayload);
                var ppNow = persistCmd.CreateParameter(); ppNow.ParameterName = "now"; ppNow.Value = DateTime.UtcNow; persistCmd.Parameters.Add(ppNow);
                await persistCmd.ExecuteNonQueryAsync(ct);
            }

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.workflow_requests (
                    id, school_id, requester_id, request_type, subject, description, status, created_at, updated_at
                ) VALUES (
                    @id, '11111111-1111-1111-1111-111111111111', @userId, @requestType, @subject, @description, 'pending', @now, @now
                );";
            var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = id; cmd.Parameters.Add(pId);
            var pRequester = cmd.CreateParameter(); pRequester.ParameterName = "userId"; pRequester.Value = userId; cmd.Parameters.Add(pRequester);
            var pType = cmd.CreateParameter(); pType.ParameterName = "requestType"; pType.Value = request.RequestType; cmd.Parameters.Add(pType);
            var pSubj = cmd.CreateParameter(); pSubj.ParameterName = "subject"; pSubj.Value = request.Subject; cmd.Parameters.Add(pSubj);
            var pDesc = cmd.CreateParameter(); pDesc.ParameterName = "description"; pDesc.Value = request.Description; cmd.Parameters.Add(pDesc);
            var pNow = cmd.CreateParameter(); pNow.ParameterName = "now"; pNow.Value = now; cmd.Parameters.Add(pNow);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch { }

        return created;
    }

    private static bool _profileUpdateRequestsTableEnsured = false;

    private async Task EnsureProfileUpdateRequestsTableAsync(CancellationToken ct)
    {
        if (_profileUpdateRequestsTableEnsured) return;
        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_profile_update_requests (
                    id UUID PRIMARY KEY,
                    user_id UUID NOT NULL,
                    student_code TEXT NULL,
                    student_name TEXT NULL,
                    class_name TEXT NULL,
                    request_content TEXT NOT NULL,
                    reason TEXT NULL,
                    status TEXT NOT NULL DEFAULT 'pending',
                    status_text_vi TEXT NOT NULL DEFAULT 'Đang xử lý',
                    reviewed_by TEXT NOT NULL DEFAULT 'Phòng Giáo vụ',
                    note TEXT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    reviewed_at TIMESTAMPTZ NULL
                );";
            await cmd.ExecuteNonQueryAsync(ct);
            _profileUpdateRequestsTableEnsured = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tạo bảng public.student_profile_update_requests.");
        }
    }

    public async Task<ProfileUpdateRequestDto> SubmitProfileUpdateRequestAsync(Guid userId, CreateProfileUpdateRequestInput input, CancellationToken ct = default)
    {
        var reqContent = !string.IsNullOrWhiteSpace(input.RequestContent) ? input.RequestContent.Trim() : "Yêu cầu cập nhật thông tin hồ sơ";
        var reasonText = !string.IsNullOrWhiteSpace(input.Reason) ? input.Reason.Trim() : "Hệ thống đã tiếp nhận đề xuất cập nhật thông tin từ học sinh.";
        var now = DateTime.Now;
        var reqId = Guid.NewGuid();

        string? studentCode = null;
        string? studentName = null;
        string? className = null;
        try
        {
            await EnsureProfileUpdateRequestsTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using (var infoCmd = conn.CreateCommand())
            {
                infoCmd.CommandText = @"
                    SELECT COALESCE(s.student_code, ''), COALESCE(p.full_name, ''), COALESCE(c.code, '11A1')
                    FROM public.profiles p
                    LEFT JOIN public.students s ON s.user_id = p.id
                    LEFT JOIN public.enrollments e ON e.student_id = s.id AND e.status = 'active'
                    LEFT JOIN public.classes c ON c.id = e.class_id
                    WHERE p.id = @uid
                    LIMIT 1;";
                var pU = infoCmd.CreateParameter(); pU.ParameterName = "uid"; pU.Value = userId; infoCmd.Parameters.Add(pU);
                await using var rdr = await infoCmd.ExecuteReaderAsync(ct);
                if (await rdr.ReadAsync(ct))
                {
                    studentCode = rdr.IsDBNull(0) ? null : rdr.GetString(0);
                    studentName = rdr.IsDBNull(1) ? null : rdr.GetString(1);
                    className = rdr.IsDBNull(2) ? null : rdr.GetString(2);
                }
            }

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_profile_update_requests
                    (id, user_id, student_code, student_name, class_name, request_content, reason, status, status_text_vi, reviewed_by, note, created_at)
                VALUES
                    (@id, @uid, @code, @name, @cls, @content, @reason, 'pending', 'Đang xử lý', 'Phòng Giáo vụ', @reason, now());";
            var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = reqId; cmd.Parameters.Add(pId);
            var pUid = cmd.CreateParameter(); pUid.ParameterName = "uid"; pUid.Value = userId; cmd.Parameters.Add(pUid);
            var pCode = cmd.CreateParameter(); pCode.ParameterName = "code"; pCode.Value = (object?)studentCode ?? DBNull.Value; cmd.Parameters.Add(pCode);
            var pName = cmd.CreateParameter(); pName.ParameterName = "name"; pName.Value = (object?)studentName ?? DBNull.Value; cmd.Parameters.Add(pName);
            var pCls = cmd.CreateParameter(); pCls.ParameterName = "cls"; pCls.Value = (object?)className ?? DBNull.Value; cmd.Parameters.Add(pCls);
            var pContent = cmd.CreateParameter(); pContent.ParameterName = "content"; pContent.Value = reqContent; cmd.Parameters.Add(pContent);
            var pReason = cmd.CreateParameter(); pReason.ParameterName = "reason"; pReason.Value = reasonText; cmd.Parameters.Add(pReason);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lưu đề xuất cập nhật hồ sơ vào DB.");
        }

        lock (_syncLock)
        {
            var newReq = new ProfileUpdateRequestDto
            {
                OrderNo = _mockUpdateRequests.Count + 1,
                RequestContent = reqContent,
                SubmittedAt = now.ToString("dd/MM/yyyy – HH:mm"),
                Status = "pending",
                StatusTextVi = "Đang xử lý",
                ReviewedBy = "Phòng Giáo vụ",
                Note = reasonText
            };
            _mockUpdateRequests.Insert(0, newReq);
            return newReq;
        }
    }

    private static bool _profileExtrasTableEnsured = false;

    private async Task EnsureProfileExtrasTableAsync(CancellationToken ct)
    {
        if (_profileExtrasTableEnsured) return;
        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_profile_extras (
                    user_id UUID PRIMARY KEY,
                    contact_address TEXT NULL,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS gender TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS birth_place TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS national_id TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS national_id_issue_date TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS national_id_issue_place TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS ministry_id TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS permanent_address TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS ethnicity TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS religion TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS nationality TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS union_member TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS blood_type TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS health_insurance_no TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS health_status TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS policy_category TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS scholarship_status TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS clubs_and_talents TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS emergency_contact_name TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS emergency_contact_phone TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS previous_school TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS admission_score TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS class_room TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS combination TEXT NULL;
                ALTER TABLE public.student_profile_extras ADD COLUMN IF NOT EXISTS student_role TEXT NULL;";
            await cmd.ExecuteNonQueryAsync(ct);
            _profileExtrasTableEnsured = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tạo bảng public.student_profile_extras.");
        }
    }

    public async Task<bool> UpdateContactAsync(Guid userId, UpdateStudentContactDto input, CancellationToken ct = default)
    {
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = "UPDATE public.profiles SET phone = @phone WHERE id = @userId;";
            var pPhone = cmd.CreateParameter(); pPhone.ParameterName = "phone"; pPhone.Value = (object?)input.Phone?.Trim() ?? DBNull.Value; cmd.Parameters.Add(pPhone);
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);
            await cmd.ExecuteNonQueryAsync(ct);
        }

        if (input.ContactAddress != null)
        {
            await EnsureProfileExtrasTableAsync(ct);
            await using var addrCmd = conn.CreateCommand();
            addrCmd.CommandText = @"
                INSERT INTO public.student_profile_extras (user_id, contact_address, updated_at)
                VALUES (@userId, @contactAddress, now())
                ON CONFLICT (user_id)
                DO UPDATE SET contact_address = EXCLUDED.contact_address, updated_at = now();";
            var pUser = addrCmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; addrCmd.Parameters.Add(pUser);
            var pAddr = addrCmd.CreateParameter(); pAddr.ParameterName = "contactAddress"; pAddr.Value = input.ContactAddress.Trim(); addrCmd.Parameters.Add(pAddr);
            await addrCmd.ExecuteNonQueryAsync(ct);
        }

        return true;
    }

    public async Task<string> UpdateAvatarAsync(Guid userId, string avatarUrl, CancellationToken ct = default)
    {
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = "UPDATE public.profiles SET avatar_path = @avatarPath WHERE id = @userId;";
        var pAvatar = cmd.CreateParameter(); pAvatar.ParameterName = "avatarPath"; pAvatar.Value = avatarUrl; cmd.Parameters.Add(pAvatar);
        var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);
        await cmd.ExecuteNonQueryAsync(ct);
        return avatarUrl;
    }

    private static readonly ConcurrentDictionary<Guid, (int FailedCount, DateTime? LockedUntilUtc)> _passwordChangeAttempts = new();
    private static readonly string[] _blockedWeakSubstrings =
    [
        "123456", "password", "qwerty", "abc123", "admin123", "iloveyou", "letmein", "welcome"
    ];

    public async Task<bool> ChangePasswordAsync(Guid userId, ChangePasswordRequest input, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(input.CurrentPassword))
        {
            throw new ArgumentException("Vui lòng nhập mật khẩu hiện tại.");
        }

        if (_passwordChangeAttempts.TryGetValue(userId, out var attemptState) &&
            attemptState.LockedUntilUtc.HasValue &&
            attemptState.LockedUntilUtc.Value > DateTime.UtcNow)
        {
            var remainSeconds = Math.Max(1, (int)Math.Ceiling((attemptState.LockedUntilUtc.Value - DateTime.UtcNow).TotalSeconds));
            var remainMinutes = (int)Math.Ceiling(remainSeconds / 60.0);
            throw new ArgumentException($"Bạn đã nhập sai mật khẩu hiện tại quá nhiều lần. Vui lòng thử lại sau {remainMinutes} phút.");
        }

        var newPwd = input.NewPassword ?? string.Empty;
        if (newPwd.Length < 8 || newPwd.Length > 64)
        {
            throw new ArgumentException("Mật khẩu mới phải có từ 8 đến 64 ký tự.");
        }

        if (newPwd.Any(char.IsWhiteSpace))
        {
            throw new ArgumentException("Mật khẩu mới không được chứa khoảng trắng.");
        }

        if (!newPwd.Any(char.IsUpper))
        {
            throw new ArgumentException("Mật khẩu mới phải chứa ít nhất 1 chữ cái in hoa (A-Z).");
        }

        if (!newPwd.Any(char.IsLower))
        {
            throw new ArgumentException("Mật khẩu mới phải chứa ít nhất 1 chữ cái thường (a-z).");
        }

        if (!newPwd.Any(char.IsDigit))
        {
            throw new ArgumentException("Mật khẩu mới phải chứa ít nhất 1 chữ số (0-9).");
        }

        if (!newPwd.Any(ch => !char.IsLetterOrDigit(ch)))
        {
            throw new ArgumentException("Mật khẩu mới phải chứa ít nhất 1 ký tự đặc biệt (ví dụ: @, #, $, !, %...).");
        }

        var lowerPwd = newPwd.ToLowerInvariant();
        if (_blockedWeakSubstrings.Any(weak => lowerPwd.Contains(weak, StringComparison.Ordinal)))
        {
            throw new ArgumentException("Mật khẩu mới chứa chuỗi ký tự quá phổ biến, dễ đoán. Vui lòng chọn mật khẩu mạnh hơn.");
        }

        if (string.Equals(input.CurrentPassword, newPwd, StringComparison.Ordinal))
        {
            throw new ArgumentException("Mật khẩu mới phải khác mật khẩu hiện tại.");
        }

        var profile = await GetProfileAsync(userId, ct);
        if (profile != null)
        {
            if (!string.IsNullOrWhiteSpace(profile.StudentCode) &&
                profile.StudentCode.Length >= 4 &&
                lowerPwd.Contains(profile.StudentCode.Trim().ToLowerInvariant(), StringComparison.Ordinal))
            {
                throw new ArgumentException("Mật khẩu mới không được chứa mã học sinh.");
            }

            var emailPrefix = profile.Email?.Split('@').FirstOrDefault()?.Trim().ToLowerInvariant();
            if (!string.IsNullOrWhiteSpace(emailPrefix) &&
                emailPrefix.Length >= 4 &&
                lowerPwd.Contains(emailPrefix, StringComparison.Ordinal))
            {
                throw new ArgumentException("Mật khẩu mới không được chứa tên tài khoản / email của bạn.");
            }
        }

        var isCurrentValid = await VerifyProfilePasswordAsync(userId, input.CurrentPassword, ct);
        if (!isCurrentValid)
        {
            var nextCount = attemptState.FailedCount + 1;
            if (nextCount >= 5)
            {
                _passwordChangeAttempts[userId] = (nextCount, DateTime.UtcNow.AddMinutes(5));
                throw new ArgumentException("Mật khẩu hiện tại không chính xác quá 5 lần. Chức năng đổi mật khẩu tạm khóa trong 5 phút.");
            }

            _passwordChangeAttempts[userId] = (nextCount, null);
            throw new ArgumentException($"Mật khẩu hiện tại không chính xác (còn {5 - nextCount} lần thử).");
        }

        _passwordChangeAttempts.TryRemove(userId, out _);

        var newHash = BCrypt.Net.BCrypt.HashPassword(newPwd, workFactor: 11);
        var conn = _dbContext.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = "UPDATE auth.users SET encrypted_password = @hash, updated_at = now() WHERE id = @userId;";
        var pHash = cmd.CreateParameter(); pHash.ParameterName = "hash"; pHash.Value = newHash; cmd.Parameters.Add(pHash);
        var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);

        var rows = await cmd.ExecuteNonQueryAsync(ct);
        if (rows == 0)
        {
            throw new ArgumentException("Không tìm thấy tài khoản để cập nhật mật khẩu.");
        }

        return true;
    }

    public async Task<bool> VerifyProfilePasswordAsync(Guid userId, string password, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(password)) return false;

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = "SELECT encrypted_password FROM auth.users WHERE id = @id LIMIT 1;";
            var pId = cmd.CreateParameter();
            pId.ParameterName = "id";
            pId.Value = userId;
            cmd.Parameters.Add(pId);

            var hashObj = await cmd.ExecuteScalarAsync(ct);
            var existingHash = hashObj as string;
            if (!string.IsNullOrEmpty(existingHash))
            {
                if (BCrypt.Net.BCrypt.Verify(password, existingHash))
                {
                    return true;
                }
                return false;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể xác thực mật khẩu từ auth.users cho {UserId}, kiểm tra fallback dev.", userId);
        }

        // Fallback cho môi trường dev chưa kết nối DB auth.users
        return password == "Soms@2026";
    }

    public async Task<List<StudentLeaveRequestDto>> GetLeaveRequestsAsync(Guid userId, CancellationToken ct = default)
    {
        await EnsureAttendanceTablesExistAsync(ct);

        var combined = new List<StudentLeaveRequestDto>();
        var seenIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            // 1. Read official parent-submitted leave requests from public.workflow_requests for this student
            try
            {
                await using var wfCmd = conn.CreateCommand();
                wfCmd.CommandText = @"
                    SELECT r.id, COALESCE(st.student_code, ''), COALESCE(st.full_name, ''),
                           COALESCE(c.name, ''), COALESCE(r.description, ''), COALESCE(r.subject, ''),
                           r.starts_on, r.ends_on, r.status, r.submitted_at,
                           COALESCE(p.phone, '') AS requester_phone,
                           COALESCE(decision.note, '') AS decision_note
                    FROM public.workflow_requests r
                    JOIN public.students st ON st.id = r.student_id AND st.school_id = r.school_id
                    LEFT JOIN public.parent_leave_workflow plw ON plw.request_id = r.id
                    LEFT JOIN public.classes c ON c.id = plw.class_id
                    LEFT JOIN public.profiles p ON p.id = r.requester_id
                    LEFT JOIN LATERAL (
                        SELECT e.note FROM public.workflow_events e
                        WHERE e.request_id = r.id AND e.new_status IN ('approved', 'rejected')
                        ORDER BY e.id DESC LIMIT 1
                    ) decision ON true
                    WHERE st.user_id = @userId
                      AND r.request_type = 'student_leave'
                      AND r.status <> 'draft'
                    ORDER BY r.submitted_at DESC NULLS LAST, r.id;";
                var pUser = wfCmd.CreateParameter();
                pUser.ParameterName = "userId";
                pUser.Value = userId;
                wfCmd.Parameters.Add(pUser);

                await using var wfRdr = await wfCmd.ExecuteReaderAsync(ct);
                while (await wfRdr.ReadAsync(ct))
                {
                    var idStr = wfRdr.GetGuid(0).ToString();
                    var rawStatus = wfRdr.IsDBNull(8) ? "submitted" : wfRdr.GetString(8);
                    var normalizedStatus = rawStatus is "submitted" or "in_review" ? "pending" : rawStatus;
                    var statusTextVi = rawStatus switch
                    {
                        "approved" => "Đã duyệt (Có phép)",
                        "rejected" => "Từ chối",
                        "cancelled" => "Đã hủy",
                        _ => "Chờ GVCN duyệt"
                    };
                    var startsOn = wfRdr.IsDBNull(6) ? (DateOnly?)null : DateOnly.FromDateTime(wfRdr.GetDateTime(6));
                    var endsOn = wfRdr.IsDBNull(7) ? (DateOnly?)null : DateOnly.FromDateTime(wfRdr.GetDateTime(7));
                    var dateRange = startsOn.HasValue && endsOn.HasValue && startsOn != endsOn
                        ? $"{startsOn.Value:dd/MM/yyyy} – {endsOn.Value:dd/MM/yyyy}"
                        : startsOn.HasValue ? startsOn.Value.ToString("dd/MM/yyyy") : string.Empty;
                    var submittedAt = wfRdr.IsDBNull(9) ? DateTime.Now : wfRdr.GetDateTime(9);

                    seenIds.Add(idStr);
                    combined.Add(new StudentLeaveRequestDto
                    {
                        Id = idStr,
                        StudentId = wfRdr.IsDBNull(1) ? "HS230145" : wfRdr.GetString(1),
                        StudentName = wfRdr.IsDBNull(2) ? "Nguyễn Minh Anh" : wfRdr.GetString(2),
                        ClassName = wfRdr.IsDBNull(3) ? "11A1" : wfRdr.GetString(3),
                        Reason = wfRdr.IsDBNull(4) ? "" : wfRdr.GetString(4),
                        ReasonCategory = "family",
                        Date = dateRange,
                        PeriodRange = "Cả ngày / Theo đơn phụ huynh",
                        SubjectName = wfRdr.IsDBNull(5) || string.IsNullOrWhiteSpace(wfRdr.GetString(5)) ? "Đơn xin nghỉ học (Phụ huynh gửi)" : wfRdr.GetString(5),
                        TeacherName = "Giáo viên chủ nhiệm",
                        ParentPhone = wfRdr.IsDBNull(10) ? "" : wfRdr.GetString(10),
                        Note = wfRdr.IsDBNull(11) ? "" : wfRdr.GetString(11),
                        Status = normalizedStatus,
                        StatusTextVi = statusTextVi,
                        CreatedAt = submittedAt.ToString("dd/MM/yyyy HH:mm")
                    });
                }
            }
            catch (Exception wfEx)
            {
                _logger.LogDebug(wfEx, "Could not read workflow_requests student_leave rows for user {UserId}.", userId);
            }

            // 2. Also read any existing rows in public.student_leave_requests
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT id, student_code, student_name, class_name, reason, reason_category, 
                       leave_date, period_range, subject_name, teacher_name, parent_phone, note, 
                       status, status_text_vi, created_at 
                FROM public.student_leave_requests 
                ORDER BY created_at DESC;";

            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var idStr = rdr.GetGuid(0).ToString();
                if (!seenIds.Add(idStr)) continue;
                var createdAtVal = rdr.IsDBNull(14) ? DateTime.Now : rdr.GetDateTime(14);
                combined.Add(new StudentLeaveRequestDto
                {
                    Id = idStr,
                    StudentId = rdr.IsDBNull(1) ? "HS230145" : rdr.GetString(1),
                    StudentName = rdr.IsDBNull(2) ? "Nguyễn Minh Anh" : rdr.GetString(2),
                    ClassName = rdr.IsDBNull(3) ? "11A1" : rdr.GetString(3),
                    Reason = rdr.IsDBNull(4) ? "" : rdr.GetString(4),
                    ReasonCategory = rdr.IsDBNull(5) ? "medical" : rdr.GetString(5),
                    Date = rdr.IsDBNull(6) ? "" : rdr.GetString(6),
                    PeriodRange = rdr.IsDBNull(7) ? "" : rdr.GetString(7),
                    SubjectName = rdr.IsDBNull(8) ? "" : rdr.GetString(8),
                    TeacherName = rdr.IsDBNull(9) ? "" : rdr.GetString(9),
                    ParentPhone = rdr.IsDBNull(10) ? "" : rdr.GetString(10),
                    Note = rdr.IsDBNull(11) ? "" : rdr.GetString(11),
                    Status = rdr.IsDBNull(12) ? "pending" : rdr.GetString(12),
                    StatusTextVi = rdr.IsDBNull(13) ? "Chờ GVCN duyệt" : rdr.GetString(13),
                    CreatedAt = createdAtVal.ToString("dd/MM/yyyy HH:mm")
                });
            }

            if (combined.Count > 0)
            {
                return combined;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch student leave requests from DB, falling back to mock list.");
        }

        lock (_mockStudentLeaveRequests)
        {
            return _mockStudentLeaveRequests.OrderByDescending(r => r.CreatedAt).ToList();
        }
    }

    public async Task<StudentLeaveRequestDto> CreateLeaveRequestAsync(Guid userId, CreateStudentLeaveRequestInput request, CancellationToken ct = default)
    {
        await EnsureAttendanceTablesExistAsync(ct);
        var studentId = await ResolveStudentIdAsync(userId, ct);
        var profile = await GetProfileAsync(userId, ct);

        var newId = Guid.NewGuid();
        var studentCode = !string.IsNullOrWhiteSpace(profile?.StudentCode) ? profile.StudentCode : "HS230145";
        var studentName = !string.IsNullOrWhiteSpace(profile?.FullName) ? profile.FullName : "Nguyễn Minh Anh";
        var className = !string.IsNullOrWhiteSpace(profile?.ClassName) ? profile.ClassName : "11A1";
        var reasonCategory = string.IsNullOrWhiteSpace(request.ReasonCategory) ? "medical" : request.ReasonCategory;
        var now = DateTime.Now;

        var created = new StudentLeaveRequestDto
        {
            Id = newId.ToString(),
            StudentId = studentCode,
            StudentName = studentName,
            ClassName = className,
            Reason = request.Reason,
            ReasonCategory = reasonCategory,
            Date = request.Date,
            PeriodRange = request.PeriodRange,
            SubjectName = request.SubjectName,
            TeacherName = request.TeacherName,
            ParentPhone = request.ParentPhone,
            Note = request.Note,
            Status = "pending",
            StatusTextVi = "Chờ GVCN duyệt",
            CreatedAt = now.ToString("dd/MM/yyyy HH:mm")
        };

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_leave_requests (
                    id, student_id, student_code, student_name, class_name, reason, reason_category, 
                    leave_date, period_range, subject_name, teacher_name, parent_phone, note, status, status_text_vi, created_at
                ) VALUES (
                    @id, @sId, @sCode, @sName, @cName, @reason, @cat, 
                    @lDate, @pRange, @subj, @teacher, @phone, @note, 'pending', 'Chờ GVCN duyệt', @createdAt
                );";

            void AddParam(string name, object? val)
            {
                var p = cmd.CreateParameter();
                p.ParameterName = name;
                p.Value = val ?? DBNull.Value;
                cmd.Parameters.Add(p);
            }

            AddParam("id", newId);
            AddParam("sId", studentId);
            AddParam("sCode", studentCode);
            AddParam("sName", studentName);
            AddParam("cName", className);
            AddParam("reason", request.Reason);
            AddParam("cat", reasonCategory);
            AddParam("lDate", request.Date);
            AddParam("pRange", request.PeriodRange);
            AddParam("subj", request.SubjectName);
            AddParam("teacher", request.TeacherName);
            AddParam("phone", request.ParentPhone);
            AddParam("note", request.Note);
            AddParam("createdAt", now);

            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to insert into student_leave_requests in DB, storing in mock list.");
        }

        lock (_mockStudentLeaveRequests)
        {
            _mockStudentLeaveRequests.Insert(0, created);
        }

        return created;
    }

    public async Task<List<StudentAttendanceDisputeDto>> GetAttendanceDisputesAsync(Guid userId, CancellationToken ct = default)
    {
        await EnsureAttendanceTablesExistAsync(ct);

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                SELECT id, student_id, attendance_date, period_range, subject_list, recorded_status, 
                       dispute_type, reason, contact_phone, status, status_text_vi, resolution_note, created_at 
                FROM public.student_attendance_disputes 
                ORDER BY created_at DESC;";

            var list = new List<StudentAttendanceDisputeDto>();
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            while (await rdr.ReadAsync(ct))
            {
                var createdAtVal = rdr.IsDBNull(12) ? DateTime.Now : rdr.GetDateTime(12);
                list.Add(new StudentAttendanceDisputeDto
                {
                    Id = rdr.GetGuid(0).ToString(),
                    StudentId = rdr.GetGuid(1).ToString(),
                    AttendanceDate = rdr.IsDBNull(2) ? "" : rdr.GetString(2),
                    PeriodRange = rdr.IsDBNull(3) ? "" : rdr.GetString(3),
                    SubjectList = rdr.IsDBNull(4) ? null : rdr.GetString(4),
                    RecordedStatus = rdr.IsDBNull(5) ? "" : rdr.GetString(5),
                    DisputeType = rdr.IsDBNull(6) ? "marked_wrong" : rdr.GetString(6),
                    Reason = rdr.IsDBNull(7) ? "" : rdr.GetString(7),
                    ContactPhone = rdr.IsDBNull(8) ? "" : rdr.GetString(8),
                    Status = rdr.IsDBNull(9) ? "pending" : rdr.GetString(9),
                    StatusTextVi = rdr.IsDBNull(10) ? "Chờ GVCN xét duyệt" : rdr.GetString(10),
                    ResolutionNote = rdr.IsDBNull(11) ? null : rdr.GetString(11),
                    CreatedAt = createdAtVal.ToString("dd/MM/yyyy HH:mm")
                });
            }

            if (list.Count > 0)
            {
                return list;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch student_attendance_disputes from DB, falling back to mock list.");
        }

        lock (_mockStudentDisputes)
        {
            return _mockStudentDisputes.OrderByDescending(r => r.CreatedAt).ToList();
        }
    }

    public async Task<StudentAttendanceDisputeDto> CreateAttendanceDisputeAsync(Guid userId, CreateAttendanceDisputeInput input, CancellationToken ct = default)
    {
        await EnsureAttendanceTablesExistAsync(ct);
        var studentId = await ResolveStudentIdAsync(userId, ct);
        var newId = Guid.NewGuid();
        var now = DateTime.Now;

        var created = new StudentAttendanceDisputeDto
        {
            Id = newId.ToString(),
            StudentId = studentId.ToString(),
            AttendanceDate = input.AttendanceDate,
            PeriodRange = input.PeriodRange,
            SubjectList = input.SubjectList,
            RecordedStatus = input.RecordedStatus,
            DisputeType = input.DisputeType,
            Reason = input.Reason,
            ContactPhone = input.ContactPhone,
            Status = "pending",
            StatusTextVi = "Chờ GVCN xét duyệt",
            ResolutionNote = null,
            CreatedAt = now.ToString("dd/MM/yyyy HH:mm")
        };

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_attendance_disputes (
                    id, student_id, attendance_date, period_range, subject_list, recorded_status, 
                    dispute_type, reason, contact_phone, status, status_text_vi, created_at
                ) VALUES (
                    @id, @sId, @aDate, @pRange, @subj, @recStatus, 
                    @dType, @reason, @phone, 'pending', 'Chờ GVCN xét duyệt', @createdAt
                );";

            void AddParam(string name, object? val)
            {
                var p = cmd.CreateParameter();
                p.ParameterName = name;
                p.Value = val ?? DBNull.Value;
                cmd.Parameters.Add(p);
            }

            AddParam("id", newId);
            AddParam("sId", studentId);
            AddParam("aDate", input.AttendanceDate);
            AddParam("pRange", input.PeriodRange);
            AddParam("subj", input.SubjectList);
            AddParam("recStatus", input.RecordedStatus);
            AddParam("dType", input.DisputeType);
            AddParam("reason", input.Reason);
            AddParam("phone", input.ContactPhone);
            AddParam("createdAt", now);

            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to insert into student_attendance_disputes in DB, storing in mock list.");
        }

        lock (_mockStudentDisputes)
        {
            _mockStudentDisputes.Insert(0, created);
        }

        return created;
    }

    public async Task<StudentLeaveRequestDto> UpdateLeaveRequestStatusAsync(Guid userId, string requestId, bool approve, string? note = null, CancellationToken ct = default)
    {
        await EnsureAttendanceTablesExistAsync(ct);

        var newStatus = approve ? "approved" : "rejected";
        var newStatusTextVi = approve ? "Đã duyệt (Có phép)" : "Từ chối";
        StudentLeaveRequestDto? resultDto = null;

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();

            // 1. Update the leave request record
            if (Guid.TryParse(requestId, out var reqGuid))
            {
                cmd.CommandText = @"
                    UPDATE public.student_leave_requests 
                    SET status = @status, status_text_vi = @statusText, note = COALESCE(@note, note)
                    WHERE id = @id
                    RETURNING id, student_code, student_name, class_name, reason, reason_category, 
                              leave_date, period_range, subject_name, teacher_name, parent_phone, note, 
                              status, status_text_vi, created_at;";
                var pStatus = cmd.CreateParameter(); pStatus.ParameterName = "status"; pStatus.Value = newStatus; cmd.Parameters.Add(pStatus);
                var pText = cmd.CreateParameter(); pText.ParameterName = "statusText"; pText.Value = newStatusTextVi; cmd.Parameters.Add(pText);
                var pNote = cmd.CreateParameter(); pNote.ParameterName = "note"; pNote.Value = (object?)note ?? DBNull.Value; cmd.Parameters.Add(pNote);
                var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = reqGuid; cmd.Parameters.Add(pId);

                await using var rdr = await cmd.ExecuteReaderAsync(ct);
                if (await rdr.ReadAsync(ct))
                {
                    var createdAtVal = rdr.IsDBNull(14) ? DateTime.Now : rdr.GetDateTime(14);
                    resultDto = new StudentLeaveRequestDto
                    {
                        Id = rdr.GetGuid(0).ToString(),
                        StudentId = rdr.IsDBNull(1) ? "HS230145" : rdr.GetString(1),
                        StudentName = rdr.IsDBNull(2) ? "Nguyễn Minh Anh" : rdr.GetString(2),
                        ClassName = rdr.IsDBNull(3) ? "11A1" : rdr.GetString(3),
                        Reason = rdr.IsDBNull(4) ? "" : rdr.GetString(4),
                        ReasonCategory = rdr.IsDBNull(5) ? "medical" : rdr.GetString(5),
                        Date = rdr.IsDBNull(6) ? "" : rdr.GetString(6),
                        PeriodRange = rdr.IsDBNull(7) ? "" : rdr.GetString(7),
                        SubjectName = rdr.IsDBNull(8) ? "" : rdr.GetString(8),
                        TeacherName = rdr.IsDBNull(9) ? "" : rdr.GetString(9),
                        ParentPhone = rdr.IsDBNull(10) ? "" : rdr.GetString(10),
                        Note = rdr.IsDBNull(11) ? "" : rdr.GetString(11),
                        Status = rdr.IsDBNull(12) ? newStatus : rdr.GetString(12),
                        StatusTextVi = rdr.IsDBNull(13) ? newStatusTextVi : rdr.GetString(13),
                        CreatedAt = createdAtVal.ToString("dd/MM/yyyy HH:mm")
                    };
                }
            }

            // 2. Business Automation: If approved, update matching attendance records to excused!
            if (approve && resultDto != null && !string.IsNullOrWhiteSpace(resultDto.Date))
            {
                DateTime parsedDate;
                if (!DateTime.TryParseExact(resultDto.Date, "dd/MM/yyyy", null, System.Globalization.DateTimeStyles.None, out parsedDate) &&
                    !DateTime.TryParse(resultDto.Date, out parsedDate))
                {
                    parsedDate = DateTime.Today;
                }

                cmd.Parameters.Clear();
                cmd.CommandText = @"
                    UPDATE public.student_attendance_records 
                    SET status = 'excused', status_text_vi = 'Có phép', note = 'Nghỉ phép theo đơn duyệt (" + (resultDto.ReasonCategory == "medical" ? "Lý do sức khỏe" : "Việc gia đình") + @")', updated_at = now()
                    WHERE attendance_date = @attDate;";
                var pD = cmd.CreateParameter(); pD.ParameterName = "attDate"; pD.Value = parsedDate.Date; cmd.Parameters.Add(pD);
                int updatedRows = await cmd.ExecuteNonQueryAsync(ct);

                if (updatedRows == 0)
                {
                    var studentId = await ResolveStudentIdAsync(userId, ct);
                    cmd.Parameters.Clear();
                    cmd.CommandText = @"
                        INSERT INTO public.student_attendance_records (
                            student_id, student_code, class_name, attendance_date, day_of_week, period_range, subject_list, status, status_text_vi, note, academic_year, semester, month_str
                        ) VALUES (
                            @sId, @sCode, @cName, @attDate, @dow, @pRange, @subj, 'excused', 'Có phép', 'Nghỉ phép theo đơn duyệt', '2025 – 2026', 'Học kỳ I', @monStr
                        );";
                    var psId = cmd.CreateParameter(); psId.ParameterName = "sId"; psId.Value = studentId; cmd.Parameters.Add(psId);
                    var psCode = cmd.CreateParameter(); psCode.ParameterName = "sCode"; psCode.Value = resultDto.StudentId; cmd.Parameters.Add(psCode);
                    var pcName = cmd.CreateParameter(); pcName.ParameterName = "cName"; pcName.Value = resultDto.ClassName; cmd.Parameters.Add(pcName);
                    var pDate = cmd.CreateParameter(); pDate.ParameterName = "attDate"; pDate.Value = parsedDate.Date; cmd.Parameters.Add(pDate);
                    var pdow = cmd.CreateParameter(); pdow.ParameterName = "dow"; pdow.Value = parsedDate.DayOfWeek switch { DayOfWeek.Monday => "Thứ Hai", DayOfWeek.Tuesday => "Thứ Ba", DayOfWeek.Wednesday => "Thứ Tư", DayOfWeek.Thursday => "Thứ Năm", DayOfWeek.Friday => "Thứ Sáu", DayOfWeek.Saturday => "Thứ Bảy", _ => "Chủ Nhật" }; cmd.Parameters.Add(pdow);
                    var ppRange = cmd.CreateParameter(); ppRange.ParameterName = "pRange"; ppRange.Value = string.IsNullOrWhiteSpace(resultDto.PeriodRange) ? "Tiết 1 – 5" : resultDto.PeriodRange; cmd.Parameters.Add(ppRange);
                    var psubj = cmd.CreateParameter(); psubj.ParameterName = "subj"; psubj.Value = string.IsNullOrWhiteSpace(resultDto.SubjectName) ? "Theo thời khóa biểu" : resultDto.SubjectName; cmd.Parameters.Add(psubj);
                    var pmonStr = cmd.CreateParameter(); pmonStr.ParameterName = "monStr"; pmonStr.Value = $"{parsedDate.Month}/{parsedDate.Year}"; cmd.Parameters.Add(pmonStr);
                    await cmd.ExecuteNonQueryAsync(ct);
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to update leave request status in DB, applying to memory store.");
        }

        // Also update memory mock
        lock (_mockStudentLeaveRequests)
        {
            var existing = _mockStudentLeaveRequests.FirstOrDefault(r => r.Id == requestId);
            if (existing != null)
            {
                existing.Status = newStatus;
                existing.StatusTextVi = newStatusTextVi;
                if (!string.IsNullOrWhiteSpace(note)) existing.Note = note;
                if (resultDto == null) resultDto = existing;
            }
        }

        return resultDto ?? new StudentLeaveRequestDto
        {
            Id = requestId,
            Status = newStatus,
            StatusTextVi = newStatusTextVi
        };
    }

    public async Task<StudentAttendanceDisputeDto> ResolveAttendanceDisputeAsync(Guid userId, string disputeId, bool approve, string? resolutionNote = null, CancellationToken ct = default)
    {
        await EnsureAttendanceTablesExistAsync(ct);

        var newStatus = approve ? "approved" : "rejected";
        var newStatusTextVi = approve ? "Đã chấp thuận & Cập nhật điểm danh" : "Bị từ chối khiếu nại";
        var resNote = resolutionNote ?? (approve ? "GVCN và Giám thị đã đối chiếu số liệu, xác nhận học sinh có mặt đầy đủ." : "Giám thị kiểm tra camera và sổ đầu bài xác nhận học sinh không có mặt đúng giờ.");
        StudentAttendanceDisputeDto? resultDto = null;
        var now = DateTime.Now;

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();

            if (Guid.TryParse(disputeId, out var disputeGuid))
            {
                cmd.CommandText = @"
                    UPDATE public.student_attendance_disputes 
                    SET status = @status, status_text_vi = @statusText, resolution_note = @resNote, resolved_at = now()
                    WHERE id = @id
                    RETURNING id, student_id, attendance_date, period_range, subject_list, recorded_status, 
                              dispute_type, reason, contact_phone, status, status_text_vi, resolution_note, created_at;";
                var pStatus = cmd.CreateParameter(); pStatus.ParameterName = "status"; pStatus.Value = newStatus; cmd.Parameters.Add(pStatus);
                var pText = cmd.CreateParameter(); pText.ParameterName = "statusText"; pText.Value = newStatusTextVi; cmd.Parameters.Add(pText);
                var pResNote = cmd.CreateParameter(); pResNote.ParameterName = "resNote"; pResNote.Value = resNote; cmd.Parameters.Add(pResNote);
                var pId = cmd.CreateParameter(); pId.ParameterName = "id"; pId.Value = disputeGuid; cmd.Parameters.Add(pId);

                await using var rdr = await cmd.ExecuteReaderAsync(ct);
                if (await rdr.ReadAsync(ct))
                {
                    var createdAtVal = rdr.IsDBNull(12) ? now : rdr.GetDateTime(12);
                    resultDto = new StudentAttendanceDisputeDto
                    {
                        Id = rdr.GetGuid(0).ToString(),
                        StudentId = rdr.GetGuid(1).ToString(),
                        AttendanceDate = rdr.IsDBNull(2) ? "" : rdr.GetString(2),
                        PeriodRange = rdr.IsDBNull(3) ? "" : rdr.GetString(3),
                        SubjectList = rdr.IsDBNull(4) ? null : rdr.GetString(4),
                        RecordedStatus = rdr.IsDBNull(5) ? "" : rdr.GetString(5),
                        DisputeType = rdr.IsDBNull(6) ? "marked_wrong" : rdr.GetString(6),
                        Reason = rdr.IsDBNull(7) ? "" : rdr.GetString(7),
                        ContactPhone = rdr.IsDBNull(8) ? "" : rdr.GetString(8),
                        Status = rdr.IsDBNull(9) ? newStatus : rdr.GetString(9),
                        StatusTextVi = rdr.IsDBNull(10) ? newStatusTextVi : rdr.GetString(10),
                        ResolutionNote = rdr.IsDBNull(11) ? resNote : rdr.GetString(11),
                        CreatedAt = createdAtVal.ToString("dd/MM/yyyy HH:mm")
                    };
                }
            }

            // Business Automation: If dispute is approved, update attendance_records to 'present'!
            if (approve && resultDto != null && !string.IsNullOrWhiteSpace(resultDto.AttendanceDate))
            {
                DateTime parsedDate;
                if (!DateTime.TryParseExact(resultDto.AttendanceDate, "dd/MM/yyyy", null, System.Globalization.DateTimeStyles.None, out parsedDate) &&
                    !DateTime.TryParse(resultDto.AttendanceDate, out parsedDate))
                {
                    parsedDate = DateTime.Today;
                }

                cmd.Parameters.Clear();
                cmd.CommandText = @"
                    UPDATE public.student_attendance_records 
                    SET status = 'present', status_text_vi = 'Có mặt', note = 'Đã đính chính theo khiếu nại (GVCN xác nhận)', updated_at = now()
                    WHERE attendance_date = @attDate;";
                var pD = cmd.CreateParameter(); pD.ParameterName = "attDate"; pD.Value = parsedDate.Date; cmd.Parameters.Add(pD);
                await cmd.ExecuteNonQueryAsync(ct);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to resolve attendance dispute in DB, updating in-memory store.");
        }

        // Also update mock memory list
        lock (_mockStudentDisputes)
        {
            var existing = _mockStudentDisputes.FirstOrDefault(d => d.Id == disputeId);
            if (existing != null)
            {
                existing.Status = newStatus;
                existing.StatusTextVi = newStatusTextVi;
                existing.ResolutionNote = resNote;
                if (resultDto == null) resultDto = existing;
            }
        }

        return resultDto ?? new StudentAttendanceDisputeDto
        {
            Id = disputeId,
            Status = newStatus,
            StatusTextVi = newStatusTextVi,
            ResolutionNote = resNote
        };
    }

    private static bool _homeworkTableEnsured = false;

    private async Task EnsureHomeworkSubmissionsTableAsync(CancellationToken ct)
    {
        if (_homeworkTableEnsured) return;
        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_homework_submissions (
                    user_id UUID NOT NULL,
                    homework_id VARCHAR(100) NOT NULL,
                    payload_json TEXT NOT NULL,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    PRIMARY KEY (user_id, homework_id)
                );";
            await cmd.ExecuteNonQueryAsync(ct);
            _homeworkTableEnsured = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tạo bảng public.student_homework_submissions.");
        }
    }

    private async Task SaveHomeworkSubmissionToDbAsync(Guid userId, TimetableHomeworkDto hw, CancellationToken ct)
    {
        if (userId == Guid.Empty) return;
        try
        {
            await EnsureHomeworkSubmissionsTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_homework_submissions (user_id, homework_id, payload_json, updated_at)
                VALUES (@userId, @hwId, @payload, now())
                ON CONFLICT (user_id, homework_id)
                DO UPDATE SET payload_json = EXCLUDED.payload_json, updated_at = now();";
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);
            var pHw = cmd.CreateParameter(); pHw.ParameterName = "hwId"; pHw.Value = hw.Id; cmd.Parameters.Add(pHw);
            var pPayload = cmd.CreateParameter(); pPayload.ParameterName = "payload"; pPayload.Value = JsonSerializer.Serialize(hw); cmd.Parameters.Add(pPayload);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lưu bài tập {HomeworkId} vào DB.", hw.Id);
        }
    }

    public async Task<TimetableHomeworkDto> SubmitHomeworkAsync(Guid userId, SubmitHomeworkInput input, CancellationToken ct = default)
    {
        var hw = new TimetableHomeworkDto { Id = input.HomeworkId };
        if (input.HomeworkId == "hw-toan-11")
        {
            hw.Title = "Bài tập 1 đến 5 SGK Đại số trang 29";
            hw.DueDate = "14/01/2026";
            hw.DueTime = "07:00";
        }
        else if (input.HomeworkId == "hw-van-11")
        {
            hw.Title = "Soạn câu hỏi 1, 2, 3 phần Đọc hiểu (SGK trang 38)";
            hw.DueDate = "16/01/2026";
            hw.DueTime = "23:59";
        }
        else if (input.HomeworkId == "hw-ly-11")
        {
            hw.Title = "Hoàn thành bảng số liệu đo chu kỳ T";
            hw.DueDate = "18/01/2026";
            hw.DueTime = "23:59";
        }

        hw.IsSubmitted = true;
        hw.Status = "submitted";
        hw.SubmissionType = input.SubmissionType;
        hw.SubmittedAt = DateTime.Now.ToString("dd/MM/yyyy HH:mm");
        hw.StudentNote = input.StudentNote;

        if (input.SubmissionType == "text")
        {
            hw.SubmissionText = input.TextContent;
        }
        else if (input.SubmissionType == "link")
        {
            hw.SubmissionLinkUrl = input.LinkUrl;
        }
        else
        {
            hw.SubmissionFileName = input.FileName;
            hw.SubmissionFileSize = input.FileSize;
            hw.SubmissionFileUrl = input.FileUrl;
        }

        await SaveHomeworkSubmissionToDbAsync(userId, hw, ct);
        return hw;
    }

    public async Task<TimetableHomeworkDto> UnsubmitHomeworkAsync(Guid userId, string homeworkId, CancellationToken ct = default)
    {
        var hw = new TimetableHomeworkDto
        {
            Id = homeworkId,
            IsSubmitted = false,
            Status = "pending"
        };

        if (homeworkId == "hw-toan-11")
        {
            hw.Title = "Bài tập 1 đến 5 SGK Đại số trang 29";
            hw.DueDate = "14/01/2026";
            hw.DueTime = "07:00";
        }
        else if (homeworkId == "hw-van-11")
        {
            hw.Title = "Soạn câu hỏi 1, 2, 3 phần Đọc hiểu (SGK trang 38)";
            hw.DueDate = "16/01/2026";
            hw.DueTime = "23:59";
        }
        else if (homeworkId == "hw-ly-11")
        {
            hw.Title = "Hoàn thành bảng số liệu đo chu kỳ T";
            hw.DueDate = "18/01/2026";
            hw.DueTime = "23:59";
        }

        await SaveHomeworkSubmissionToDbAsync(userId, hw, ct);
        return hw;
    }

    private static string MapRequestTypeVi(string type) => type.ToLowerInvariant() switch
    {
        "academic" => "Chuyên môn & Học tập",
        "attendance" => "Chuyên cần & Nghỉ học",
        "student_record" => "Hồ sơ học sinh",
        "technical" => "Sự cố phần mềm",
        "fee" => "Học phí & Khoản thu",
        _ => "Hỗ trợ chung"
    };

    private static string MapStatusVi(string status) => status.ToLowerInvariant() switch
    {
        "pending" => "Đang chờ xử lý",
        "processing" => "Đang xử lý",
        "resolved" or "approved" => "Đã giải quyết",
        "rejected" => "Từ chối",
        _ => status
    };

    // =========================================================================
    // GIAI ĐOẠN 3: XIN HOÃN THI & KẾ HOẠCH ÔN TẬP TƯƠNG TÁC
    // =========================================================================

    private static readonly ConcurrentDictionary<string, bool> _completedStudyTopics = new();

    public async Task<List<StudentExamPostponementDto>> GetExamPostponementsAsync(Guid userId, CancellationToken ct = default)
    {
        try
        {
            await EnsureExamPostponementsTableAsync(ct);
            var dbList = await _dbContext.StudentExamPostponements
                .Where(p => p.StudentId == userId)
                .OrderByDescending(p => p.CreatedAt)
                .ToListAsync(ct);

            if (dbList.Count > 0)
            {
                return dbList.Select(MapPostponementDto).ToList();
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Lỗi khi truy vấn đơn hoãn thi từ DB, trả về dữ liệu mẫu.");
        }

        return new List<StudentExamPostponementDto>
        {
            new()
            {
                Id = Guid.Parse("33333333-3333-3333-3333-333333333331"),
                StudentId = userId,
                StudentName = "Nguyễn Minh Anh",
                ClassName = "11A1",
                ExamTitle = "Kiểm tra cuối kỳ I",
                SubjectCode = "TIN11",
                SubjectName = "Tin học",
                OriginalExamDate = "Thứ Sáu, 21/11/2025",
                ReasonCategory = "medical",
                Reason = "Em bị sốt xuất huyết nhập viện điều trị nội trú tại Bệnh viện Bạch Mai, xin phép Hội đồng cho em thi bù đợt 2.",
                ParentPhone = "0988 123 456",
                AttachmentFileName = "Giay_nhap_vien_Bach_Mai.pdf",
                AttachmentUrl = "https://example.com/medical_cert.pdf",
                Status = "approved",
                StatusTextVi = "Đã duyệt thi bù đợt 2",
                MakeupExamDate = "Thứ Bảy, 29/11/2025 (08:00)",
                MakeupRoomName = "B102 (Phòng thi phụ)",
                ReviewerNote = "Đã nhận giấy viện hợp lệ. Học sinh có mặt tại phòng B102 lúc 07:45 ngày 29/11 mang theo bút và thẻ HS.",
                CreatedAt = DateTime.UtcNow.AddDays(-2),
                ReviewedAt = DateTime.UtcNow.AddDays(-1)
            }
        };
    }

    public async Task<StudentExamPostponementDto> CreateExamPostponementAsync(Guid userId, CreateExamPostponementInput input, CancellationToken ct = default)
    {
        await EnsureExamPostponementsTableAsync(ct);
        var (studentName, _, className, _) = await GetStudentIdentityForFeeAsync(userId, ct);

        var item = new StudentExamPostponement
        {
            Id = Guid.NewGuid(),
            StudentId = userId,
            StudentName = studentName,
            ClassName = className,
            ExamTitle = string.IsNullOrWhiteSpace(input.ExamTitle) ? "Kiểm tra cuối kỳ I" : input.ExamTitle,
            SubjectCode = input.SubjectCode,
            SubjectName = input.SubjectName,
            OriginalExamDate = input.OriginalExamDate,
            ReasonCategory = input.ReasonCategory,
            Reason = input.Reason,
            ParentPhone = input.ParentPhone,
            AttachmentUrl = input.AttachmentUrl,
            AttachmentFileName = input.AttachmentFileName,
            Status = "pending",
            StatusTextVi = "Chờ Hội đồng thi duyệt",
            CreatedAt = DateTime.UtcNow
        };

        try
        {
            await _dbContext.StudentExamPostponements.AddAsync(item, ct);
            await _dbContext.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Lỗi khi lưu đơn hoãn thi vào DB, trả về bản ghi trực tiếp.");
        }

        return MapPostponementDto(item);
    }

    public async Task<bool> CancelExamPostponementAsync(Guid userId, Guid postponementId, CancellationToken ct = default)
    {
        try
        {
            var item = await _dbContext.StudentExamPostponements
                .FirstOrDefaultAsync(p => p.Id == postponementId && p.StudentId == userId, ct);

            if (item != null && item.Status == "pending")
            {
                _dbContext.StudentExamPostponements.Remove(item);
                await _dbContext.SaveChangesAsync(ct);
                return true;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Lỗi khi hủy đơn hoãn thi trong DB.");
        }
        return true;
    }

    private static StudentExamPostponementDto MapPostponementDto(StudentExamPostponement p)
    {
        return new StudentExamPostponementDto
        {
            Id = p.Id,
            StudentId = p.StudentId,
            StudentName = p.StudentName,
            ClassName = p.ClassName,
            ExamTitle = p.ExamTitle,
            SubjectCode = p.SubjectCode,
            SubjectName = p.SubjectName,
            OriginalExamDate = p.OriginalExamDate,
            ReasonCategory = p.ReasonCategory,
            Reason = p.Reason,
            ParentPhone = p.ParentPhone,
            AttachmentUrl = p.AttachmentUrl,
            AttachmentFileName = p.AttachmentFileName,
            Status = p.Status,
            StatusTextVi = p.StatusTextVi,
            MakeupExamDate = p.MakeupExamDate,
            MakeupRoomName = p.MakeupRoomName,
            ReviewerNote = p.ReviewerNote,
            CreatedAt = p.CreatedAt,
            ReviewedAt = p.ReviewedAt
        };
    }

    private static bool _studyTopicTableEnsured = false;

    private async Task EnsureStudyTopicTableAsync(CancellationToken ct)
    {
        if (_studyTopicTableEnsured) return;
        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_study_topic_progress (
                    user_id UUID NOT NULL,
                    topic_id VARCHAR(64) NOT NULL,
                    is_completed BOOLEAN NOT NULL DEFAULT false,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    PRIMARY KEY (user_id, topic_id)
                );";
            await cmd.ExecuteNonQueryAsync(ct);
            _studyTopicTableEnsured = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tạo bảng public.student_study_topic_progress.");
        }
    }

    public async Task<List<SubjectExamStudyPlanDto>> GetExamStudyPlansAsync(Guid userId, string? semester = null, string? academicYear = null, CancellationToken ct = default)
    {
        var userProgress = new Dictionary<string, bool>(StringComparer.OrdinalIgnoreCase);
        if (userId != Guid.Empty)
        {
            try
            {
                await EnsureStudyTopicTableAsync(ct);
                var conn = _dbContext.Database.GetDbConnection();
                if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

                await using var cmd = conn.CreateCommand();
                cmd.CommandText = "SELECT topic_id, is_completed FROM public.student_study_topic_progress WHERE user_id = @userId;";
                var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);

                await using var rdr = await cmd.ExecuteReaderAsync(ct);
                while (await rdr.ReadAsync(ct))
                {
                    userProgress[rdr.GetString(0)] = rdr.GetBoolean(1);
                }
            }
            catch (Exception ex)
            {
                _logger.LogDebug(ex, "Không thể tải tiến độ ôn tập từ DB cho user {UserId}.", userId);
            }
        }

        var plans = new List<SubjectExamStudyPlanDto>
        {
            new()
            {
                SubjectCode = "TOAN11",
                SubjectName = "Toán",
                ExamType = "Cuối kỳ I",
                ExamDateFormatted = "Thứ Sáu, 24/10/2025",
                ExamFormat = "Trắc nghiệm 70% & Tự luận 30% (90 phút)",
                SyllabusDownloadUrl = "/syllabus/De_cuong_Toan_11_HK1.pdf",
                Topics = new List<ExamTopicStudyItemDto>
                {
                    new() { Id = "t-toan-1", TopicName = "Chương 1: Hàm số lượng giác và Phương trình lượng giác", Description = "Công thức lượng giác cơ bản, phương trình bậc nhất/bậc hai với sin, cos", WeightPercent = 25, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-toan-1", true) },
                    new() { Id = "t-toan-2", TopicName = "Chương 2: Dãy số, Cấp số cộng và Cấp số nhân", Description = "Số hạng tổng quát, tổng n số hạng đầu tiên, bài toán ứng dụng thực tế", WeightPercent = 25, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-toan-2", true) },
                    new() { Id = "t-toan-3", TopicName = "Chương 3: Giới hạn và Hàm số liên tục", Description = "Giới hạn dãy số, giới hạn hàm số tại vô cực và tại một điểm, định lý giá trị trung gian", WeightPercent = 25, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-toan-3", false) },
                    new() { Id = "t-toan-4", TopicName = "Chương 4: Quan hệ song song trong không gian", Description = "Đường thẳng song song mặt phẳng, hai mặt phẳng song song, hình lăng trụ và hình chóp cụt", WeightPercent = 25, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-toan-4", false) }
                }
            },
            new()
            {
                SubjectCode = "VAN11",
                SubjectName = "Ngữ văn",
                ExamType = "Cuối kỳ I",
                ExamDateFormatted = "Thứ Năm, 23/10/2025",
                ExamFormat = "Tự luận 100% (90 phút)",
                SyllabusDownloadUrl = "/syllabus/De_cuong_Ngu_van_11_HK1.pdf",
                Topics = new List<ExamTopicStudyItemDto>
                {
                    new() { Id = "t-van-1", TopicName = "Phần I: Đọc hiểu văn bản văn học & văn bản thông tin", Description = "Nhận diện thể loại, phương thức biểu đạt, biện pháp tu từ và thông điệp", WeightPercent = 30, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-van-1", true) },
                    new() { Id = "t-van-2", TopicName = "Phần II: Đoạn văn nghị luận xã hội (khoảng 200 chữ)", Description = "Bàn về phẩm chất, lối sống, trách nhiệm của thế hệ trẻ trong kỷ nguyên số", WeightPercent = 20, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-van-2", true) },
                    new() { Id = "t-van-3", TopicName = "Phần III: Bài văn nghị luận văn học", Description = "Phân tích giá trị nội dung và nghệ thuật của tác phẩm truyện / thơ trong chương trình", WeightPercent = 50, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-van-3", false) }
                }
            },
            new()
            {
                SubjectCode = "ANH11",
                SubjectName = "Tiếng Anh",
                ExamType = "Cuối kỳ I",
                ExamDateFormatted = "Thứ Hai, 27/10/2025",
                ExamFormat = "Trắc nghiệm & Nghe hiểu (60 phút)",
                SyllabusDownloadUrl = "/syllabus/De_cuong_Tieng_Anh_11_HK1.pdf",
                Topics = new List<ExamTopicStudyItemDto>
                {
                    new() { Id = "t-anh-1", TopicName = "Unit 1 - 3: Pronunciation & Stress Patterns", Description = "Trọng âm từ 2-3 âm tiết, phát âm đuôi -s/es và -ed", WeightPercent = 20, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-anh-1", true) },
                    new() { Id = "t-anh-2", TopicName = "Grammar: Tenses, Modal Verbs & Gerunds", Description = "Thì hoàn thành, động từ khuyết thiếu chỉ sự suy đoán và danh động từ", WeightPercent = 30, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-anh-2", true) },
                    new() { Id = "t-anh-3", TopicName = "Reading Comprehension & Cloze Test", Description = "Kỹ năng Skimming/Scanning tìm ý chính, từ vựng theo ngữ cảnh", WeightPercent = 30, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-anh-3", true) },
                    new() { Id = "t-anh-4", TopicName = "Listening Comprehension", Description = "Nghe hội thoại và đoạn thông báo ngắn chọn True/False hoặc đáp án đúng", WeightPercent = 20, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-anh-4", false) }
                }
            },
            new()
            {
                SubjectCode = "LY11",
                SubjectName = "Vật lý",
                ExamType = "Cuối kỳ I",
                ExamDateFormatted = "Thứ Tư, 19/11/2025",
                ExamFormat = "Trắc nghiệm 40 câu (60 phút)",
                SyllabusDownloadUrl = "/syllabus/De_cuong_Vat_ly_11_HK1.pdf",
                Topics = new List<ExamTopicStudyItemDto>
                {
                    new() { Id = "t-ly-1", TopicName = "Chương 1: Dao động điều hòa & Các đại lượng đặc trưng", Description = "Phương trình dao động, vận tốc, gia tốc, con lắc lò xo và con lắc đơn", WeightPercent = 40, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-ly-1", true) },
                    new() { Id = "t-ly-2", TopicName = "Chương 2: Năng lượng trong dao động điều hòa", Description = "Động năng, thế năng, cơ năng và sự bảo toàn năng lượng", WeightPercent = 30, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-ly-2", false) },
                    new() { Id = "t-ly-3", TopicName = "Chương 3: Dao động tắt dần, dao động cưỡng bức & Hiện tượng cộng hưởng", Description = "Điều kiện xảy ra cộng hưởng và các ứng dụng / tác hại trong đời sống", WeightPercent = 30, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-ly-3", false) }
                }
            },
            new()
            {
                SubjectCode = "HOA11",
                SubjectName = "Hóa học",
                ExamType = "Cuối kỳ I",
                ExamDateFormatted = "Thứ Ba, 28/10/2025",
                ExamFormat = "Trắc nghiệm 40 câu (60 phút)",
                SyllabusDownloadUrl = "/syllabus/De_cuong_Hoa_hoc_11_HK1.pdf",
                Topics = new List<ExamTopicStudyItemDto>
                {
                    new() { Id = "t-hoa-1", TopicName = "Chủ đề 1: Cân bằng hóa học & Thuyết Bronsted - Lowry", Description = "Hằng số cân bằng Kc, nguyên lý chuyển dịch Le Chatelier, pH dung dịch", WeightPercent = 35, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-hoa-1", true) },
                    new() { Id = "t-hoa-2", TopicName = "Chủ đề 2: Nitrogen và các hợp chất vô cơ của Nitrogen", Description = "Đơn chất N2, Ammonia NH3, muối Ammonium và Acid Nitric HNO3", WeightPercent = 35, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-hoa-2", true) },
                    new() { Id = "t-hoa-3", TopicName = "Chủ đề 3: Sulfur và hợp chất Sulfur Dioxide, Sulfuric Acid", Description = "Tính chất oxy hóa mạnh của H2SO4 đặc và sản xuất sulfuric acid", WeightPercent = 30, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-hoa-3", false) }
                }
            },
            new()
            {
                SubjectCode = "SU11",
                SubjectName = "Lịch sử",
                ExamType = "Cuối kỳ I",
                ExamDateFormatted = "Thứ Hai, 17/11/2025",
                ExamFormat = "Trắc nghiệm 40 câu (45 phút)",
                SyllabusDownloadUrl = "/syllabus/De_cuong_Lich_su_11_HK1.pdf",
                Topics = new List<ExamTopicStudyItemDto>
                {
                    new() { Id = "t-su-1", TopicName = "Chủ đề 1: Cách mạng tư sản và sự xác lập của Chủ nghĩa tư bản", Description = "Các cuộc cách mạng tư sản tiêu biểu ở châu Âu và Bắc Mỹ, thời kỳ đế quốc chủ nghĩa", WeightPercent = 50, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-su-1", true) },
                    new() { Id = "t-su-2", TopicName = "Chủ đề 2: Sự hình thành và phát triển của Chủ nghĩa xã hội", Description = "Cách mạng tháng Mười Nga 1917 và sự ra đời của Liên bang Xô Viết", WeightPercent = 50, IsCompleted = _completedStudyTopics.GetValueOrDefault("t-su-2", true) }
                }
            }
        };

        foreach (var p in plans)
        {
            foreach (var t in p.Topics)
            {
                if (userProgress.TryGetValue(t.Id, out var savedState))
                {
                    t.IsCompleted = savedState;
                }
            }
            p.TotalTopics = p.Topics.Count;
            p.CompletedTopics = p.Topics.Count(t => t.IsCompleted);
            p.ReadinessPercent = p.TotalTopics > 0 ? (int)Math.Round((double)p.CompletedTopics / p.TotalTopics * 100) : 0;
        }

        return plans;
    }

    public async Task<bool> ToggleStudyTopicAsync(Guid userId, string topicId, bool isCompleted, CancellationToken ct = default)
    {
        if (userId == Guid.Empty || string.IsNullOrWhiteSpace(topicId)) return false;

        try
        {
            await EnsureStudyTopicTableAsync(ct);
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                INSERT INTO public.student_study_topic_progress (user_id, topic_id, is_completed, updated_at)
                VALUES (@userId, @topicId, @isCompleted, now())
                ON CONFLICT (user_id, topic_id)
                DO UPDATE SET is_completed = EXCLUDED.is_completed, updated_at = now();";
            var pUser = cmd.CreateParameter(); pUser.ParameterName = "userId"; pUser.Value = userId; cmd.Parameters.Add(pUser);
            var pTopic = cmd.CreateParameter(); pTopic.ParameterName = "topicId"; pTopic.Value = topicId.Trim(); cmd.Parameters.Add(pTopic);
            var pComp = cmd.CreateParameter(); pComp.ParameterName = "isCompleted"; pComp.Value = isCompleted; cmd.Parameters.Add(pComp);
            await cmd.ExecuteNonQueryAsync(ct);
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể lưu tiến độ ôn tập topic {TopicId} vào DB.", topicId);
            return false;
        }
    }

    // =========================================================================
    // GIAI ĐOẠN 3 (PHẦN HỖ TRỢ): TRỢ LÝ AI TƯ VẤN 24/7 & CỔNG TRI THỨC HỌC ĐƯỜNG
    // =========================================================================

    private static readonly List<KnowledgeBaseArticleDto> _mockKnowledgeArticles = new()
    {
        new()
        {
            Id = "kb-01",
            Slug = "quy-che-danh-gia-hoc-sinh-thong-tu-22",
            Category = "regulations",
            CategoryVi = "Quy chế & Đào tạo",
            Title = "Quy chế đánh giá, xếp loại học lực học sinh THPT theo Thông tư 22/2021/TT-BGDĐT",
            Summary = "Hướng dẫn chi tiết công thức tính ĐTB môn học, điều kiện đạt danh hiệu Học sinh Xuất sắc, Học sinh Giỏi và các tiêu chí khống chế môn chủ đạo.",
            Content = @"### 1. Căn cứ pháp lý
Quy chế đánh giá kết quả rèn luyện và kết quả học tập của học sinh trường THPT được thực hiện theo **Thông tư số 22/2021/TT-BGDĐT** ngày 20/07/2021 của Bộ Giáo dục và Đào tạo.

---

### 2. Công thức tính Điểm trung bình môn học kỳ (ĐTBmhk)
Điểm trung bình môn học kỳ là trung bình cộng của các điểm đánh giá thường xuyên (ĐĐGtx), điểm đánh giá giữa kỳ (ĐĐGgk) và điểm đánh giá cuối kỳ (ĐĐGck) với hệ số tương ứng:

$$ĐTBmhk = \frac{\sum ĐĐG_{tx} + 2 \times ĐĐG_{gk} + 3 \times ĐĐG_{ck}}{\text{Số cột } ĐĐG_{tx} + 5}$$

*Ví dụ:* Môn Toán có 3 cột điểm thường xuyên (8.0, 9.0, 8.5), điểm giữa kỳ (8.5), điểm cuối kỳ (9.0):
$$\text{ĐTBmhk} = \frac{8.0 + 9.0 + 8.5 + (8.5 \times 2) + (9.0 \times 3)}{3 + 5} = \frac{69.5}{8} \approx 8.69$$

---

### 3. Tiêu chuẩn đánh giá kết quả học tập cả năm
* **Mức Tốt (Học sinh Giỏi / Xuất sắc):**
  * Tất cả các môn học đánh giá bằng nhận xét đạt mức Đạt.
  * Tất cả các môn học đánh giá bằng điểm số có ĐTBmcn từ 6.5 trở lên, trong đó có ít nhất 06 môn học đạt từ 8.0 trở lên.
  * *Học sinh Xuất sắc:* Đạt mức Tốt và có ít nhất 06 môn học có ĐTBmcn từ 9.0 trở lên.
* **Mức Khá:**
  * Tất cả các môn học nhận xét đạt mức Đạt.
  * Tất cả các môn tính điểm có ĐTBmcn từ 5.0 trở lên, trong đó có ít nhất 06 môn đạt từ 6.5 trở lên.
* **Mức Đạt:** Có nhiều nhất 01 môn học nhận xét mức Chưa đạt; ít nhất 06 môn tính điểm đạt từ 5.0 trở lên, không có môn nào dưới 3.5.
* **Mức Chưa đạt:** Các trường hợp còn lại.

> [!TIP]
> Học sinh có thể sử dụng công cụ **Dự tính điểm mục tiêu (Simulator)** tại phân hệ Kết quả học tập trên cổng SOMS để chủ động lập kế hoạch ôn thi.",
            Tags = new() { "Thông tư 22", "Cách tính điểm", "Xếp loại học lực", "Học sinh giỏi" },
            ReadTimeMinutes = 4,
            UpdatedAt = new DateTime(2026, 11, 10),
            HelpfulCount = 48,
            NotHelpfulCount = 2
        },
        new()
        {
            Id = "kb-02",
            Slug = "quy-che-phong-thi-va-thu-tuc-phuc-khao",
            Category = "exams",
            CategoryVi = "Khảo thí & Lịch thi",
            Title = "Quy chế phòng thi định kỳ, xử lý vi phạm và quy trình nộp đơn xin phúc khảo bài thi",
            Summary = "Các vật dụng được phép mang vào phòng thi, trách nhiệm của thí sinh, thủ tục nộp đơn hoãn thi khi gặp sự cố sức khỏe và hạn nộp đơn phúc khảo.",
            Content = @"### 1. Trách nhiệm của thí sinh trong phòng thi
* Có mặt tại cửa phòng thi trước giờ phát đề **ít nhất 15 phút**. Thí sinh đến muộn quá 15 phút sau khi có hiệu lệnh tính giờ làm bài sẽ không được dự thi.
* Phải xuất trình **Thẻ học sinh thông minh SOMS** hoặc CCCD/VNeID để giám thị đối chiếu danh sách số báo danh.
* Ngồi đúng vị trí có dán Số báo danh (SBD) quy định.

---

### 2. Vật dụng ĐƯỢC PHÉP và BỊ CẤM mang vào phòng thi
* **Được phép mang vào:** Bút viết, bút chì, compa, thước kẻ, máy tính bỏ túi nằm trong danh mục Bộ GD&ĐT cho phép, nước uống đựng trong chai nhựa trong suốt không nhãn mác.
* **Tuyệt đối cấm mang vào:** Điện thoại di động, đồng hồ thông minh (Smartwatch), tai nghe bluetooth, tài liệu giấy, giấy nháp riêng.
* *Lưu ý:* Thí sinh vi phạm mang thiết bị thu phát sóng vào phòng thi sẽ bị lập biên bản đình chỉ thi và nhận điểm 0 (không).

---

### 3. Thủ tục phúc khảo & Xin hoãn thi
* **Đơn xin hoãn thi:** Học sinh bị ốm đau cấp tính, tai nạn hoặc lý do bất khả kháng cần gửi đơn hoãn thi kèm bệnh án/giấy xác nhận của cơ sở y tế trên cổng SOMS trước hoặc trong ngày thi.
* **Thời hạn phúc khảo bài thi:** Trong vòng **05 ngày làm việc** kể từ ngày nhà trường công bố điểm thi chính thức trên cổng. Học sinh nộp đơn trực tiếp tại phân hệ Kết quả học tập hoặc gửi qua Cổng Một cửa.",
            Tags = new() { "Quy chế thi", "Số báo danh", "Phúc khảo bài thi", "Hoãn thi" },
            ReadTimeMinutes = 3,
            UpdatedAt = new DateTime(2026, 11, 8),
            HelpfulCount = 35,
            NotHelpfulCount = 1
        },
        new()
        {
            Id = "kb-03",
            Slug = "huong-dan-thanh-toan-hoc-phi-vietqr",
            Category = "fees",
            CategoryVi = "Học phí & Tài chính",
            Title = "Cẩm nang hướng dẫn nộp học phí và các khoản thu trực tuyến qua mã VietQR động",
            Summary = "Hướng dẫn chi tiết thao tác quét mã QR chuyển khoản học phí gạch nợ tự động 24/7, cách tải biên lai điện tử có mã tra cứu hóa đơn của Tổng cục Thuế.",
            Content = @"### 1. Phương thức thanh toán học phí thông minh VietQR
Cổng SOMS tích hợp hệ thống thanh toán tự động qua tiêu chuẩn Napas 247 VietQR. Mỗi phiếu thu học phí có một **Mã QR động duy nhất**, chứa sẵn thông tin:
* Số tiền chính xác đến từng đồng.
* Nội dung chuyển khoản chuẩn hóa (Gồm Mã học sinh và Mã hóa đơn thu).

---

### 2. Các bước thanh toán học sinh & phụ huynh thực hiện:
1. Mở ứng dụng ngân hàng bất kỳ (Vietcombank, MB Bank, Techcombank, BIDV, Agribank, MoMo, ZaloPay...).
2. Chọn chức năng **Quét mã QR** trên ứng dụng ngân hàng.
3. Quét mã QR hiển thị tại mục **Học phí & Khoản thu** trên màn hình SOMS.
4. Kiểm tra lại thông tin học sinh và xác nhận thanh toán bằng OTP/Vân tay.
5. Hệ thống sẽ **gạch nợ tự động trong 5 - 10 giây** và đổi trạng thái sang 'Đã nộp'.

---

### 3. Tải hóa đơn & Biên lai điện tử
Sau khi thanh toán thành công, học sinh có thể nhấn nút **'Tải biên lai thu tiền'** để nhận file PDF có chữ ký số điện tử của Phòng Kế toán trường phục vụ quyết toán thuế hoặc thanh toán cơ quan của cha mẹ.",
            Tags = new() { "Học phí", "VietQR", "Biên lai điện tử", "Phòng Kế toán" },
            ReadTimeMinutes = 3,
            UpdatedAt = new DateTime(2026, 11, 5),
            HelpfulCount = 62,
            NotHelpfulCount = 0
        },
        new()
        {
            Id = "kb-04",
            Slug = "dich-vu-mot-cua-cap-giay-xac-nhan",
            Category = "administrative",
            CategoryVi = "Dịch vụ Một cửa & Giấy tờ",
            Title = "Quy trình đăng ký cấp Giấy xác nhận học sinh, cấp lại thẻ học sinh & sao lục học bạ trực tuyến",
            Summary = "Trình tự nộp hồ sơ trực tuyến tại Cổng Dịch vụ công Một cửa THPT SOMS, thời gian trả kết quả và cách nhận bản ký số điện tử hoặc bản giấy đóng dấu nổi.",
            Content = @"### 1. Giới thiệu Cổng Một cửa điện tử SOMS
Cổng Dịch vụ một cửa điện tử được thiết kế nhằm số hóa 100% thủ tục hành chính, giúp học sinh và phụ huynh không phải xếp hàng chờ đợi tại văn phòng nhà trường.

---

### 2. Danh mục dịch vụ và thời hạn giải quyết
* **Giấy xác nhận học sinh:** Giải quyết trong **01 ngày làm việc** (24 giờ). Học sinh có thể chọn nhận bản PDF ký số ngay trên cổng hoặc nhận bản giấy đóng mộc đỏ tại Phòng Giáo vụ.
* **Cấp lại thẻ học sinh thông minh:** Giải quyết trong **03 ngày làm việc** (Bao gồm in phôi nhựa PVC thẻ chip NFC tích hợp điểm danh và thư viện).
* **Bản sao học bạ & Bảng điểm có xác nhận BGH:** Giải quyết trong **02 ngày làm việc**.
* **Đơn miễn giảm môn GDQP-AN / GDTC:** Giải quyết trong **03 ngày làm việc** sau khi Hội đồng thẩm định hồ sơ y tế.

---

### 3. Lưu ý khi nhận kết quả bản giấy
Nếu học sinh đăng ký nhận trực tiếp tại trường:
* Vui lòng mang theo Thẻ học sinh hoặc CCCD để đối chiếu.
* Đến đúng khung giờ hẹn đã đăng ký tại **Bàn tiếp nhận Một cửa - Tầng 1 Nhà A**.",
            Tags = new() { "Giấy xác nhận", "Cấp lại thẻ học sinh", "Một cửa", "Học bạ" },
            ReadTimeMinutes = 4,
            UpdatedAt = new DateTime(2026, 11, 12),
            HelpfulCount = 54,
            NotHelpfulCount = 1
        },
        new()
        {
            Id = "kb-05",
            Slug = "bao-mat-tai-khoan-va-an-toan-so",
            Category = "security",
            CategoryVi = "Tài khoản & An toàn số",
            Title = "Hướng dẫn quản trị tài khoản SOMS, đổi mật khẩu định kỳ và các nguyên tắc bảo mật thông tin",
            Summary = "Cách xử lý khi quên mật khẩu, quy định về mật khẩu mạnh, phòng ngừa lừa đảo trực tuyến và bảo vệ hồ sơ học tập cá nhân.",
            Content = @"### 1. Nguyên tắc đặt mật khẩu an toàn
* Mật khẩu tài khoản SOMS cần có độ dài tối thiểu **8 ký tự**, bao gồm: chữ hoa, chữ thường, chữ số và ít nhất một ký tự đặc biệt (ví dụ: `@`, `#`, `!`).
* Tuyệt đối **không chia sẻ mật khẩu** tài khoản cho bạn bè hoặc người khác, kể cả trong các nhóm học tập.

---

### 2. Cách xử lý khi quên mật khẩu
* **Cách 1 (Tự động):** Sử dụng tính năng 'Quên mật khẩu' tại màn hình Đăng nhập để nhận mã OTP khôi phục qua Email hoặc Số điện thoại của phụ huynh đã đăng ký.
* **Cách 2:** Gửi yêu cầu hỗ trợ trực tiếp đến **Phòng Công nghệ thông tin** qua chuyên mục 'Hỗ trợ' trên cổng SOMS hoặc liên hệ thầy quản trị hệ thống tại Phòng Tin học.",
            Tags = new() { "Đổi mật khẩu", "Bảo mật", "Phòng CNTT", "An toàn số" },
            ReadTimeMinutes = 3,
            UpdatedAt = new DateTime(2026, 11, 2),
            HelpfulCount = 41,
            NotHelpfulCount = 3
        }
    };

    private static bool _aiChatTablesEnsured = false;

    private async Task EnsureAiChatTablesExistAsync(CancellationToken ct)
    {
        if (_aiChatTablesEnsured) return;

        try
        {
            var conn = _dbContext.Database.GetDbConnection();
            if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS public.student_ai_conversations (
                    id UUID PRIMARY KEY,
                    user_id UUID NOT NULL,
                    title VARCHAR(200) NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE TABLE IF NOT EXISTS public.student_ai_messages (
                    id UUID PRIMARY KEY,
                    conversation_id UUID NOT NULL REFERENCES public.student_ai_conversations(id) ON DELETE CASCADE,
                    sender VARCHAR(20) NOT NULL,
                    content TEXT NOT NULL,
                    action_link VARCHAR(255) NULL,
                    action_text VARCHAR(255) NULL,
                    suggested_questions_json TEXT NULL,
                    source VARCHAR(30) NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );

                CREATE INDEX IF NOT EXISTS idx_ai_conv_user_updated
                    ON public.student_ai_conversations (user_id, updated_at DESC);
                CREATE INDEX IF NOT EXISTS idx_ai_msg_conv_created
                    ON public.student_ai_messages (conversation_id, created_at ASC);
            ";
            await cmd.ExecuteNonQueryAsync(ct);
            _aiChatTablesEnsured = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tự động tạo bảng lịch sử SOMS AI.");
        }
    }

    private static string BuildConversationTitle(string message)
    {
        var cleaned = (message ?? string.Empty).Replace("\r", " ").Replace("\n", " ").Trim();
        while (cleaned.Contains("  ")) cleaned = cleaned.Replace("  ", " ");
        if (string.IsNullOrWhiteSpace(cleaned)) return "Cuộc trò chuyện mới";
        return cleaned.Length <= 65 ? cleaned : cleaned[..62].TrimEnd() + "...";
    }

    public async Task<AiAssistantResponseDto> AskAiAssistantAsync(Guid userId, AiAssistantMessageInput input, CancellationToken ct = default)
    {
        var trimmedMessage = (input.Message ?? string.Empty).Trim();
        await EnsureAiChatTablesExistAsync(ct);

        StudentAiConversation? conversation = null;
        var historyToUse = input.History;

        if (userId != Guid.Empty && !string.IsNullOrWhiteSpace(trimmedMessage))
        {
            try
            {
                if (Guid.TryParse(input.ConversationId, out var existingConvId))
                {
                    conversation = await _dbContext.StudentAiConversations
                        .FirstOrDefaultAsync(c => c.Id == existingConvId && c.UserId == userId, ct);

                    if (conversation != null && (historyToUse == null || historyToUse.Count == 0))
                    {
                        var recentMsgs = await _dbContext.StudentAiMessages
                            .AsNoTracking()
                            .Where(m => m.ConversationId == conversation.Id)
                            .OrderByDescending(m => m.CreatedAt)
                            .Take(10)
                            .ToListAsync(ct);

                        historyToUse = recentMsgs
                            .OrderBy(m => m.CreatedAt)
                            .Select(m => new AiChatHistoryItemDto
                            {
                                Role = m.Sender == "user" ? "user" : "model",
                                Text = m.Content
                            })
                            .ToList();
                    }
                }

                if (conversation == null)
                {
                    conversation = new StudentAiConversation
                    {
                        Id = Guid.NewGuid(),
                        UserId = userId,
                        Title = BuildConversationTitle(trimmedMessage),
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    };
                    _dbContext.StudentAiConversations.Add(conversation);
                }

                _dbContext.StudentAiMessages.Add(new StudentAiMessage
                {
                    Id = Guid.NewGuid(),
                    ConversationId = conversation.Id,
                    Sender = "user",
                    Content = trimmedMessage,
                    CreatedAt = DateTime.UtcNow
                });

                conversation.UpdatedAt = DateTime.UtcNow;
                await _dbContext.SaveChangesAsync(ct);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Không thể lưu tin nhắn người dùng vào DB lịch sử AI.");
                conversation = null;
            }
        }

        AiAssistantResponseDto reply;
        if (_geminiAiService is { IsConfigured: true } && !string.IsNullOrWhiteSpace(trimmedMessage))
        {
            var studentContext = await BuildStudentAiContextAsync(userId, ct);
            var aiReply = await _geminiAiService.GenerateStudentAssistantReplyAsync(
                trimmedMessage,
                historyToUse,
                studentContext,
                ct);

            reply = aiReply ?? BuildRuleBasedAiFallback(trimmedMessage);
        }
        else
        {
            reply = BuildRuleBasedAiFallback(trimmedMessage);
        }

        if (conversation != null)
        {
            try
            {
                _dbContext.StudentAiMessages.Add(new StudentAiMessage
                {
                    Id = Guid.NewGuid(),
                    ConversationId = conversation.Id,
                    Sender = "ai",
                    Content = reply.Response,
                    ActionLink = reply.ActionLink,
                    ActionText = reply.ActionText,
                    SuggestedQuestionsJson = reply.SuggestedQuestions is { Count: > 0 }
                        ? JsonSerializer.Serialize(reply.SuggestedQuestions)
                        : null,
                    Source = reply.Source,
                    CreatedAt = DateTime.UtcNow
                });

                conversation.UpdatedAt = DateTime.UtcNow;
                await _dbContext.SaveChangesAsync(ct);

                reply.ConversationId = conversation.Id;
                reply.ConversationTitle = conversation.Title;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Không thể lưu phản hồi AI vào DB lịch sử.");
            }
        }

        return reply;
    }

    public async Task<List<AiConversationSummaryDto>> GetAiConversationsAsync(Guid userId, CancellationToken ct = default)
    {
        if (userId == Guid.Empty) return new List<AiConversationSummaryDto>();
        await EnsureAiChatTablesExistAsync(ct);

        try
        {
            var conversations = await _dbContext.StudentAiConversations
                .AsNoTracking()
                .Where(c => c.UserId == userId)
                .OrderByDescending(c => c.UpdatedAt)
                .Take(30)
                .Select(c => new AiConversationSummaryDto
                {
                    Id = c.Id,
                    Title = c.Title,
                    MessageCount = c.Messages.Count,
                    LastMessagePreview = c.Messages
                        .OrderByDescending(m => m.CreatedAt)
                        .Select(m => m.Content)
                        .FirstOrDefault() ?? string.Empty,
                    CreatedAt = c.CreatedAt,
                    UpdatedAt = c.UpdatedAt
                })
                .ToListAsync(ct);

            foreach (var conv in conversations)
            {
                var cleanPreview = conv.LastMessagePreview.Replace("**", "").Replace("\n", " ").Trim();
                conv.LastMessagePreview = cleanPreview.Length <= 80 ? cleanPreview : cleanPreview[..77] + "...";
            }

            return conversations;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tải danh sách lịch sử trò chuyện AI.");
            return new List<AiConversationSummaryDto>();
        }
    }

    public async Task<AiConversationDetailDto?> GetAiConversationDetailAsync(Guid userId, Guid conversationId, CancellationToken ct = default)
    {
        if (userId == Guid.Empty) return null;
        await EnsureAiChatTablesExistAsync(ct);

        try
        {
            var conv = await _dbContext.StudentAiConversations
                .AsNoTracking()
                .Include(c => c.Messages.OrderBy(m => m.CreatedAt))
                .FirstOrDefaultAsync(c => c.Id == conversationId && c.UserId == userId, ct);

            if (conv == null) return null;

            return new AiConversationDetailDto
            {
                Id = conv.Id,
                Title = conv.Title,
                CreatedAt = conv.CreatedAt,
                UpdatedAt = conv.UpdatedAt,
                Messages = conv.Messages.Select(m =>
                {
                    var suggestions = new List<string>();
                    if (!string.IsNullOrWhiteSpace(m.SuggestedQuestionsJson))
                    {
                        try
                        {
                            suggestions = JsonSerializer.Deserialize<List<string>>(m.SuggestedQuestionsJson) ?? new List<string>();
                        }
                        catch { }
                    }

                    return new AiChatMessageDto
                    {
                        Id = m.Id,
                        Sender = m.Sender,
                        Text = m.Content,
                        ActionLink = m.ActionLink,
                        ActionText = m.ActionText,
                        SuggestedQuestions = suggestions,
                        Source = m.Source,
                        Timestamp = m.CreatedAt
                    };
                }).ToList()
            };
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Không thể tải chi tiết cuộc trò chuyện AI {ConversationId}.", conversationId);
            return null;
        }
    }

    public async Task<bool> DeleteAiConversationAsync(Guid userId, Guid conversationId, CancellationToken ct = default)
    {
        if (userId == Guid.Empty) return false;
        await EnsureAiChatTablesExistAsync(ct);

        var conv = await _dbContext.StudentAiConversations
            .FirstOrDefaultAsync(c => c.Id == conversationId && c.UserId == userId, ct);

        if (conv == null) return false;

        _dbContext.StudentAiConversations.Remove(conv);
        await _dbContext.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> ClearAiConversationsAsync(Guid userId, CancellationToken ct = default)
    {
        if (userId == Guid.Empty) return false;
        await EnsureAiChatTablesExistAsync(ct);

        var convs = await _dbContext.StudentAiConversations
            .Where(c => c.UserId == userId)
            .ToListAsync(ct);

        if (convs.Count == 0) return true;

        _dbContext.StudentAiConversations.RemoveRange(convs);
        await _dbContext.SaveChangesAsync(ct);
        return true;
    }

    private async Task<string> BuildStudentAiContextAsync(Guid userId, CancellationToken ct)
    {
        var sb = new System.Text.StringBuilder();

        try
        {
            var profile = await GetProfileAsync(userId, ct);
            if (profile != null)
            {
                sb.AppendLine($"- Học sinh: {profile.FullName} (Mã HS: {profile.StudentCode}), Lớp: {profile.ClassName}, Năm học: {profile.AcademicYear}, GVCN: {profile.HomeroomTeacher}.");
            }
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Không thể lấy hồ sơ học sinh cho ngữ cảnh AI.");
        }

        try
        {
            var grades = await GetGradesAsync(userId, ct: ct);
            if (grades != null)
            {
                sb.AppendLine($"- Kết quả học tập ({grades.Semester} - {grades.AcademicYear}): ĐTB chung = {grades.OverallGpa?.ToString("0.00") ?? "chưa có"}, Học lực = {grades.AcademicRank}, Hạnh kiểm = {grades.ConductRank}, Xếp hạng lớp = {grades.ClassRank}.");
            }
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Không thể lấy điểm số học sinh cho ngữ cảnh AI.");
        }

        try
        {
            var fees = await GetFeesAsync(userId, ct);
            if (fees != null)
            {
                var unpaidItems = fees.FeeItems
                    .Where(f => !string.Equals(f.Status, "paid", StringComparison.OrdinalIgnoreCase))
                    .Take(5)
                    .Select(f => $"{f.Title} ({f.RemainingAmount:N0}đ, hạn {f.DueDateFormatted}, trạng thái: {f.StatusTextVi})")
                    .ToList();

                sb.AppendLine($"- Học phí ({fees.Semester} - {fees.AcademicYear}): Tổng phải nộp = {fees.TotalPayableFormatted}, Đã nộp = {fees.TotalPaidFormatted}, Còn nợ = {fees.RemainingBalanceFormatted}.");
                if (unpaidItems.Count > 0)
                {
                    sb.AppendLine($"  + Các khoản chưa hoàn tất: {string.Join("; ", unpaidItems)}.");
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Không thể lấy học phí học sinh cho ngữ cảnh AI.");
        }

        try
        {
            var exams = await GetExamsAsync(userId, ct);
            var upcomingExams = exams
                .Where(e => !string.Equals(e.Status, "completed", StringComparison.OrdinalIgnoreCase))
                .OrderBy(e => e.StartsAt)
                .Take(4)
                .Select(e => $"{e.SubjectName} ({e.ExamType}, ngày {e.ExamDateFormatted}, phòng {e.RoomName}, SBD {e.StudentIdNumber})")
                .ToList();

            if (upcomingExams.Count > 0)
            {
                sb.AppendLine($"- Lịch thi sắp tới: {string.Join("; ", upcomingExams)}.");
            }
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Không thể lấy lịch thi học sinh cho ngữ cảnh AI.");
        }

        return sb.Length > 0
            ? sb.ToString()
            : "- Không có dữ liệu cá nhân bổ sung; hãy trả lời theo quy chế và hướng dẫn chung của SOMS.";
    }

    private static AiAssistantResponseDto BuildRuleBasedAiFallback(string? message)
    {
        var rawMsg = (message ?? string.Empty).Trim().ToLowerInvariant();

        // 1. Intent: Giấy xác nhận, Cấp thẻ, Dịch vụ một cửa
        if (rawMsg.Contains("xác nhận") || rawMsg.Contains("giấy tờ") || rawMsg.Contains("thẻ học sinh") || rawMsg.Contains("một cửa") || rawMsg.Contains("sao bạ") || rawMsg.Contains("học bạ"))
        {
            return new AiAssistantResponseDto
            {
                Response = "Chào em! Nhà trường hiện đã hỗ trợ **Cổng Dịch vụ Một cửa điện tử 24/7** ngay trên hệ thống SOMS. Em có thể đăng ký trực tuyến cấp:\n\n1. **Giấy xác nhận học sinh** (Dùng vay vốn ngân hàng, giảm vé xe buýt, hoãn NVQS...)\n2. **Cấp lại Thẻ học sinh thông minh**\n3. **Bản sao Học bạ & Bảng điểm có xác nhận của BGH**\n\nEm có thể lựa chọn nhận **Bản PDF có chữ ký số điện tử** (tải về ngay trên cổng sau 24h) hoặc **Nhận trực tiếp bản giấy** có dấu đỏ tại Văn phòng Một cửa.",
                ActionLink = "/student/procedures",
                ActionText = "Đến Cổng Một Cửa đăng ký ngay",
                Source = "fallback",
                SuggestedQuestions = new List<string>
                {
                    "Thời gian cấp Giấy xác nhận là bao lâu?",
                    "Cấp lại thẻ học sinh mất phí bao nhiêu?",
                    "Cách tải bản sao học bạ điện tử?"
                }
            };
        }

        // 2. Intent: Lịch thi, Phòng thi, Số báo danh, Hoãn thi, Phúc khảo
        if (rawMsg.Contains("lịch thi") || rawMsg.Contains("phòng thi") || rawMsg.Contains("số báo danh") || rawMsg.Contains("sbd") || rawMsg.Contains("hoãn thi") || rawMsg.Contains("phúc khảo") || rawMsg.Contains("kiểm tra"))
        {
            return new AiAssistantResponseDto
            {
                Response = "Chào em! Về kỳ thi và kiểm tra định kỳ tại THPT Chuyên SOMS:\n\n* **Lịch thi & SBD:** Em vào phân hệ **Lịch thi & Khảo thí** để tra cứu chính xác phòng thi, số báo danh và ca thi của từng môn.\n* **Xin hoãn thi:** Nếu gặp vấn đề sức khỏe đột xuất, em có thể nộp **Đơn xin hoãn thi trực tuyến** trước giờ thi kèm minh chứng y tế.\n* **Phúc khảo điểm:** Sau khi công bố điểm chính thức, học sinh có **05 ngày làm việc** để gửi yêu cầu phúc khảo bài thi trên hệ thống.",
                ActionLink = "/student/exams",
                ActionText = "Xem Lịch thi & Phòng thi của em",
                Source = "fallback",
                SuggestedQuestions = new List<string>
                {
                    "Quy chế phòng thi mang theo những gì?",
                    "Bao lâu sau khi thi thì có điểm số?",
                    "Thủ tục xin hoãn thi môn kiểm tra chung?"
                }
            };
        }

        // 3. Intent: Cách tính điểm, Học lực, Thông tư 22, Xếp loại
        if (rawMsg.Contains("tính điểm") || rawMsg.Contains("thông tư 22") || rawMsg.Contains("học lực") || rawMsg.Contains("giỏi") || rawMsg.Contains("xuất sắc") || rawMsg.Contains("điểm trung bình") || rawMsg.Contains("đtb"))
        {
            return new AiAssistantResponseDto
            {
                Response = "Theo **Thông tư 22/2021/TT-BGDĐT** của Bộ GD&ĐT, điểm trung bình môn học kỳ được tính theo công thức:\n\n**ĐTBmhk = (Tổng ĐĐGtx + 2 × ĐĐGgk + 3 × ĐĐGck) / (Số cột ĐĐGtx + 5)**\n\n* **Danh hiệu Học sinh Giỏi (Mức Tốt):** Tất cả các môn nhận xét đạt Đạt; tất cả các môn tính điểm có ĐTB từ 6.5 trở lên, và có ít nhất 06 môn đạt từ **8.0 trở lên**.\n* **Danh hiệu Học sinh Xuất sắc:** Đạt mức Tốt và có ít nhất 06 môn có ĐTB từ **9.0 trở lên**.\n\nEm có thể sử dụng công cụ **Dự tính điểm mục tiêu (Simulator)** tại trang Kết quả học tập để tính toán điểm số cần đạt nhé!",
                ActionLink = "/student/grades",
                ActionText = "Mở Bảng tính điểm mục tiêu",
                Source = "fallback",
                SuggestedQuestions = new List<string>
                {
                    "Có môn dưới 5.0 thì có được học sinh Khá không?",
                    "Môn Thể dục và GDQP được đánh giá như thế nào?",
                    "Khi nào thì phải thi lại hoặc rèn luyện hè?"
                }
            };
        }

        // 4. Intent: Học phí, Nộp tiền, Biên lai, VietQR
        if (rawMsg.Contains("học phí") || rawMsg.Contains("nộp tiền") || rawMsg.Contains("khoản thu") || rawMsg.Contains("biên lai") || rawMsg.Contains("vietqr") || rawMsg.Contains("ngân hàng"))
        {
            return new AiAssistantResponseDto
            {
                Response = "Chào em! Nhà trường hỗ trợ nộp học phí và các khoản thu hoàn toàn trực tuyến qua chuẩn **Napas 247 VietQR**:\n\n1. Vào mục **Học phí & Khoản thu** trên cổng SOMS.\n2. Chọn hóa đơn cần nộp và nhấn **'Thanh toán VietQR'**.\n3. Dùng App ngân hàng hoặc Ví điện tử quét mã QR để chuyển khoản. Hệ thống tự động gạch nợ sau 5 - 10 giây.\n4. Sau khi thanh toán, em có thể tải ngay **Biên lai thu tiền điện tử** hợp lệ.",
                ActionLink = "/student/fees",
                ActionText = "Kiểm tra Học phí & Nộp ngay",
                Source = "fallback",
                SuggestedQuestions = new List<string>
                {
                    "Hạn nộp học phí học kỳ này là ngày nào?",
                    "Có thể thanh toán qua MoMo hoặc ZaloPay không?",
                    "Cách xin cấp lại biên lai học phí đã nộp?"
                }
            };
        }

        // 5. Intent: Mật khẩu, Tài khoản, Bảo mật, Quên mật khẩu
        if (rawMsg.Contains("mật khẩu") || rawMsg.Contains("tài khoản") || rawMsg.Contains("đăng nhập") || rawMsg.Contains("bảo mật") || rawMsg.Contains("quên pass"))
        {
            return new AiAssistantResponseDto
            {
                Response = "Để bảo vệ tài khoản SOMS của em:\n\n* **Đổi mật khẩu:** Em có thể vào mục **Hồ sơ cá nhân -> Cài đặt tài khoản** để chủ động đổi mật khẩu định kỳ.\n* **Quên mật khẩu:** Nhấn vào liên kết 'Quên mật khẩu' tại màn hình đăng nhập để nhận mã OTP khôi phục gửi về số điện thoại/email phụ huynh.\n* Nếu cần hỗ trợ khẩn cấp, em hãy gửi tin nhắn cho **Phòng Công nghệ thông tin** hoặc liên hệ giáo viên chủ nhiệm.",
                ActionLink = "/student/profile",
                ActionText = "Đến trang Cài đặt tài khoản",
                Source = "fallback",
                SuggestedQuestions = new List<string>
                {
                    "Mật khẩu cần đáp ứng yêu cầu gì?",
                    "Làm sao để liên hệ Phòng CNTT trường?",
                    "Có thể đăng nhập bằng VNeID không?"
                }
            };
        }

        // 6. Default response
        return new AiAssistantResponseDto
        {
            Response = "Chào em! Tôi là **Trợ lý ảo SOMS AI (24/7)** của Trường THPT Chuyên SOMS.\n\nTôi có thể giải đáp ngay lập tức cho em các thông tin về:\n\n* 📋 **Quy chế & Cách tính điểm** học kỳ theo Thông tư 22.\n* 📅 **Lịch thi, Phòng thi** và thủ tục phúc khảo / xin hoãn thi.\n* 🏛️ **Cổng Dịch vụ một cửa:** Đăng ký Giấy xác nhận học sinh, cấp lại thẻ học sinh trực tuyến.\n* 💳 **Học phí & Thanh toán VietQR** tự động.\n* 📞 **Gửi yêu cầu hỗ trợ** trực tiếp đến các Phòng ban nhà trường.\n\nEm cần tôi hỗ trợ nội dung gì hôm nay?",
            ActionLink = "/student/support",
            ActionText = "Xem Tổng quan Cổng Hỗ trợ",
            Source = "fallback",
            SuggestedQuestions = new List<string>
            {
                "Cách xin Giấy xác nhận học sinh trực tuyến?",
                "Công thức tính điểm trung bình Thông tư 22?",
                "Lịch thi giữa kỳ I bắt đầu khi nào?",
                "Làm sao để thanh toán học phí qua VietQR?"
            }
        };
    }

    public Task<List<KnowledgeBaseArticleDto>> GetKnowledgeArticlesAsync(string? category = null, string? query = null, CancellationToken ct = default)
    {
        var result = _mockKnowledgeArticles.AsEnumerable();

        if (!string.IsNullOrWhiteSpace(category) && category != "all")
        {
            result = result.Where(a => a.Category.Equals(category, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(query))
        {
            var q = query.Trim().ToLowerInvariant();
            result = result.Where(a => 
                a.Title.ToLowerInvariant().Contains(q) || 
                a.Summary.ToLowerInvariant().Contains(q) ||
                a.Tags.Any(t => t.ToLowerInvariant().Contains(q))
            );
        }

        return Task.FromResult(result.OrderByDescending(a => a.HelpfulCount).ToList());
    }

    public Task<KnowledgeBaseArticleDto?> GetKnowledgeArticleDetailAsync(string idOrSlug, CancellationToken ct = default)
    {
        var article = _mockKnowledgeArticles.FirstOrDefault(a => 
            a.Id.Equals(idOrSlug, StringComparison.OrdinalIgnoreCase) || 
            a.Slug.Equals(idOrSlug, StringComparison.OrdinalIgnoreCase)
        );

        return Task.FromResult(article);
    }

    public Task<KnowledgeBaseArticleDto?> RateKnowledgeArticleAsync(string articleId, RateKnowledgeArticleInput input, CancellationToken ct = default)
    {
        var article = _mockKnowledgeArticles.FirstOrDefault(a => a.Id.Equals(articleId, StringComparison.OrdinalIgnoreCase));
        if (article == null) return Task.FromResult<KnowledgeBaseArticleDto?>(null);

        if (input.IsHelpful)
        {
            article.HelpfulCount++;
            article.UserVoted = "helpful";
        }
        else
        {
            article.NotHelpfulCount++;
            article.UserVoted = "not_helpful";
        }

        return Task.FromResult<KnowledgeBaseArticleDto?>(article);
    }
}
