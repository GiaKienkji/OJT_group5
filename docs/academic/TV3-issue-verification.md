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
| #41 | Đơn nghỉ giáo viên, yêu cầu phê duyệt và dữ liệu Giáo vụ | PostgreSQL kiểm tra nộp đơn, khoảng ngày sai, cách ly giáo viên ngoài phạm vi và nhận xét của tổ trưởng. Smoke nộp đơn từ dashboard giáo viên, Ban giám hiệu duyệt, giáo viên đọc lại trạng thái và Giáo vụ dùng đơn làm nguồn bố trí ca dạy thay. |
| #42 | Yêu cầu đổi tiết, lịch Giáo vụ và xác nhận dạy thay | Test PostgreSQL đạt ca nộp yêu cầu đổi tiết từ phân công, từ chối sai giáo viên hoặc ngoài kỳ, và tổ trưởng đúng tổ đọc được yêu cầu. Ca xác nhận dạy thay đúng người và hủy lịch xóa trạng thái xác nhận cũng đạt. Còn đối chiếu xuyên luồng từ đề xuất đến điều phối và lịch cập nhật. |
| #43 | Thiết bị, yêu cầu mượn và sự cố dùng bảng Cơ sở vật chất | Test bổ sung kiểm tra tạo sự cố, trạng thái nguồn cập nhật, thiết bị khác trường, người báo khác và mức độ sai. Cần chạy luồng trưởng bộ phận tiếp nhận, xử lý sự cố và duyệt/trả thiết bị qua UI. |
| #44 | Danh sách và tổng hợp lớp chủ nhiệm | PostgreSQL xác minh hồ sơ, số ca và điểm theo kỳ, kỳ trống, kỳ không thuộc lớp và từ chối giáo viên ngoài phân công chủ nhiệm. Smoke bản build xác minh mã, họ tên, trạng thái học sinh và điểm vừa lưu trong báo cáo học kỳ I, không xuất hiện khi chọn học kỳ II. Sẵn sàng review trên PR #103. |
| #45 | Đơn phụ huynh và bước duyệt GVCN | Đơn mới từ chuyên cần và thủ tục đi vào workflow chung. Smoke tạo đơn có tệp, GVCN đúng lớp tải và duyệt, rồi phụ huynh tải lại xem phản hồi và tải lại tệp. PostgreSQL kiểm tra từ chối, sai quyền và audit. Smoke cũng kiểm tra ngày sai và hủy đơn. |
| #46 | Nhận xét, cảnh báo, thông báo, chat và lịch họp | Test PostgreSQL kiểm tra nhận xét hỗ trợ và hành vi, từ chối sai lớp hoặc sai quyền, thông báo chỉ hiển thị cho phụ huynh có liên kết xác minh và lưu xác nhận đọc. Kiểm tra chat hai chiều, thu hồi quyền khi bỏ xác minh và phản hồi họp. Smoke GVCN tạo nhận xét hỗ trợ và gửi thông báo, phụ huynh thấy nội dung rồi xác nhận đã đọc và tải lại để kiểm tra trạng thái. |
| #47 | Swagger và hợp đồng API bên dưới | Academic kiểm tra OpenAPI sinh từ backend cho xác thực Bearer, thông báo GVCN, đề xuất phân công, duyệt đơn và tải tệp đơn nghỉ. Quy ước, nguồn dữ liệu và cách thông báo thay đổi được ghi bên dưới. |
| #48 | Suite PostgreSQL, build frontend và xuyên luồng trên UI | Smoke trên fixture sạch gồm phân công và lịch, điểm danh, nhập điểm, thông báo GVCN, đơn nghỉ phụ huynh có tệp và đơn nghỉ giáo viên đến ca dạy thay. Bằng chứng gồm PostgreSQL, build, Swagger, Academic và TV4 trên PR #103. |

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
- `PUT /api/teacher/schools/{schoolId}/homeroom/{classId}/leave-requests/{requestId}/decision` nhận `{"decision":"approved","comment":"Đã xem đơn"}` và trả `{"status":"approved"}` khi duyệt bước cuối. Quyết định sai trả 400, bước xử lý thuộc người khác trả 403, đơn ngoài phạm vi trả 404, đơn đã xử lý trả 409. Route cập nhật đơn, bước duyệt và lịch sử cùng giao dịch.
- Job Academic kiểm tra tài liệu OpenAPI được sinh từ ứng dụng, gồm cấu hình Bearer, schema danh sách thông báo và các trạng thái xác nhận đọc, xử lý đơn nghỉ. Khi thay đổi route, quyền hoặc dữ liệu dùng chung, nêu tác động và cách triển khai trong PR, gắn issue liên quan và lấy xác nhận của nhóm sử dụng hợp đồng trước khi merge.

### Tiếp nhận đề xuất phân công

- Tổ trưởng chọn tổ tại dashboard, chọn phân công hiện tại, giáo viên đề xuất, số tiết và ghi lý do rồi bấm **Gửi Giáo vụ**. Giáo vụ mở **Lớp học** của đúng trường và kiểm tra mục **Đề xuất phân công chờ Giáo vụ**.
- `GET /api/academic/teaching-assignment-proposals?schoolId=<UUID>` trả mảng `{id,subject,teacherName,weeklyPeriods,reason}`. Nguồn là `workflow_requests` và bước chờ hiện hành trong `approval_steps`. API kiểm tra quyền `teaching_assignments.manage` theo trường, trả 403 khi thiếu quyền hoặc ngoài phạm vi, và trả 400 khi bỏ trường trong phiên có nhiều trường được phép.

### Hợp đồng đơn nghỉ

