# Bàn giao TV2 sau merge

Bản gốc của đợt kiểm tra là `hau` tại `2a43c16`. Khi phát hành, ghi hash của bản ứng dụng, phiên bản migration và kết quả job [TV2 Academic verification](../../.github/workflows/academic.yml) trong cùng biên bản.

## Môi trường và phạm vi nghiệm thu

| Hạng mục | Kết quả / điều kiện đóng |
|---|---|
| AA-01–06 | Hồ sơ, lớp, chương trình, phân công/GVCN dùng dữ liệu PostgreSQL. Chạy luồng trình duyệt bằng tài khoản Giáo vụ trên fixture sạch. |
| AA-07–09 | Kiểm tra bản nháp, xung đột lớp/GV/phòng, duyệt với tài khoản BGH, công bố và đọc bản có hiệu lực. |
| AA-10–12 | Kiểm tra dạy thay, ca kiểm tra, ngoại lệ lịch và portal. Dữ liệu mẫu cho luồng nguồn chỉ chứng minh phần tiêu thụ của TV2. |
| Supabase nhóm | Đã áp `20261208081529_unify_subject_catalog` và `20261208183254_academic_schedule_exceptions` vào project `OJT_group5` ngày 09/12/2026 sau khi sao lưu schema và dữ liệu danh mục môn. Lịch sử xác nhận cả hai phiên bản. Danh mục còn 30 môn có mã và tên. Hai bảng mới bật RLS và role `authenticated` không có quyền đọc trực tiếp. Smoke đọc với backend hiện tại đạt 24 lượt đọc, thiếu JWT trả 401 và sai trường trả 403. |
| AFO-22/23 | Mở cho đến khi có yêu cầu đổi tiết và đơn nghỉ do TV3/TV1 tạo từ giao diện nguồn, sau đó xuất hiện đúng ngày/ca/trường. |
| AFO-34/35 | Mở cho đến khi TV3 chốt điểm danh và nhập điểm trên giao diện nguồn, rồi đối chiếu báo cáo TV2 sau khi tải lại. |

## Bằng chứng kiểm thử cục bộ

- Backend với PostgreSQL riêng đạt 68 bài, bỏ qua một bài hosted trong lượt local. TypeScript và Vite build thành công.
- Kịch bản trình duyệt chạy trên nhiều bản sao mới từ cùng baseline, qua các bước hồ sơ, phân công, xếp lịch, duyệt, công bố và cổng học sinh. Luồng mới kiểm tra khóa phòng trùng ca công bố, chặn ngày nghỉ có ca kiểm tra và chấp nhận khoảng giờ tiếp giáp. Màn tạo ca kiểm tra lưu được lựa chọn giám thị.
- API gợi ý trả giải thích, bộ lọc lớp thiếu phân công trả 200 và yêu cầu đọc danh mục phòng khác trường trả 403. Hai bảng mới bật RLS và role authenticated không có quyền đọc trực tiếp.
- Workflow CI đã được thêm vào repo. Lượt chạy GitHub Actions và phát hành bản ứng dụng lên môi trường nhóm chưa thực hiện. Các migration đã áp theo kết quả ở trên.

## Chạy lại

1. Dùng cluster PostgreSQL riêng trên loopback và làm theo [README](README.md). Áp các migration theo thứ tự tên file, gồm migration ngoại lệ lịch và giám thị. Dùng seed demo mới cho mỗi lượt kiểm tra. Cài frontend theo lockfile.
2. Dùng tài khoản `giaovu@tv2-demo.invalid`, `bgh@tv2-demo.invalid`, `giaovien@tv2-demo.invalid`, `hocsinh@tv2-demo.invalid`, `phuhuynh@tv2-demo.invalid` và `doichieu@tv2-demo.invalid` từ seed. Đặt mật khẩu thử qua biến môi trường.
3. Chạy `dotnet test backend/SOMS.sln`, build frontend và `node frontend/tests/academic-smoke.cjs`. Kiểm tra demo với fixture mới trên hai lượt. Chạy smoke Supabase chỉ đọc sau khi staging và bản API cùng schema.
4. Trong lượt vận hành thử, ghi số lỗi tải lịch, lỗi công bố và phương án chờ xử lý theo trường. Khi quay lui bản ứng dụng, giữ bản ghi và audit ngoại lệ/giám thị.

## Ví dụ API

Mọi đường dẫn dưới đây dùng tiền tố `/api/academic`. Thêm `schoolId` khi cần chọn trường và Bearer JWT có quyền tương ứng.

| Thao tác | Request | Kết quả |
|---|---|---|
| Tạo nháp | `POST /timetables` với `{"semesterId":"<uuid>"}` | Chi tiết `version` và danh sách ô. |
| Gửi/duyệt/công bố | `POST /timetables/{id}/submit\|approve\|publish` với `{"revision":123}` | Phiên bản mới. Dùng revision trả về gần nhất cho thao tác tiếp theo. |
| Dạy thay | `POST /adjustments` với `{"slotId":"<uuid>","onDate":"2026-12-15","substituteStaffId":"<uuid>"}` | Phương án nháp, dùng ID để gửi duyệt. |
| Báo cáo | `GET /reports/progress?from=2026-12-14&to=2026-12-20&classId=<uuid>` | Tổng hợp và chi tiết điểm danh, tiến độ nhập điểm. |
| Khóa phòng | `POST /schedule-exceptions/preview` với `{"onDate":"2026-12-15","roomId":"<uuid>","startsAt":"09:00:00","endsAt":"10:30:00","reason":"Bảo trì"}` | `affected` và `blocked`. Gửi cùng dữ liệu vào `POST /schedule-exceptions` khi đã xem trước. Bỏ phòng và giờ để khai báo ngày nghỉ. |
| Gợi ý lịch | `GET /timetables/{id}/suggestions?assignmentId=<uuid>&weekday=2&explain=true` | Danh sách gợi ý, số lựa chọn bị loại theo lý do, số tiết còn cần xếp và trạng thái cấu hình định mức. |

Để phân công giám thị, gửi thêm `invigilatorIds` trong request tạo hoặc sửa ca kiểm tra. Bỏ trường này khi cập nhật để giữ danh sách đã lưu. Gửi mảng rỗng để bỏ toàn bộ phân công khi ca còn ở trạng thái nháp.
