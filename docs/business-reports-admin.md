# Báo cáo siêu thị dành riêng cho Admin

Mở `/admin/bao-cao/` hoặc thẻ **Báo cáo siêu thị** trong Quản trị Admin. Dùng tài khoản NCN hiện có với vai trò `admin` trong Netlify Identity `app_metadata.roles`.

Dashboard có bộ chọn siêu thị và nhân viên, bảng chi tiết theo cách trình bày tháng 7, hồ sơ năng lực, Realtime và tải PNG của phần báo cáo đang xem. Giao diện nằm trong vỏ trang NCN và dùng chung lựa chọn sáng/tối.

Lần đầu chọn **Nhận dữ liệu bản riêng**, mở bản báo cáo riêng trên ChatGPT Sites, đăng nhập tài khoản chủ bản báo cáo rồi bấm **Chuyển sang NCN**. Trình nhận kiểm tra origin, cửa sổ mở và mã yêu cầu trước khi nhận. Có thể dùng **Cách cập nhật → Khôi phục file dữ liệu** nếu trình duyệt chặn cửa sổ chuyển.

Sau khi rà số và áp dụng ảnh hoặc nhập file, số liệu được lưu trong Netlify Blobs `ncn-business-reports-v1`. Các Admin dùng chung báo cáo. Ghi có kiểm tra phiên bản và ETag để không ghi đè bản vừa cập nhật ở máy khác. Bản trước đó được lưu làm bản sao khôi phục. Không đưa số liệu nhân viên hoặc ảnh nguồn vào kho mã công khai. Ảnh mới đọc lưu trong IndexedDB của thiết bị, không nằm trong file xuất hay chuyển giữa thiết bị.

`ncn-bi` xác thực lại người dùng bằng Identity `/user` trước khi trả HTML, đọc hoặc ghi dữ liệu. Khách nhận 401; thành viên thường/VIP nhận 403. Mọi phản hồi dùng `private, no-store` và tắt cache CDN. POST yêu cầu origin của chính website. Trang chứa dữ liệu chỉ được nhúng cùng origin.

Realtime gồm tổng quan doanh thu quy đổi, bảng BI doanh thu thực theo nhân viên/nhóm hàng và thi đua target ngày. Mỗi nguồn có ngày giờ riêng. Không cộng DT thực vào DTQĐ, không cộng ngày vào lũy kế và không tự chấm lại điểm sức khỏe. Đổi ảnh cùng ngày thay thế điểm ngày cũ; ảnh cũ hơn theo giờ bị chặn. Khi hai siêu thị khác ngày, phần tổng cụm liên quan để trống. Tỷ lệ tổng cụm tính từ số thực hiện/target đã làm tròn, có ghi chú; tỷ lệ một siêu thị giữ theo ảnh.

Kiểm tra: `node --test tests/ncn-bi.test.mjs`, toàn bộ bộ kiểm tra hiện có và `node scripts/build-public.mjs`. Có thể kiểm tra bundle hàm với esbuild, giữ `@netlify/*` là external như cấu hình của dự án. Không dùng tài khoản Admin giả hoặc sửa quyền trong trình duyệt để thử trên bản chính thức.

Hộp báo cáo dùng thân cuộn riêng và đầu hộp cố định. Khi một hộp mở trong iframe, cổng Admin đưa chính iframe đó vào top layer bằng Popover; không di chuyển hay tải lại iframe, nên giữ nguyên bộ lọc và ảnh đang chọn. Thông điệp trạng thái hộp chỉ được nhận từ đúng origin và chính cửa sổ con. Đóng hộp hoặc rời cổng Admin sẽ trả lại giao diện và cuộn trang.
