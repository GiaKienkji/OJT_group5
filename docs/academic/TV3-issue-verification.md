# Nghiệm thu TV3

Mốc đối chiếu ban đầu: `601d070`. Ma trận phân biệt ca đã có trong mã kiểm thử với ca cần chạy qua giao diện và module liên quan. Ghi commit, môi trường, kết quả và liên kết CI hoặc ảnh demo vào PR trước khi đánh dấu tiêu chí đạt.

| Issue | Điểm vào và nguồn dữ liệu | Bằng chứng cần cho nghiệm thu |
| --- | --- | --- |
| #34 | Cổng tổ chuyên môn, `/api/department`, phân công và lịch Giáo vụ | Kiểm tra danh sách tổ, số tiết, thời khóa biểu và tiến độ điểm bằng hai tổ. Test PostgreSQL hiện kiểm tra đề xuất tạo bước chờ Giáo vụ. Cần xác minh Giáo vụ tiếp nhận trên UI. |
| #35 | Kế hoạch, họp, nhiệm vụ, thông báo và báo cáo tổ | Test hiện kiểm tra chuyển trạng thái kế hoạch và từ chối ngoài tổ. Cần demo giao việc, cập nhật, phản hồi, xác nhận, gửi đúng người và đối chiếu tệp xuất. |
| #36 | Cổng giáo viên, lịch, nhiệm vụ và thông báo | So sánh dashboard với lịch công bố và lịch đổi, nhiệm vụ theo tài khoản và điều hướng theo quyền. Chạy cả khi danh sách trống. |
| #37 | Danh sách phân công, lịch kiểm tra và danh sách lớp | Đối chiếu lớp/môn có hiệu lực, học sinh và lịch thi với Giáo vụ. Dùng giáo viên có quyền ở lớp khác để xác minh phạm vi. |
| #38 | API điểm danh, lịch sử, Giáo vụ và cổng học sinh/phụ huynh | Test hiện kiểm tra chốt và từ chối chốt lại. Cần đối chiếu kết quả tổng hợp sau khi tải lại cổng nhận và thử ghi cho lớp ngoài phân công. |
| #39 | Sổ điểm và API đọc điểm của các cổng | Test hiện kiểm tra tạo đợt, điểm hợp lệ, vượt thang, điểm khóa và đọc ngoài phạm vi. Cần đối chiếu thống kê và kết quả hiển thị sau khi giáo viên nhập. |
| #40 | Điểm khóa và yêu cầu `grade_change` trong `workflow_requests` | Test hiện kiểm tra chặn sửa trực tiếp. Cần xác nhận vai trò duyệt, bước phê duyệt và cơ chế áp dụng điểm mới có audit trước/sau cùng module Phê duyệt. |
| #41 | Đơn nghỉ giáo viên, yêu cầu phê duyệt và dữ liệu Giáo vụ | Tạo đơn hợp lệ, thử khoảng ngày sai, xác minh tổ trưởng đúng tổ và Giáo vụ nhận thấy đơn đã duyệt. |
| #42 | Yêu cầu đổi tiết, lịch Giáo vụ và xác nhận dạy thay | Test hiện kiểm tra xác nhận đúng người và hủy lịch xóa trạng thái xác nhận. Cần chạy từ yêu cầu đổi tiết đến điều phối và đối chiếu lịch cập nhật. |
| #43 | Thiết bị, yêu cầu mượn và sự cố dùng bảng Cơ sở vật chất | Test bổ sung kiểm tra tạo sự cố, trạng thái nguồn cập nhật, thiết bị khác trường, người báo khác và mức độ sai. Cần chạy luồng trưởng bộ phận tiếp nhận, xử lý sự cố và duyệt/trả thiết bị qua UI. |
| #44 | Danh sách và tổng hợp lớp chủ nhiệm | Test bổ sung xác minh số ca và điểm theo kỳ, học kỳ trống, kỳ không thuộc lớp và từ chối người ngoài lớp. Cần đối chiếu hồ sơ và báo cáo qua UI. |
| #45 | Đơn phụ huynh và bước duyệt GVCN | Cổng phụ huynh dùng `student_leave_requests` trong khi GVCN đọc `workflow_requests`. Cần chốt nguồn chung, ánh xạ trạng thái và lưu tệp có kiểm tra quyền tải. Sau đó chạy từ nộp đơn đến xem kết quả. |
| #46 | Nhận xét, cảnh báo, thông báo, chat và lịch họp | Test hiện kiểm tra chat hai chiều, mất quyền sau khi bỏ xác minh liên kết và phụ huynh xác nhận họp. Cần chạy UI cho vụ việc, cảnh báo và xác nhận đã đọc thông báo. |
| #47 | Swagger và hợp đồng API bên dưới | Đối chiếu schema Swagger, mã lỗi với phản hồi thực và xác nhận nguồn dữ liệu với từng module sở hữu. |
| #48 | Suite PostgreSQL, build frontend và xuyên luồng trên UI | Lưu kết quả theo commit, tài khoản/vai trò tổng hợp, bước tái hiện, kết quả chạy lại và link demo. Ca PostgreSQL đặt biến kết nối phải xuất hiện dưới dạng đã chạy trong kết quả test. |

