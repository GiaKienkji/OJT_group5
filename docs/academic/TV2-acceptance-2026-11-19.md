# Nghiệm thu Giáo vụ TV2

Đối chiếu 37 mã AFO trong mục 3.3 của tài liệu phân công. Các lần ghi nghiệp vụ chạy qua API trên PostgreSQL thử riêng. Trên Supabase nhóm, kiểm tra bằng tài khoản demo và đọc dữ liệu nghiệp vụ có sẵn.

## Kết quả theo mã AFO

| Mã | Kết quả | Bằng chứng và giới hạn |
|---|---|---|
| AFO-01 | Đạt phạm vi demo | Hai tài khoản đăng nhập được và mở màn Tài khoản. Đổi mật khẩu thành công chưa chạy lại. |
| AFO-02 | Đạt | Tổng quan tải ở cả hai trường và hai kích thước. |
| AFO-03 | Đạt | API tạo, đọc, sửa hồ sơ và kiểm tra liên kết tài khoản cùng trường. |
| AFO-04 | Đạt | API nhận CSV hợp lệ, từ chối lô có dòng lỗi và lô nhập trùng. |
| AFO-05 | Đạt | Hai tài khoản thấy đúng khối 10–12 và 6–9 tương ứng. |
| AFO-06 | Đạt | API tạo, sửa, lưu trữ lớp và chặn mã trùng, phiên bản cũ, khối khác trường. |
| AFO-07 | Đạt | API ghi danh và chặn lượt ghi cạnh tranh cho chỗ cuối. |
| AFO-08 | Đạt | API chuyển lớp, kiểm tra sĩ số và lịch sử. |
| AFO-09 | Đạt | Cập nhật được Chuyển trường, Tốt nghiệp và Thôi học. API thử xác nhận kết thúc ghi danh, ghi ngày hiệu lực, người thực hiện và lý do. Có ca phiên bản cũ, cạnh tranh với chuyển lớp, khác trường và hoàn tác khi ghi nhật ký lỗi. Hộp thoại kiểm tra trên hai tài khoản. |
| AFO-10 | Đạt | Danh sách giáo viên tải theo trường. Tìm không khớp trả trạng thái rỗng. API chặn khác trường. |
| AFO-11 | Đạt | API tạo môn, chặn mã trùng và cập nhật trạng thái. |
| AFO-12 | Đạt | API lưu chương trình theo lớp và học kỳ. |
| AFO-13 | Đạt | API lưu phân công và chặn phân công trùng. |
| AFO-14 | Đạt | API phân công chủ nhiệm và kiểm tra lịch sử. |
| AFO-15 | Đạt | API tạo bản nháp. |
| AFO-16 | Đạt | API xếp tiết và kiểm tra chỉnh sửa theo trạng thái phiên bản. |
| AFO-17 | Đạt | API trả xung đột giáo viên. |
| AFO-18 | Đạt | API trả xung đột phòng và lớp. |
| AFO-19 | Đạt | API thử xác nhận dữ liệu thiếu 0/1 và thừa 2/1 có ID lớp và phân công. Giao diện có liên kết lọc lớp, làm nổi ô hoặc mở biểu mẫu thêm ô. Kiểm tra trực tiếp trên Supabase dùng bản công bố hợp lệ. |
| AFO-20 | Đạt | API gửi lịch nháp để duyệt và chặn tự duyệt. |
| AFO-21 | Đạt | Tài khoản duyệt xác nhận, Giáo vụ công bố, học sinh đọc được lịch. |
| AFO-22 | Một phần | API đọc yêu cầu đổi tiết demo ngày 23/11. Checkout thiếu thao tác nguồn từ cổng Giáo viên của TV3. |
| AFO-23 | Một phần | API đọc đơn nghỉ đã duyệt ngày 30/11. Checkout thiếu luồng nộp đơn Giáo viên và duyệt đơn nghỉ Ban giám hiệu của TV3/TV1. |
| AFO-24 | Đạt | Đơn nghỉ duyệt nhiều ngày trả hai tiết bị ảnh hưởng trong ngày thử. Giáo viên đang bận bị loại khỏi danh sách và bị chặn khi lưu. |
| AFO-25 | Đạt | Danh sách ưu tiên giáo viên đang dạy lớp rồi đến giáo viên có phân công môn. API thử xác nhận xếp ưu tiên theo môn trong hai giáo viên còn rảnh. |
| AFO-26 | Đạt | API tạo phương án nháp trên PostgreSQL riêng. |
| AFO-27 | Đạt | API gửi duyệt, chặn tự duyệt và ghi nhận từ chối có lý do. Lịch giữ giáo viên gốc trước duyệt và sau từ chối. |
| AFO-28 | Đạt | API áp dụng sau duyệt và giữ nguyên kết quả khi duyệt lại. Báo cáo demo đọc được hai ca đổi tiết và một ca dạy thay. |
| AFO-29 | Đạt phạm vi thông báo trong ứng dụng | Học sinh và phụ huynh nhận cả thông báo đổi tiết và dạy thay. Giáo viên thay nhận thông báo dạy thay. Tài khoản trường đối chiếu không thấy hai thông báo. |
| AFO-30 | Đạt | API đọc lịch sử hai phương án đã hoàn tất trên Supabase nhóm. |
| AFO-31 | Đạt | API tạo lịch kiểm tra và giao diện mở được biểu mẫu. |
| AFO-32 | Đạt | API chặn ca kiểm tra trùng lịch. |
| AFO-33 | Đạt | API công bố và kiểm tra học sinh thấy ca trên lịch. |
| AFO-34 | Một phần | Dữ liệu demo trả 6A1 đã chốt 1/1 ca và 6A2 0/1. Mở chi tiết 6A2 thấy ca chưa chốt ngày 16/11 lúc 08:00 tại D102. Cần kiểm tra từ thao tác chốt điểm danh của Giáo viên TV3. |
| AFO-35 | Một phần | Chi tiết dữ liệu demo của 6A1 khớp tổng hợp 1/12. Đợt đánh giá ngày 18/11 còn thiếu 11 học sinh. Cần kiểm tra từ thao tác nhập điểm của Giáo viên TV3. |
| AFO-36 | Đạt | Báo cáo chạy với lớp 10A1 và hiển thị hai ca trong tuần 16–22/11. Đổi học kỳ cùng năm giữ lớp, đổi sang năm khác đặt lớp về Tất cả. |
| AFO-37 | Đạt | Smoke API xác nhận xuất CSV lớp. CSV lịch chỉ chứa hai dòng 10A1 đúng ngày và phòng đã hiển thị, kể cả sau khi đổi lớp trên biểu mẫu mà chưa chạy lại. |

