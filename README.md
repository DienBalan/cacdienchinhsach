# Hệ thống thống kê chính sách - Xã Thái Mỹ

## Thành phần
- `Code.gs`: backend Google Apps Script, tự tạo Google Sheets, CRUD, dashboard và xuất Excel.
- `Index.html`: giao diện web responsive, biểu đồ Chart.js.
- `appsscript.json`: cấu hình Apps Script và quyền truy cập.

## Cài đặt
1. Mở https://script.google.com/home và tạo dự án Apps Script độc lập.
2. Đổi tên file mặc định `Code.gs`, dán nội dung trong `Code.gs`.
3. Nhấn dấu `+` > HTML, đặt tên chính xác `Index`, dán nội dung `Index.html`.
4. Vào Project Settings, bật hiển thị `appsscript.json` nếu cần; thay nội dung manifest bằng file đi kèm.
5. Chọn hàm `setupDatabase` và nhấn Run. Cấp quyền Google Sheets/Drive khi được hỏi.
6. Mở Execution log (Nhật ký thực thi), lấy `DATABASE_URL` để mở Google Sheets đã tạo.
7. Deploy > New deployment > Select type: Web app.
   - Execute as: Me
   - Who has access: chọn phạm vi phù hợp với quy định cơ quan (khuyến nghị giới hạn người dùng được phép).
8. Nhấn Deploy, cấp quyền và mở URL Web App.

## Cấu trúc dữ liệu được tạo tự động
- HoSoChinhSach
- NhanSu
- DanhMucAp
- DanhMucDien
- DanhMucTinhTrang
- DanhMucHinhThucNhan

Các sheet danh mục được nạp dữ liệu mẫu ban đầu. Có thể chỉnh sửa trực tiếp danh mục trong Google Sheets.

## Lưu ý quan trọng
- Dữ liệu khởi tạo là trống; các con số trên Dashboard sẽ bắt đầu có sau khi nhập dữ liệu thật.
- Danh mục diện chính sách, tình trạng và hình thức nhận được nạp dữ liệu khởi tạo tham khảo. Danh sách ấp để trống, cần nhập đúng danh sách chính thức của địa phương vào sheet `DanhMucAp` trước khi nhập hồ sơ.
- Chưa cấu hình đăng nhập/phân quyền theo từng tài khoản. Hãy giới hạn quyền truy cập khi Deploy; không công khai dữ liệu cá nhân.
- Không nhập CCCD, số điện thoại hoặc thông tin cá nhân thật vào bản thử nghiệm chưa được phê duyệt. Cần tuân thủ quy định bảo vệ dữ liệu cá nhân và quy chế nội bộ.
- Tệp Excel được tạo qua Google Drive API export endpoint; tài khoản triển khai cần quyền Drive và quyền gọi dịch vụ ngoài.
- Nếu Google yêu cầu cấp quyền bổ sung, kiểm tra OAuth scopes trong `appsscript.json`, lưu dự án rồi chạy lại `setupDatabase`.
