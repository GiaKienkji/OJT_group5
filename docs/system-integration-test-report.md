# Báo cáo Kiểm thử Tích hợp Toàn bộ Hệ thống & Kịch bản Demo (SOMS-70)

## 1. Ma trận kiểm thử theo 9 Actor & Dữ liệu mẫu

| STT | Actor (`role_code`) | Phạm vi được phép | Kiểm tra chặn trái quyền (`403` / `401`) | Bộ kiểm thử tự động |
|---|---|---|---|---|
| 1 | `system_admin` | Quản trị toàn hệ thống, cấu hình, thông báo, kiểm tra tất cả phân hệ | Chưa đăng nhập (`401`) | `SystemIntegrationTests`, `SharedNotificationServiceTests` |
| 2 | `school_management` | Gửi thông báo toàn trường, xem log thông báo toàn trường, xem họp phụ huynh | Không được truy cập API riêng cổng học sinh/phụ huynh (`403`) | `AnnouncementsPortalTests`, `SharedNotificationServiceTests` |
| 3 | `academic_affairs` | Gửi thông báo toàn trường, xem tổng hợp họp phụ huynh, điều phối học vụ | Chặn truy cập cổng HS/PH (`403`) | `AnnouncementsPortalTests`, `ParentMeetingsTests` |
| 4 | `department_head` | Gửi thông báo theo nhóm tổ/phân hệ qua `/api/notifications/dispatch` | Không được gửi thông báo toàn trường `all` (`403`), không truy cập cổng PH (`403`) | `SystemIntegrationTests`, `SharedNotificationServiceTests` |
| 5 | `teacher` | Gửi thông báo phạm vi lớp/HS, tạo họp phụ huynh lớp mình, phản hồi PH | Chặn gửi thông báo toàn trường (`403`), chặn xem kết quả họp lớp khác (`403`) | `AnnouncementsPortalTests`, `ParentMeetingsTests`, `MessagingAndSupportPortalTests` |
| 6 | `accountant` | Gửi nhắc học phí qua `/api/notifications/dispatch`, duyệt miễn giảm, xác nhận giao dịch | Chặn gửi toàn trường `all` (`403`), chặn truy cập cổng HS (`403`) | `SharedNotificationServiceTests`, `FeesAndReceiptsPortalTests` |
| 7 | `facility_manager` | Quản lý cơ sở vật chất | Chặn truy cập cổng PH/HS và chặn gửi thông báo dùng chung trái quyền (`403`) | `SystemIntegrationTests` |
| 8 | `student` | Xem hồ sơ, dashboard, TKB, lịch thi, điểm, chuyên cần, thông báo, hỗ trợ, học phí của chính mình | Chặn gọi API PH/GV/Admin (`403`), chặn tự xác nhận/sửa giao dịch (`403`) | `StudentPortalProfileTests`, `SchedulePortalTests`, `GradesPortalTests`, `AttendancePortalTests`, `FeesAndReceiptsPortalTests` |
| 9 | `parent` | Xem hồ sơ/TKB/điểm/chuyên cần/học phí **chỉ của con em liên kết**, nộp đơn nghỉ, trao đổi GVCN, xác nhận họp | Chặn truy cập học sinh không liên kết (`403`), chặn giả mạo phản hồi nhà trường, chặn tự sửa giao dịch (`403`) | `ParentPortalProfileTests`, `LeaveRequestPortalTests`, `MessagingAndSupportPortalTests`, `ParentMeetingsTests`, `FeesAndReceiptsPortalTests` |

## 2. Kết quả kiểm thử 5 luồng phối hợp bắt buộc

| Luồng | Mô tả liên module | Test case đại diện | Kết quả |
|---|---|---|---|
| **Luồng 1** | Hồ sơ, Dashboard & Liên kết Học sinh – Phụ huynh (`SOMS-58`, `SOMS-59`) | `Flow1_And_Flow2_StudentParentPortal_LeaveRequest_AndIsolation`, `StudentPortalProfileTests`, `ParentPortalProfileTests` | Đạt (`Pass`) |
| **Luồng 2** | Lịch học – Điểm số – Chuyên cần – Đơn nghỉ học (`SOMS-60`, `SOMS-61`, `SOMS-62`, `SOMS-63`) | `SchedulePortalTests`, `GradesPortalTests`, `AttendancePortalTests`, `LeaveRequestPortalTests` | Đạt (`Pass`) |
| **Luồng 3** | Trung tâm thông báo & Dịch vụ thông báo dùng chung (`SOMS-64`, `SOMS-65`) | `Flow3_SharedNotificationDispatch_Deduplication_AndSecretProtection`, `AnnouncementsPortalTests`, `SharedNotificationServiceTests` | Đạt (`Pass`) |
| **Luồng 4** | Trao đổi Phụ huynh–GVCN, Yêu cầu hỗ trợ & Họp phụ huynh (`SOMS-66`, `SOMS-67`) | `Flow4_ParentMeetings_EndToEnd_AndScopeIsolation`, `MessagingAndSupportPortalTests`, `ParentMeetingsTests` | Đạt (`Pass`) |
| **Luồng 5** | Khoản thu, Biên nhận & Bảo vệ toàn vẹn giao dịch (`SOMS-68`) | `Flow5_FeesReceipts_AndPortalCannotModifyTransactions`, `FeesAndReceiptsPortalTests` | Đạt (`Pass`) |

