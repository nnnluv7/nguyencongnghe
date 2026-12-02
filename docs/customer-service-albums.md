# Phục vụ khách hàng

- `/phuc-vu/`: trang dịch vụ, liên kết từ trang chủ và menu; hình minh hoạ riêng.
- `/phuc-vu/hdsd/`: danh sách album, tìm tên không dấu, mở album bằng `?album=<id>`.
- Khách không cần tài khoản: xem ảnh, phóng to, chuyển ảnh, tải WebP hoặc tải cả album ZIP với tên tiếng Việt.
- Admin: tạo/sửa album, chọn nhiều ảnh để tải lên, xoá từng ảnh và xoá album trống. Đăng nhập bằng tài khoản website hiện có.

## Dữ liệu và quyền

Netlify Function `ncn-customer` dùng store `ncn-customer-manuals-v1` với strong consistency. Album và con trỏ ảnh nằm trong một index có ETag/CAS, dữ liệu ảnh là blob bất biến. Ảnh không hết hạn tự động.

GET `list`, `album`, `photo` là công khai. GET `me` chỉ trả cờ Admin; `album&manage=1` và mọi POST xác minh lại Identity bằng cookie hiện có. Quyền Admin chỉ lấy từ app_metadata phía máy chủ. POST yêu cầu Origin trùng website. Preview không chạm dữ liệu production.

POST gồm `save-album`, `upload`, `delete-photo`, `delete-album`. Tạo album và upload dùng request UUID để thử lại không nhân bản. Đổi tên album kiểm tra version. Xoá ảnh ẩn con trỏ trước, ghi tombstone rồi xoá blob; Admin có thể bấm “Hoàn tất xoá” sau một lỗi kết nối. Xoá album chỉ thành công khi không còn ảnh, kể cả ảnh đang xoá.

Ảnh đầu vào được giải mã, kiểm tra định dạng và mã hoá lại bằng Sharp, bỏ EXIF, sửa hướng và tạo thumbnail. Giao diện nhận JPG/PNG/WebP dưới 20 MB, tối ưu trước khi gửi; API giới hạn 3 MB mỗi ảnh, 300 ảnh/album, 200 album, 5.000 ảnh. Ảnh tải về là WebP; ZIP được tạo ở trình duyệt, giới hạn 250 MB mỗi lượt.

## Kiểm tra

`node --test tests/ncn-customer.test.mjs` kiểm tra quyền, Origin, preview isolation, đồng thời/idempotency, ETag, xoá ảnh/album, EXIF và ZIP bằng Python zipfile độc lập.

`node scripts/build-public.mjs` rồi `node tests/browser/ncn-customer.mjs` kiểm tra giao diện đã build, khách ở 1280/390 px, viewer, tải WebP/ZIP, tạo/sửa/upload/xoá bằng Admin, đăng xuất và chống chèn HTML. Chỉ dùng ảnh sinh thử và store trong bộ nhớ riêng; không gọi production.
