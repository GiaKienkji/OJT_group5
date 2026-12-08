# Bàn giao phần còn lại của Giáo vụ

## Phạm vi AFO

| Mã | Luồng để nghiệm thu |
|---|---|
| 01 | Tài khoản Giáo vụ hiển thị hồ sơ đăng nhập và gọi API Auth để đổi mật khẩu. |
| 02, 03, 06–09 | Dashboard, hồ sơ, lớp, ghi danh, chuyển lớp có lịch sử và lưu trữ học sinh. |
| 04 | Học sinh → Nhập danh sách → tải mẫu CSV → xem lỗi theo dòng → nhập cả lô. |
| 05 | Lớp học → Quản lý khối lớp. Mã khối duy nhất theo trường; cập nhật/xóa khối đang được dùng trả 409. |
| 10–14 | Danh sách giáo viên, môn, kế hoạch tiết, phân công giảng dạy và GVCN. |
| 15–21 | Lịch nháp, xếp lịch, kiểm tra xung đột và số tiết, gửi duyệt và công bố. |
| 22–23 | Điều chỉnh lịch → Yêu cầu lịch. Đọc yêu cầu đổi tiết và đơn nghỉ đã duyệt theo ngày. |
| 24–28 | Chọn người dạy thay hoặc hai ca đổi cùng ngày, lưu nháp, gửi duyệt và áp dụng sau khi BGH duyệt. |
| 29–30 | Thông báo trong màn lịch của người liên quan và lịch sử phương án với ca trước/sau, người quyết định và lý do. |
| 31–33 | Kiểm tra, chống xung đột và công bố ca kiểm tra. |
| 34–36 | Báo cáo Giáo vụ có tiến độ điểm danh, nhập điểm và số ca dạy, đổi tiết, dạy thay. |
| 37 | Xuất CSV từ màn Lớp học và Báo cáo Giáo vụ theo bộ lọc đã áp dụng. |

Các ca kiểm thử nền cho những luồng đã có được ghi trong [nghiệm thu trước](M1-M2-verification.md). Đơn nghỉ và yêu cầu đổi tiết trong demo mới dùng bản ghi nguồn tổng hợp. Màn Giáo vụ nhận dữ liệu từ bảng nghiệp vụ dùng chung với TV1 và TV3.

## Supabase nhóm

Migration `20261119120000_academic_schedule_adjustments` đã lên project `jaivisftvckbaxnnzhbi` ngày 19/11/2026. Local và hosted có cùng ba phiên bản migration. Bản dump schema trước khi áp dụng có SHA-256 `FA5A5CD0DD025F211AE4D71567AF0E28F99FD73A2E10A99E2FE534342F8BA51B`.

Kết nối dùng Shared Session Pooler, TLS `VerifyFull` và CA `Desktop/SOMS/supabase-prod-ca-2021.crt`. Cấu hình kết nối nằm trong cùng thư mục. Chạy ứng dụng như hướng dẫn [hosted](hosted-handoff.md).

Hai trường dành riêng cho demo có mã `TV2-DEMO-WORKFLOW` và `TV2-DEMO-OTHER`. [Seed SQL](TV2-hosted-demo.sql) xuất ngày demo theo lịch. Các ID cố định xuất phát từ namespace `soms-tv2-completion-v1`; yêu cầu nguồn có khóa theo ngày. Khi dọn demo, lấy đúng hai trường bằng cả mã và ID định danh từ seed, sao lưu hoặc xuất lịch sử phương án rồi xóa dữ liệu phụ thuộc trước các hàng trường và tài khoản `@tv2-workflow.invalid`.

| Tài khoản demo | Mục đích |
|---|---|
| `giaovu@tv2-workflow.invalid` | Tiếp nhận, lập phương án, gửi duyệt, import và báo cáo. |
| `bgh@tv2-workflow.invalid` | Duyệt hoặc từ chối. |
| `hs@tv2-workflow.invalid`, `ph@tv2-workflow.invalid`, `gv3@tv2-workflow.invalid` | Xem lịch và thông báo. |
| `ngoai@tv2-workflow.invalid` | Kiểm tra khác trường. |

