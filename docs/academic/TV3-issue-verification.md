# Nghiệm thu TV3

Mốc đối chiếu ban đầu: `601d070`. Ma trận phân biệt ca đã có trong mã kiểm thử với ca cần chạy qua giao diện và module liên quan. Ghi commit, môi trường, kết quả và liên kết CI hoặc ảnh demo vào PR trước khi đánh dấu tiêu chí đạt.

| Issue | Điểm vào và nguồn dữ liệu | Bằng chứng cần cho nghiệm thu |
| --- | --- | --- |
| #34 | Cổng tổ chuyên môn, `/api/department`, phân công và lịch Giáo vụ | PostgreSQL kiểm tra danh sách tổ, số tiết, tiến độ điểm, đề xuất tạo bước chờ Giáo vụ và phạm vi hai tổ. Smoke gửi đề xuất từ tài khoản tổ trưởng, xác minh nội dung tại Lớp học của Giáo vụ và HTTP 403 khi thiếu quyền hoặc yêu cầu ngoài trường. |
| #35 | Kế hoạch, họp, nhiệm vụ, thông báo và báo cáo tổ | Test PostgreSQL kiểm tra kế hoạch, thời hạn giao việc, phản hồi, phân quyền, người nhận thông báo và dữ liệu báo cáo/CSV. Smoke UI đạt chuỗi giao việc, phản hồi, xác nhận, tạo lịch họp và giáo viên nhận thông báo. Sẵn sàng để review trên PR #103. |
| #36 | Cổng giáo viên, lịch, nhiệm vụ và thông báo | Smoke đối chiếu ca dạy thay đã duyệt với thông báo trên dashboard của cả hai giáo viên. Giáo viên dạy thay thấy ca trong lịch cá nhân, giáo viên gốc chỉ còn thông báo. Kiểm tra điều hướng đi/về, nút ẩn khi thiếu quyền, URL trực tiếp bị chặn, API trả 403, cùng luồng nhiệm vụ và trạng thái trống. Sẵn sàng review trên PR #103. |
| #37 | Danh sách phân công, lịch kiểm tra và danh sách lớp | PostgreSQL xác minh giáo viên đọc đúng phân công, danh sách học sinh và chỉ nhận lịch kiểm tra công bố cùng lớp/môn/kỳ. Giáo viên khác cùng trường không đọc được sổ điểm hoặc ca thi ngoài phân công. Smoke đối chiếu lớp/môn, học sinh và lịch thi do Giáo vụ công bố với màn hình giáo viên. |
| #38 | API điểm danh, lịch sử, Giáo vụ và cổng học sinh/phụ huynh | PostgreSQL kiểm tra lưu nháp, chốt, từ chối chốt lại và từ chối ngoài phân công. GVCN, học sinh và phụ huynh đọc cùng dữ liệu đã chốt. Các ca quyền và bộ lọc học kỳ/tháng đạt. Smoke bản build dùng tài khoản thật để chốt ca qua API giáo viên rồi đối chiếu cùng ghi chú trên giao diện học sinh và phụ huynh. Sẵn sàng review trên PR #103. |
| #39 | Sổ điểm giáo viên và API đọc điểm của TV3 | Kiểm thử trình duyệt tạo cột, nhập điểm 7, cập nhật 8,5 và đọc lại sau mỗi lần tải trang. PostgreSQL kiểm tra vượt thang, điểm khóa, từ chối giáo viên ngoài phân công và thống kê từ cùng bản ghi qua báo cáo tổ, CSV và tổng hợp GVCN. Sẵn sàng review trên PR #103. |
| #40 | Điểm khóa và yêu cầu `grade_change` trong `workflow_requests` | Test hiện kiểm tra chặn sửa trực tiếp. Cần xác nhận vai trò duyệt, bước phê duyệt và cơ chế áp dụng điểm mới có audit trước/sau cùng module Phê duyệt. |
| #41 | Đơn nghỉ giáo viên, yêu cầu phê duyệt và dữ liệu Giáo vụ | Test PostgreSQL đạt các ca nộp đơn, từ chối khoảng ngày sai, giáo viên khác không thấy đơn, và tổ trưởng đúng tổ ghi nhận xét vào lịch sử. Còn nghiệm thu bước phê duyệt đến lúc Giáo vụ thấy đơn đã duyệt. |
| #42 | Yêu cầu đổi tiết, lịch Giáo vụ và xác nhận dạy thay | Test PostgreSQL đạt ca nộp yêu cầu đổi tiết từ phân công, từ chối sai giáo viên hoặc ngoài kỳ, và tổ trưởng đúng tổ đọc được yêu cầu. Ca xác nhận dạy thay đúng người và hủy lịch xóa trạng thái xác nhận cũng đạt. Còn đối chiếu xuyên luồng từ đề xuất đến điều phối và lịch cập nhật. |
| #43 | Thiết bị, yêu cầu mượn và sự cố dùng bảng Cơ sở vật chất | Test bổ sung kiểm tra tạo sự cố, trạng thái nguồn cập nhật, thiết bị khác trường, người báo khác và mức độ sai. Cần chạy luồng trưởng bộ phận tiếp nhận, xử lý sự cố và duyệt/trả thiết bị qua UI. |
| #44 | Danh sách và tổng hợp lớp chủ nhiệm | PostgreSQL xác minh hồ sơ, số ca và điểm theo kỳ, kỳ trống, kỳ không thuộc lớp và từ chối giáo viên ngoài phân công chủ nhiệm. Smoke bản build xác minh mã, họ tên, trạng thái học sinh và điểm vừa lưu trong báo cáo học kỳ I, không xuất hiện khi chọn học kỳ II. Sẵn sàng review trên PR #103. |
| #45 | Đơn phụ huynh và bước duyệt GVCN | Fixture kiểm tra GVCN đọc và duyệt một đơn đã có trong workflow, ghi người duyệt và nhận xét vào lịch sử, từ chối sai quyền, quyết định sai và quyết định lặp. Cổng phụ huynh dùng `student_leave_requests` trong khi GVCN đọc `workflow_requests`. Nhóm Phụ huynh và Phê duyệt cần xác nhận nguồn chung, ánh xạ trạng thái và quyền tải tệp. Sau đó chạy từ nộp đơn có tệp đến khi phụ huynh đọc kết quả. |
| #46 | Nhận xét, cảnh báo, thông báo, chat và lịch họp | Test PostgreSQL kiểm tra nhận xét hỗ trợ và hành vi, từ chối sai lớp hoặc sai quyền, thông báo chỉ hiển thị cho phụ huynh có liên kết xác minh và lưu xác nhận đọc. Kiểm tra chat hai chiều, thu hồi quyền khi bỏ xác minh và phản hồi họp. Smoke GVCN tạo nhận xét hỗ trợ và gửi thông báo, phụ huynh thấy nội dung rồi xác nhận đã đọc và tải lại để kiểm tra trạng thái. |
| #47 | Swagger và hợp đồng API bên dưới | Academic kiểm tra OpenAPI sinh từ backend cho xác thực Bearer, thông báo GVCN và hợp đồng hiện tại của bước duyệt đơn nghỉ. Tài liệu ghi quy ước và cách thông báo thay đổi. Còn xác nhận hợp đồng đơn nghỉ giữa các module sở hữu. |
| #48 | Suite PostgreSQL, build frontend và xuyên luồng trên UI | Ca thông báo chủ nhiệm đã có trong smoke chung xuyên vai trò. Còn chạy xuyên luồng đơn nghỉ phụ huynh sau khi nối nguồn dữ liệu, rồi tổng hợp các kết quả theo commit bàn giao. |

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