## Hợp đồng API dùng trong nghiệm thu

- Đăng nhập bằng JWT bearer trên Swagger ở môi trường Development. `/api/teacher` kiểm tra phân công hoặc trường đang hoạt động, `/api/department` kiểm tra tổ đứng đầu, `/api/homeroom-chat` kiểm tra lớp chủ nhiệm và liên kết phụ huynh. Ghi nhận riêng 401, 403 và 404 theo hành vi từng route. Kiểm tra cả 400 khi dữ liệu sai và 409 khi trạng thái xung đột.
- Ví dụ tạo sự cố: `POST /api/teacher/schools/{schoolId}/assets/{assetId}/incidents` nhận `{"priority":"medium","description":"Máy chiếu không lên hình"}` và trả 201 cùng `id`. Danh sách `GET /api/teacher/schools/{schoolId}/asset-incidents` trả `id`, `name`, `description`, `status`, `reportedAt` của người báo tại trường, mới nhất trước. Cơ sở vật chất quản lý trạng thái nguồn. Danh sách hiện dùng phạm vi trường và người báo, không có tham số phân trang.
- `GET /api/teacher/schools/{schoolId}/homeroom/{classId}/summary?semesterId={id}` lọc cả điểm và chuyên cần theo học kỳ. Bỏ tham số để lấy tổng hợp toàn lớp. Phản hồi gồm `attendance`, `grades` và `semesters` của năm học của lớp. Học kỳ ngoài phạm vi lớp trả 404.
- Dùng phân công, lịch công bố và điều phối của Giáo vụ để xác định lớp, môn và ca. Trước khi đổi ý nghĩa trạng thái phê duyệt, điểm hoặc quyền đọc tệp, ghi thay đổi hợp đồng trong PR và lấy xác nhận của module sở hữu.

## Cách chạy và demo

1. Dùng PostgreSQL cục bộ cô lập, đặt `SOMS_TV3_TEST_POSTGRES` trỏ tới database quản trị thử nghiệm. Test tự tạo rồi xóa database fixture. Chạy `dotnet test backend/SOMS.sln --nologo -m:1` từ thư mục repo. CI dùng dịch vụ PostgreSQL của job Academic.
2. Từ `frontend`, chạy `npm ci` và `npm run build`. Trên bộ dữ liệu demo tổng hợp, đi từ tài khoản Giáo vụ phân công đến giáo viên điểm danh và nhập điểm. Đăng nhập GVCN và phụ huynh để đối chiếu dữ liệu. Lặp lại bằng giáo viên ngoài phân công.
3. Với thiết bị, báo sự cố từ cổng giáo viên, mở Cơ sở vật chất xử lý, quay lại cổng giáo viên để tải danh sách. Xác minh người báo thấy trạng thái mới và giáo viên khác trong cùng trường không thấy sự cố. Lặp lại với yêu cầu mượn và trả.
4. Trên cùng môi trường, chạy kế hoạch và giao việc tổ, nghỉ phép, đổi tiết, dạy thay, đơn nghỉ học, chat và họp. Ghi kết quả riêng theo issue và theo tiêu chí.

## Kết quả kiểm tra cục bộ

- PostgreSQL 17.12 trên loopback: test TV3 mở rộng và test mượn thiết bị/xử lý sự cố của Cơ sở vật chất đều đạt (2 chạy, 0 bỏ qua).
- Bộ backend không cấu hình PostgreSQL: 262 đạt, 24 bỏ qua. Build frontend đạt, Vite báo cảnh báo CSS và kích thước bundle.
- CI GitHub và smoke test đăng nhập qua trình duyệt vẫn cần xác minh khi review PR.