Mật khẩu seed nằm ở ngoài Git. Đặt `SOMS_ACADEMIC_DEMO_PASSWORD`, `SOMS_CHROME_BIN`, `SOMS_PLAYWRIGHT_MODULE` nếu dùng Playwright Core ngoài repo, và ngày `SOMS_ACADEMIC_SWAP_DATE` / `SOMS_ACADEMIC_LEAVE_DATE` do seed trả về. Chạy `node frontend/tests/academic-hosted-workflow.cjs` khi backend và Vite đã lên.

## Kết quả demo và kiểm thử

| Kiểm tra | Bằng chứng |
|---|---|
| Đổi tiết ngày 23/11/2026 trên Supabase nhóm | Chrome mở yêu cầu nguồn, Giáo vụ chọn ca thứ hai và gửi duyệt. Lịch học sinh giữ nguyên trước duyệt. Ban giám hiệu duyệt và ca lớp 6D1 chuyển sang phòng đích D102. Lịch sử còn sau tải lại. |
| Dạy thay ngày 30/11/2026 trên Supabase nhóm | Chrome mở đơn nghỉ đã duyệt, chọn giáo viên rảnh và gửi duyệt. Sau duyệt, portal đọc đúng giáo viên thay. Gọi duyệt lại giữ nguyên kết quả. |
| Thông báo và phạm vi dữ liệu | Học sinh, phụ huynh liên kết và giáo viên thay nhận thông báo tương ứng. Tài khoản đối chiếu không thấy thông báo và nhận 403 khi chọn trường demo chính. |
| Báo cáo và xuất lịch | Dữ liệu demo trả một ca 6D1 đã chốt, một trong hai học sinh đã có điểm, hai ca đổi tiết và một ca dạy thay. CSV chứa phòng đích. |
| Smoke UI bổ sung | Chrome nhập một học sinh qua CSV, tải CSV lịch và lớp, tạo/xóa khối 7 thử, và xác nhận API từ chối đổi mật khẩu khi mật khẩu hiện tại sai. |
| PostgreSQL riêng | Test API kiểm tra nháp, từ chối có lý do, cấm tự duyệt, ca đã chốt, duyệt lặp, xác nhận/hủy dạy thay, và import CSV nguyên lô. |
| Bộ test backend | 40/40 đạt với cả PostgreSQL riêng và smoke đọc trên Supabase nhóm. TypeScript và Vite build đạt. |
| Diễn tập migration | Áp dụng migration trên bản khôi phục schema và kiểm tra rollback DDL trong transaction ở PostgreSQL riêng. Seed chạy lại trên hosted giữ nguyên hai phương án đã áp dụng. |

## Phạm vi API và dữ liệu

- `POST /api/academic/substitutions` hiện tạo phương án nháp. Luồng ghi mới qua `/api/academic/adjustments`, với thao tác `submit`, `approve` và `reject`. Các bản ghi dạy thay đã xác nhận vẫn được đọc và có thể hủy theo quy tắc hiện có.
- Hai ca đổi tiết nằm trong cùng phiên bản hiệu lực và cùng ngày. Overlay theo cặp ca/ngày giữ nguyên thời khóa biểu tuần. Phương án, audit, phê duyệt và sự kiện hiển thị trong ứng dụng được ghi cùng transaction.
- Thông báo dùng bản ghi thay đổi đã áp dụng cùng quyền đọc lịch của người nhận. Giao diện demo đọc từ `/api/academic/schedule/notices`.
- Hai bảng migration mới bật RLS và chỉ được ghi bằng backend. Khi cần quay lại bản ứng dụng trước, có thể để nguyên hai bảng và giữ lịch sử. Việc gỡ hai bảng sau khi đã có phương án cần lưu lịch sử, đồng thời xử lý các lịch đã áp dụng trước khi thực hiện.