### Đăng nhập nhanh trên fixture mới

Tạo database rỗng `academic_m0_test` trên một PostgreSQL riêng chỉ nghe loopback. Nạp theo thứ tự như job Academic, với `psql -X -v ON_ERROR_STOP=1`.

1. Nạp `M0-rls-catalog-fixture.sql`, `M0-rls-smoke.sql`, `M1-M2-api-fixture.sql` và `M6-api-fixture.sql` trong `docs/academic`. Nạp từng file trong `supabase/migrations` theo thứ tự tên. File M1–M2 có lệnh psql `\ir` để chạy migration danh mục trong quá trình dựng fixture.
2. Đặt `SOMS_ACADEMIC_DEMO_PASSWORD` thành mật khẩu dành riêng cho dữ liệu tổng hợp rồi chạy `docs/academic/M7-demo-seed.sql` qua kết nối TCP loopback. Đặt `ConnectionStrings__DefaultConnection` trỏ vào fixture và chạy API trên cổng 5062.
3. Đặt `VITE_ACADEMIC_DEMO_PASSWORD` cùng giá trị demo trong môi trường của Vite rồi chạy `npm run dev` từ `frontend`. Mật khẩu demo có thể đọc được từ frontend. Chỉ bật với fixture cô lập. Mở trang đăng nhập và chọn vai trò trong **Đăng nhập nhanh**.
4. Chạy `node frontend/tests/tv3-quick-login.cjs` và `node frontend/tests/academic-smoke.cjs` với `SOMS_CHROME_BIN` trỏ tới Chrome/Edge và `SOMS_PLAYWRIGHT_MODULE` trỏ tới Playwright Core như cấu hình CI.