## Giao diện và phân quyền

- Đã mở đủ 10 màn ở mỗi tài khoản, trên máy tính và viewport 390 × 844. Lúc kiểm tra các màn không hiện lỗi tải và không cuộn ngang toàn trang. Tìm lớp 10A1, mở chi tiết rồi quay về vẫn giữ từ khóa và kết quả.
- Hai ID trường khác nhau và danh mục khối đúng cấp. Tám lượt đọc chéo trường đều trả 403, gồm lớp, giáo viên, lựa chọn báo cáo và thông báo ở cả hai chiều.
- Hai bản ghi trường trên Supabase cùng mang tên **Trường THPT Chuyên “Học Lại”**, dù nhãn đăng nhập và cấp học khác nhau. Cần chỉnh tên trong dữ liệu demo của nhóm để người trình bày phân biệt ngay trên thanh đầu trang.
- TypeScript và Vite build thành công. Backend chạy với PostgreSQL thử và Supabase đọc, đạt 47/47.

## Tỷ lệ

33/37 mã đạt theo phạm vi nghiệm thu đã nêu, tương đương **89,2%**. Bốn mã đạt một phần là AFO-22, AFO-23, AFO-34 và AFO-35. Chấm mỗi mục một phần 0,5 điểm cho kết quả 35/37, tương đương **94,6%**. AFO-09 đã được hoàn thiện trong đợt cải tiến tiếp theo.

## Kiểm tra giao diện sau cải tiến

- Giáo vụ THPT mở được lịch và lịch kiểm tra theo lớp 10A1. Với lớp 10A1 năm 2025–2026, lối mở truyền ID lớp và chọn học kỳ 2025–2026. Giáo vụ THCS mở được lịch kiểm tra theo lớp 6A1 ở chiều rộng 390 px.
- Hộp cập nhật trạng thái có ba lựa chọn và hiển thị lớp hiện tại. Ở 390 × 844 trên hai tài khoản, hộp thoại rộng 352 px và trang không cuộn ngang. Các ca xác nhận ghi chạy qua API trên PostgreSQL riêng.
- Giáo vụ THCS mở được chi tiết báo cáo điểm danh, điểm số và lịch sử phương án đã áp dụng. Giáo vụ THPT chạy báo cáo lịch lớp 10A1 tuần 16–22/11. Sau khi đổi bộ lọc biểu mẫu sang 11A1, CSV vẫn chứa đúng hai ca của 10A1 tại P101.
- Bộ kiểm thử backend đạt 47/47 với PostgreSQL thử riêng và smoke đọc Supabase. TypeScript và Vite build thành công. Lần kiểm tra này chưa chạy lại tương tác cảnh báo trên bản nháp sai ở UI. Bản nháp thiếu và thừa tiết được kiểm tra qua API.