- Đơn mới ghi vào `workflow_requests` với mã ổn định và bước `teacher` chờ GVCN đang phụ trách lớp. Bảng `parent_leave_workflow` giữ lớp lúc nộp và tên tệp. Phụ huynh thấy `submitted` hoặc `in_review` dưới nhãn chờ duyệt, cùng kết quả `approved`, `rejected` hoặc `cancelled`. Hủy chỉ cho phép khi `submitted`, ghi lịch sử và bỏ qua bước duyệt đang chờ.
- Đơn lịch sử trong `student_leave_requests` vẫn hiển thị cho phụ huynh đã xác minh liên kết. Không tự chuyển các đơn cũ vào hàng chờ vì thiếu dữ liệu về người nộp và bước xử lý.
- Upload nhận PDF/JPG/PNG/WEBP tối đa 5 MB, trả mã tệp trong trường `url` để gửi lại dưới tên `attachmentUrl`. Tệp mới nằm trong `private-uploads/leave-requests` bên ngoài web root. Triển khai cần cấp quyền ghi và giữ thư mục này trên volume bền vững nếu ứng dụng chạy trong container.
- Cổng phụ huynh tải qua `GET /api/parent/leave-requests/{id}/attachment` với quyền của người nộp còn liên kết xác minh. GVCN tải qua route tương ứng của lớp đang phụ trách. Cả hai đường dẫn đều kiểm tra quyền ở backend trước khi trả tệp. Đường dẫn tĩnh của tệp nghỉ học cũ bị chặn. Tệp cũ còn đọc được nếu xác định đúng thư mục người tải lên và họ còn liên kết với học sinh.
- `GET /api/approvals/student-leave/{requestId}?schoolId=<UUID>` trả trạng thái gốc và lịch sử `workflow_events` của đơn mới cho người có `workflow.approve` trong đúng trường. Phụ huynh nhận 403 từ route này và vẫn đọc được phản hồi của đơn mình tại cổng phụ huynh.
- Cách tái hiện ca #48. Phụ huynh vào **Chuyên cần → Đơn xin nghỉ học**, nộp một PDF tổng hợp. GVCN mở lớp, tải tệp và duyệt kèm nhận xét. Phụ huynh mở lại chi tiết để đối chiếu trạng thái và nhận xét. GVCN lớp khác bị 404, yêu cầu thiếu phiên bị 401.

### Nghiệm thu nghỉ phép giáo viên

1. Giáo viên vào dashboard, chọn trường, nhập khoảng ngày có ca dạy và gửi đơn. Đơn mới ghi `workflow_requests`, tạo bước `school_management` và sự kiện nộp đơn. Giáo vụ chưa nhận đơn khi trạng thái còn `submitted`.
2. Ban giám hiệu mở **Trung tâm Xét duyệt → Phê duyệt đơn nghỉ phép giáo viên**, ghi nhận xét và duyệt. API `POST /api/approvals/teacher-leave/{requestId}/decision?schoolId=<UUID>` kiểm tra `workflow.approve` theo trường và ghi trạng thái, bước xử lý và lịch sử trong cùng giao dịch. Gọi lặp trả 409 và yêu cầu ngoài trường hoặc thiếu quyền trả 403.
3. Kiểm tra giáo viên thấy `approved` sau khi tải lại. Tại **Dạy thay và đổi tiết**, Giáo vụ chọn ngày nghỉ, mở ca cần thay, rồi tạo phương án từ đúng đơn nguồn. Ban giám hiệu duyệt phương án. Smoke đối chiếu lịch giáo viên dạy thay và cổng học sinh.
4. Thử xếp giáo viên đang nghỉ phép làm giám thị trong cùng ngày, xác nhận hệ thống từ chối, rồi chọn giám thị đủ điều kiện và kiểm tra lịch thi công bố.

## Kết quả kiểm tra cục bộ

- PostgreSQL 17.12 trên loopback: test TV3 mở rộng và test mượn thiết bị/xử lý sự cố của Cơ sở vật chất đều đạt (2 chạy, 0 bỏ qua).
- Bộ backend không cấu hình PostgreSQL: 262 đạt, 24 bỏ qua. Build frontend đạt, Vite báo cảnh báo CSS và kích thước bundle.
- Trên fixture mới, hai bài kiểm thử PostgreSQL TV3/Academic, smoke đăng nhập nhanh của tám tài khoản và smoke Academic qua trình duyệt đều đạt. Smoke đăng nhập kiểm tra phiên mô phỏng cũ, lỗi 401 và bốn API của dashboard giáo viên.
- Kiểm tra hai job GitHub Actions trên commit xin review trước khi đóng issue.
- #36 trên `d41f527` đã đạt [Academic](https://github.com/GiaKienkji/OJT_group5/actions/runs/49068577685/job/150936596620) và [TV4](https://github.com/GiaKienkji/OJT_group5/actions/runs/49068577759/job/150936596702).

## Bàn giao đợt chuẩn hóa

- PR [#103](https://github.com/GiaKienkji/OJT_group5/pull/103) đã sẵn sàng review. PR chứa thay đổi để loại phiên mô phỏng khỏi đăng nhập, chuẩn hóa cột môn học và bổ sung các tài khoản demo thật.
- Job Academic trước đó thất bại tại API `/api/student/timetable` vì token fixture thiếu role `student`. Test local sau khi bổ sung claim đạt cùng với test TV3. Kiểm tra lịch sử, sức chứa, phân quyền và tranh chấp ghi danh vẫn nằm trong bài kiểm thử.
- [#40](https://github.com/GiaKienkji/OJT_group5/issues/40#issuecomment-7565524950) ghi lại quyết định từng được yêu cầu cho luồng sửa điểm. Hợp đồng đơn nghỉ #45 được mô tả ở trên.
