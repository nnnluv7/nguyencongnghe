# Phục vụ khách hàng

- `/phuc-vu/`: trang dịch vụ, liên kết từ trang chủ và menu; hình minh hoạ riêng.
- `/phuc-vu/hdsd/`: danh sách album, tìm tên không dấu, mở album bằng `?album=<id>`.
- Khách không cần tài khoản: xem ảnh, phóng to, chuyển ảnh, tải từng file hoặc cả album ZIP với tên tiếng Việt.
- Admin: tạo/sửa album, chọn nhiều ảnh để tải lên, thay file gốc cho từng ảnh, xoá ảnh và xoá album trống. Đăng nhập bằng tài khoản website hiện có.

## File gốc và bản xem trên web

Ảnh mới được giữ nguyên byte, định dạng, kích thước và metadata của file Admin chọn. Trình duyệt chỉ đọc file và tính SHA-256; không vẽ qua canvas hoặc nén lại. JPG/JPEG, PNG và WebP tĩnh được kiểm tra bằng Sharp ở máy chủ, tối đa 20.000.000 byte và 100 triệu pixel mỗi ảnh.

File gốc, bản xem WebP tối đa 2400 px và thumbnail tối đa 800 px được lưu thành ba blob riêng. Chỉ bản xem/thumbnail được sửa hướng, bỏ metadata và tối ưu. Trang album dùng thumbnail; viewer dùng bản xem và chỉ tải file gốc khi phóng to. Tải ảnh lẻ và tải ZIP đều lấy blob gốc, giữ đúng đuôi file. ZIP xác minh lại độ dài và SHA-256 trước khi đóng gói.

Upload nhỏ dùng JSON với base64 tối đa 3 MiB. File lớn được gửi từng phần 2 MiB qua `upload-part`, dưới giới hạn payload của Netlify. Từng phần được kiểm tra chiều dài/hash, tên khoá gắn với Admin/album/request UUID/hash toàn file; hoàn tất upload kiểm tra lại SHA-256 và giải mã ảnh trước khi công khai. Bản gốc được trả bằng streaming response để tải được file lớn hơn giới hạn buffered response. Các phần tải dở chưa công khai được dọn sau 24 giờ bởi `ncn-customer-cleanup` chạy mỗi giờ.

Ảnh có trước thay đổi này chỉ còn WebP đã nén, nên `hasOriginal:false` và tiếp tục tải đúng bản đang có. Không gắn nhãn file gốc cho các ảnh này. Admin có nút “Thay bằng ảnh gốc” để thay riêng file, giữ ID, tên hiển thị, ngày đăng, thứ tự và album. Thay ảnh dùng version/CAS; file cũ chỉ được dọn sau khi ba file mới được lưu và index cập nhật thành công. Nếu dọn file cũ bị gián đoạn, các khoá còn lại nằm trong `retiredKeys` và được xoá cùng ảnh.

## Dữ liệu và quyền

Netlify Function `ncn-customer` dùng store `ncn-customer-manuals-v1` với strong consistency. Album và con trỏ ảnh nằm trong một index có ETag/CAS, dữ liệu ảnh là blob bất biến. Ảnh không hết hạn tự động.

GET `list`, `album`, `photo` là công khai. GET `me` chỉ trả cờ Admin; `album&manage=1` và mọi POST xác minh lại Identity bằng cookie hiện có. Quyền Admin chỉ lấy từ app_metadata phía máy chủ. POST yêu cầu Origin trùng website. Preview không chạm dữ liệu production.

POST gồm `save-album`, `upload-part`, `upload`, `delete-photo`, `delete-album`. Tạo album và upload dùng request UUID để thử lại không nhân bản. Đổi tên album và thay ảnh kiểm tra version. Xoá ảnh ẩn con trỏ trước, ghi tombstone rồi xoá mọi file gốc/xem/thumbnail/file cũ; Admin có thể bấm “Hoàn tất xoá” sau một lỗi kết nối. Xoá album chỉ thành công khi không còn ảnh, kể cả ảnh đang xoá. Giới hạn 300 ảnh/album, 200 album, 5.000 ảnh; ZIP tối đa 250 MiB.

## Kiểm tra

`node --test tests/ncn-customer.test.mjs` kiểm tra quyền, Origin, preview isolation, byte/SHA-256 file gốc JPG/PNG/WebP, upload nhiều phần, ETag, idempotency, thay file và xoá/cleanup, EXIF của từng loại file và ZIP bằng Python zipfile độc lập.

`node scripts/build-public.mjs` rồi `node tests/browser/ncn-customer.mjs` kiểm tra giao diện đã build, khách ở 1280/390 px, viewer, tải file gốc/ZIP, upload nhỏ/lớn, thay file bằng Admin, sửa/xoá, đăng xuất và chống chèn HTML. Chỉ dùng ảnh sinh thử và store trong bộ nhớ riêng; không gọi production.