### Ví dụ sổ điểm và điểm danh

- `GET /api/teacher/assignments` trả phân công của giáo viên. Dùng `id` để gọi `GET /api/teacher/assignments/{assignmentId}/gradebook` và lấy roster, đợt đánh giá, điểm. Giáo viên ngoài phân công nhận 404.
- `PUT /api/teacher/assignments/{assignmentId}/attendance/{slotId}/{date}` nhận `{"marks":[{"studentId":"<UUID học sinh>","status":"present"}],"finalize":true}` và trả `sessionId`. Chốt lại ca đã chốt trả 409. Token hợp lệ vẫn phải có quyền đối với phân công và ca.
- `PUT /api/teacher/schools/{schoolId}/tasks/{taskId}/progress` nhận `{"status":"blocked","note":"Cần bổ sung tài liệu"}`. Chỉ giáo viên được giao mới cập nhật nhiệm vụ đang mở. `note` tùy chọn, tối đa 2.000 ký tự. Danh sách nhiệm vụ tổ trả `latestFeedback` để tổ trưởng xem trước khi xác nhận hoàn thành.

### Thông báo chủ nhiệm và đơn nghỉ học

- `GET /api/parent/homeroom-notices` trả mảng `{id,title,message,readAt}` theo thứ tự mới nhất. Route chỉ dành cho vai trò `parent`, giới hạn theo người nhận và liên kết phụ huynh đã xác minh trong lớp. Route hiện trả toàn bộ kết quả đủ điều kiện.
- `PUT /api/parent/homeroom-notices/{noticeId}/read` trả 204. Gửi lại vẫn trả 204 và giữ thời điểm đọc đầu tiên. ID nằm ngoài phạm vi trả 404. Cả hai route trả 401 khi thiếu phiên và 403 khi sai vai trò.
- `PUT /api/teacher/schools/{schoolId}/homeroom/{classId}/leave-requests/{requestId}/decision` nhận `{"decision":"approved","comment":"Đã xem đơn"}` và trả `{"status":"approved"}` khi duyệt bước cuối. Quyết định sai trả 400, bước xử lý thuộc người khác trả 403, đơn ngoài phạm vi trả 404, đơn đã xử lý trả 409. Route này cập nhật `workflow_requests`. Cổng phụ huynh còn dùng `student_leave_requests`, cần nhóm Phụ huynh và Phê duyệt thống nhất cách nối.
- Job Academic kiểm tra tài liệu OpenAPI được sinh từ ứng dụng, gồm cấu hình Bearer, schema danh sách thông báo và các trạng thái xác nhận đọc, xử lý đơn nghỉ. Khi thay đổi route, quyền hoặc dữ liệu dùng chung, nêu tác động và cách triển khai trong PR, gắn issue liên quan và lấy xác nhận của nhóm sử dụng hợp đồng trước khi merge.