## 3. Ghi nhận lưu ý / hạng mục tồn đọng & hướng xử lý thống nhất

1. **Môi trường kiểm thử không chạy PostgreSQL cục bộ:** Khi chạy `WebApplicationFactory` trong unit test, `DbInitializer.SeedAsync` ghi log cảnh báo kết nối `127.0.0.1:5432` rồi tự bỏ qua an toàn; toàn bộ test chạy với service mock/in-memory ổn định. Trong CI/staging có PostgreSQL sẽ kết nối DB thật qua `ConnectionStrings:DefaultConnection`.
2. **Dịch vụ thông báo dùng chung (`SharedNotificationService`) & Họp phụ huynh (`ParentMeetingService`):** Hiện sử dụng store an toàn đa luồng (`ConcurrentDictionary`/`ConcurrentQueue`) đáp ứng đầy đủ chống gửi trùng, ẩn bí mật cấu hình và tổng hợp kết quả; có thể nâng cấp lưu bảng PostgreSQL riêng khi chốt schema triển khai production.
3. **Cảnh báo CSS minify (`[esbuild css minify]`):** Cảnh báo nhẹ từ thư viện CSS đầu vào khi `vite build`, không ảnh hưởng runtime hay kiểu TypeScript (`0 errors`).

## 4. Kịch bản Demo nghiệm thu (10–15 phút)

1. **Khởi chạy hệ thống:**
   - Backend: `dotnet run --project backend/SOMS.Api/SOMS.Api.csproj --launch-profile http` (`http://localhost:5062/swagger`)
   - Frontend: `npm --prefix frontend run dev` (`http://localhost:5173/`)
2. **Bước 1 — Cổng Học sinh (`student`):** Đăng nhập → xem Dashboard & Hồ sơ (`STU-02–07`), TKB & Lịch thi (`STU-08–09`), Điểm & Chuyên cần (`STU-10–14`), Thông báo (`STU-15–16`), Yêu cầu hỗ trợ (`STU-18–19`), Khoản thu & Biên lai (`STU-20`).
3. **Bước 2 — Cổng Phụ huynh (`parent`):** Đăng nhập → chọn con liên kết (`PAR-01–04`), xem điểm/chuyên cần/lịch học (`PAR-05–13`), gửi đơn xin nghỉ (`PAR-14–16`), đọc & xác nhận thông báo (`PAR-18–19`), xác nhận tham gia họp phụ huynh (`PAR-20`), nhắn tin GVCN & gửi yêu cầu hỗ trợ (`PAR-21–22`), tra cứu học phí & lịch sử giao dịch (`PAR-23–28`).
4. **Bước 3 — Kiểm chứng bảo mật trực tiếp qua Swagger/API:**
   - Gọi API không token → `401 Unauthorized`.
   - `teacher` gọi gửi thông báo toàn trường → `403 Forbidden`.
   - `parent` truy cập `studentId` không liên kết → `403 Forbidden`.
   - `student`/`parent` gọi `simulate-confirm` chỉnh sửa giao dịch → `403 Forbidden`.
   - `GET /api/notifications/channels` → không chứa mật khẩu SMTP hay API key.

## 5. Lệnh tái hiện kiểm thử tự động

```bash
# Kiểm thử tích hợp liên module (SOMS-70)
dotnet test backend/SOMS.UnitTests/SOMS.UnitTests.csproj --filter "FullyQualifiedName~SystemIntegrationTests" -v minimal

# Build kiểm tra Backend & Frontend
dotnet build backend/SOMS.Api/SOMS.Api.csproj -v minimal
npm --prefix frontend run build
```
