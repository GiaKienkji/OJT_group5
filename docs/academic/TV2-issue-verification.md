# Nghiệm thu các issue Giáo vụ của mactuhau

Đối chiếu từ `main` tại `9f08dc2`. Các PR trong chuỗi giữ ở trạng thái nháp để review theo phụ thuộc. Những mục đã có trong PR trước được kiểm thử lại trên cả chuỗi triển khai.

- PostgreSQL 17 áp được baseline và migration. Seed chạy hai lần, vẫn có đúng một lớp, một học sinh và một phân công mẫu theo mã định danh.
- Bộ test backend đạt 62 bài, bỏ qua 18 bài ngoài phạm vi fixture đang bật. Cả hai ca tích hợp TV2 và TV3 đều chạy và đạt. Frontend build thành công.
- Chrome trên fixture sạch đã chạy hồ sơ và chuyển lớp, cấu hình môn, trình duyệt phân công, lập và công bố lịch qua Trung tâm phê duyệt, gửi và duyệt đơn nghỉ, dạy thay, lịch kiểm tra và xác nhận từ cổng học sinh.

| Issue | Bằng chứng chính | PR liên quan |
|---|---|---|
| #32 | ERD sau migration, khóa ngoại đối chiếu với PostgreSQL, hợp đồng theo bên ghi/đọc. Cần các mô-đun liên quan xác nhận hợp đồng. | [#78](https://github.com/GiaKienkji/OJT_group5/pull/78) |
| #25 | Giáo vụ và TV3 dùng cột môn đã đổi tên. Ca PostgreSQL kiểm tra chương trình, định mức, phân công và ghi lịch sử. | [#79](https://github.com/GiaKienkji/OJT_group5/pull/79) |
| #33 | Baseline → migration → seed. Chạy seed lặp và kiểm tra dữ liệu được nối theo khóa ngoại. | [#80](https://github.com/GiaKienkji/OJT_group5/pull/80) |
| #22 | Chrome tạo/xem/sửa và liên kết hồ sơ. API kiểm tra mã trùng, nhập CSV nguyên lô, sai quyền và cập nhật trạng thái. | [#81](https://github.com/GiaKienkji/OJT_group5/pull/81) |
| #23 | Chrome tạo lớp theo khối; API kiểm tra mã trùng, khác trường, trạng thái lớp và chặn lưu trữ lớp còn ghi danh. | [#3](https://github.com/GiaKienkji/OJT_group5/pull/3), [#5](https://github.com/GiaKienkji/OJT_group5/pull/5) |
| #24 | Ca PostgreSQL tranh chỗ cuối, làm lỗi audit để kiểm tra rollback, chuyển thành công và kiểm tra lịch sử. | [#82](https://github.com/GiaKienkji/OJT_group5/pull/82) |
| #26 | BGH duyệt kích hoạt, Giáo vụ xử lý đề xuất tổ chuyên môn, từ chối giữ nguyên phân công, duyệt lại bị chặn. Chrome đọc phân công mới khi xếp lịch. | [#85](https://github.com/GiaKienkji/OJT_group5/pull/85) |
| #27 | Chrome tạo lịch nháp, lưu ô đúng phân công và phòng; test API bao phủ lịch nháp, revision cũ và lịch chính thức. | [#3](https://github.com/GiaKienkji/OJT_group5/pull/3), [#5](https://github.com/GiaKienkji/OJT_group5/pull/5) |
| #28 | API trả xung đột theo lớp/GV/phòng, thiếu/thừa tiết và vị trí liên quan. Chrome thử giờ tiếp giáp và ngoại lệ phòng. | [#3](https://github.com/GiaKienkji/OJT_group5/pull/3), [#5](https://github.com/GiaKienkji/OJT_group5/pull/5) |
| #29 | Chrome mở đúng phiên bản từ hàng chờ và BGH duyệt. API chặn tự duyệt, ghi lý do từ chối, cho gửi lại và chỉ công bố phiên bản đã duyệt. | [#83](https://github.com/GiaKienkji/OJT_group5/pull/83) |
| #30 | API xác nhận yêu cầu đổi tiết nguồn; Chrome gửi đơn nghỉ từ cổng Giáo viên, BGH duyệt, Giáo vụ lập phương án từ đơn và cổng học sinh thấy lịch đã cập nhật. Thông báo trong ứng dụng đã được kiểm tra qua API. Cần phối hợp SOMS-65 cho kênh thông báo dùng chung. | PR tích hợp cuối chuỗi |
| #31 | API kiểm tra ca trùng, phạm vi CSV; Chrome lưu giám thị và công bố ca kiểm tra, cổng học sinh đọc được. | [#3](https://github.com/GiaKienkji/OJT_group5/pull/3), [#5](https://github.com/GiaKienkji/OJT_group5/pull/5) |
| #21 | API Giáo viên chốt điểm danh và nhập điểm. API Giáo vụ đối chiếu trên cùng fixture, có bộ lọc lớp/kỳ và ca ngoài phạm vi. Dashboard đọc cùng phép tính với báo cáo. | [#84](https://github.com/GiaKienkji/OJT_group5/pull/84) |

## Kiểm tra dữ liệu đầu vào và phân quyền