### Tiếp nhận đề xuất phân công

- Tổ trưởng chọn tổ tại dashboard, chọn phân công hiện tại, giáo viên đề xuất, số tiết và ghi lý do rồi bấm **Gửi Giáo vụ**. Giáo vụ mở **Lớp học** của đúng trường và kiểm tra mục **Đề xuất phân công chờ Giáo vụ**.
- `GET /api/academic/teaching-assignment-proposals?schoolId=<UUID>` trả mảng `{id,subject,teacherName,weeklyPeriods,reason}`. Nguồn là `workflow_requests` và bước chờ hiện hành trong `approval_steps`. API kiểm tra quyền `teaching_assignments.manage` theo trường, trả 403 khi thiếu quyền hoặc ngoài phạm vi, và trả 400 khi bỏ trường trong phiên có nhiều trường được phép.

### Quyết định còn mở cho hợp đồng đơn nghỉ

- Đề xuất giữ `workflow_requests` làm nguồn trạng thái của đơn mới và giữ mã đơn ổn định trong cả hai cổng. Nhóm Phụ huynh và Phê duyệt cần xác nhận cách đọc đơn cũ trong `student_leave_requests`, cách hiển thị `submitted`, `in_review`, `approved`, `rejected` và quy tắc hủy đơn.
- Cần thống nhất quyền tải tệp theo từng đơn cho phụ huynh sở hữu liên kết đã xác minh và GVCN được phép xử lý. Ca nghiệm thu #48 còn lại dùng tài khoản phụ huynh nộp đơn có tệp, GVCN mở và quyết định, phụ huynh tải lại thấy kết quả, và một tài khoản ngoài phạm vi bị từ chối tải ở cả hai cổng.

## Kết quả kiểm tra cục bộ

- PostgreSQL 17.12 trên loopback: test TV3 mở rộng và test mượn thiết bị/xử lý sự cố của Cơ sở vật chất đều đạt (2 chạy, 0 bỏ qua).
- Bộ backend không cấu hình PostgreSQL: 262 đạt, 24 bỏ qua. Build frontend đạt, Vite báo cảnh báo CSS và kích thước bundle.
- Trên fixture mới, hai bài kiểm thử PostgreSQL TV3/Academic, smoke đăng nhập nhanh của tám tài khoản và smoke Academic qua trình duyệt đều đạt. Smoke đăng nhập kiểm tra phiên mô phỏng cũ, lỗi 401 và bốn API của dashboard giáo viên.
- Kiểm tra hai job GitHub Actions trên commit xin review trước khi đóng issue.
- #36 trên `d41f527` đã đạt [Academic](https://github.com/GiaKienkji/OJT_group5/actions/runs/49068577685/job/150936596620) và [TV4](https://github.com/GiaKienkji/OJT_group5/actions/runs/49068577759/job/150936596702).

## Bàn giao đợt chuẩn hóa

- PR [#103](https://github.com/GiaKienkji/OJT_group5/pull/103) đã sẵn sàng review. PR chứa thay đổi để loại phiên mô phỏng khỏi đăng nhập, chuẩn hóa cột môn học và bổ sung các tài khoản demo thật.
- Job Academic trước đó thất bại tại API `/api/student/timetable` vì token fixture thiếu role `student`. Test local sau khi bổ sung claim đạt cùng với test TV3. Kiểm tra lịch sử, sức chứa, phân quyền và tranh chấp ghi danh vẫn nằm trong bài kiểm thử.
- [#40](https://github.com/GiaKienkji/OJT_group5/issues/40#issuecomment-7565524950) và [#45](https://github.com/GiaKienkji/OJT_group5/issues/45#issuecomment-7565525916) cần quyết định của nhóm sở hữu trước khi nối thay đổi trạng thái liên module. Giữ mở cho tới khi có kết quả chạy xuyên luồng.