Kịch bản trình duyệt kiểm tra năm nhóm #21, #22, #23, #25 và #31 trên fixture PostgreSQL có hai trường và tài khoản Giáo vụ, Giáo viên. Các lượt đọc hợp lệ trả 200. Yêu cầu sai đầu vào trả 400. Giáo viên bị chuyển về cổng của mình khi mở trực tiếp các trang Giáo vụ và API trả 403; API thiếu phiên đăng nhập trả 401. Ca lỗi bao gồm mã hồ sơ hoặc mã môn rỗng, khối ngoài phạm vi, sức chứa và số tiết bằng 0, giờ thi kết thúc trước giờ bắt đầu. Dashboard giữ đúng lớp và học kỳ được chọn.

`SOMS_ACADEMIC_ACCESS_ONLY=1` chạy riêng phần này khi fixture và hai dịch vụ đã sẵn sàng. Kịch bản CI mặc định chạy tiếp luồng tạo, cập nhật, duyệt và công bố.

## Hợp đồng API

- Ghi phân công với trạng thái `active` trả `202` cùng ID đề xuất. Bản nháp dùng trạng thái `draft`. Điểm vào và quyết định nằm dưới `/api/academic/teaching-assignments/review-queue`.
- Hàng chờ thời khóa biểu dùng `/api/academic/timetables/review-queue`. Từ chối gửi `revision` và `reason`. Màn phê duyệt mở bản lịch gốc để quyết định với revision hiện tại.
- Đơn nghỉ giáo viên xuất hiện tại `/api/academic/teacher-leave/review-queue` và có thể được quyết định qua `/api/academic/teacher-leave/{id}/decision`. Giáo vụ đọc yêu cầu nguồn đã duyệt để lập phương án dạy thay.
- Dashboard nhận thêm `classId`; màn tổng quan lấy cùng số liệu điểm danh và nhập điểm từ báo cáo trong khoảng tối đa 30 ngày gần nhất thuộc phạm vi chọn.

Chạy lại theo [hướng dẫn fixture](README.md). Review các PR, xác nhận hợp đồng với TV1/TV3 và chạy smoke trên staging trước khi quyết định đóng issue.

## Bàn giao từ PR #102

| Issue | Minh chứng bổ sung trên `hau` | Việc chờ nhóm |
|---|---|---|
| #21 | Cổng Giáo viên gửi ngày đánh giá khi tạo cột điểm. Smoke tạo điểm, chốt điểm danh, đối chiếu dashboard Giáo vụ theo lớp/kỳ. | Xác nhận quyền giao diện trên staging. |
| #22 | Smoke hồ sơ và ca dữ liệu sai/sai quyền trên hai trường. | Xác nhận quyền giao diện trên staging. |
| #23 | Smoke tạo lớp, kiểm tra phạm vi và dữ liệu sai; danh sách lớp được dùng khi xếp lịch. | Xác nhận quyền UI/API trên staging. |
| #24 | PostgreSQL kiểm tra chuyển lớp atomic và lịch sử; smoke đối chiếu học sinh đã chuyển trong sổ điểm và danh sách điểm danh của Giáo viên. | Review PR. |
| #25 | Ca TV2 và TV3 chạy cùng quy trình migration; kiểm tra môn, định mức và lịch sử. | TV3 xác nhận hợp đồng danh mục môn. |
| #26 | Smoke Giáo vụ trình và BGH duyệt; PostgreSQL kiểm tra đề xuất tổ chuyên môn và quyết định lặp. | TV1/TV3 review quy tắc phân tuyến của đề xuất tổ chuyên môn. |
| #27–28 | Kiểm thử cùng phiên bản lịch, dữ liệu phòng, xung đột và chặn trình duyệt khi lịch lỗi. | Review chung #27–28. |
| #29 | Smoke công bố qua BGH và dùng lịch ở cổng Giáo viên/Học sinh. Test API phụ huynh đã xác minh đọc lịch của con và bị từ chối với hồ sơ ngoài quan hệ. | Xác nhận quyền BGH và quyền truy cập của các cổng trên staging. |
| #30 | SOMS-65 lưu thông báo hộp thư trong cùng giao dịch với lịch, lịch sử trước/sau và quyết định. Test kiểm tra danh sách người nhận, từ chối khi nguồn đổi hoặc ca khóa, duyệt lặp và thông báo Giáo viên. | Review hợp đồng hộp thư với chủ SOMS-65, xác nhận hiển thị trên các cổng ở staging. |
| #31 | Smoke xuất CSV lịch và lớp theo bộ lọc/từ khóa đã áp dụng sau khi sửa biểu mẫu. | Xác nhận quyền giao diện trên staging. |
| #32 | CI kiểm tra catalog sau migration. Tài liệu quyền ghi nêu rõ quyền đề xuất, phê duyệt và xác nhận nhận ca trên bảng dùng chung. | TV1/TV3 xác nhận hợp đồng dữ liệu và phân tuyến; TV4 xác nhận vòng đời phòng. |
| #33 | CI dựng từ baseline, áp migration, kiểm tra catalog, chạy seed lặp trên PostgreSQL tách biệt. | Review PR. |

Tất cả issue cần review [PR #102](https://github.com/GiaKienkji/OJT_group5/pull/102) và kết quả [CI của PR](https://github.com/GiaKienkji/OJT_group5/pull/102/checks). Các PR theo issue ở bảng lịch sử phía trên lưu nguồn gốc thay đổi.
