# CHẠM — Card Game Kết Nối

**Slogan:** Đôi khi, chỉ cần một câu hỏi đúng.

Website quản trò dành cho cặp đôi, đội nhóm và người chơi cá nhân. Bộ game có đúng **200 lá**:

- 90 lá **Tâm sự**
- 90 lá **Hiểu nhau**
- 20 lá **Đặc biệt**

Mỗi lá đều có mã, chế độ, loại game, cấp độ, số người, nội dung, cách chơi, thời gian, điểm, hình phạt và ghi chú an toàn khi cần.

Website có **hai giao diện riêng** dùng chung một bộ dữ liệu:

- **Mobile:** một cột, chữ tiếng Việt dễ đọc, bảng điểm cuộn ngang, nút bốc và cụm thao tác luôn gần ngón tay.
- **Windows:** bố cục rộng ba cột, có minh họa bộ bài, bảng điểm và phần nhắc quản trò riêng.

Giao diện được chọn tự động theo kích thước màn hình và có nút đổi Mobile/Windows ở thanh trên. Trên màn hình điện thoại quá hẹp, chế độ Windows sẽ không được bật để tránh tràn hoặc cắt chữ.

Mỗi lá chỉ được bốc một lần trong một ván. Game lưu ngay lịch sử bốc thẻ trên thiết bị, nên tải lại trang hoặc đóng rồi mở trình duyệt vẫn tiếp tục đúng ván cũ. Chỉ nút **Bắt đầu lại** mới xóa lịch sử này.

## Chạy ngay trên máy

Không cần cài Node.js.

1. Tải toàn bộ thư mục này về máy.
2. Nhấp đúp file `index.html`.
3. Game mở bằng Chrome, Edge hoặc trình duyệt mặc định.

## Đưa lên GitHub Pages

1. Tạo một repository mới trên GitHub.
2. Tải toàn bộ file trong thư mục này lên **thư mục gốc** của repository.
3. Vào **Settings → Pages**.
4. Ở mục **Build and deployment**, chọn **Deploy from a branch**.
5. Chọn nhánh **main**, thư mục **/(root)** rồi bấm **Save**.
6. Chờ GitHub xuất hiện đường dẫn website rồi mở để chơi.

Không cần chạy `npm install`, `npm run dev` hoặc cấu hình máy chủ.

## Chỉnh nội dung thẻ

Mở file `cards.js`. Mỗi lá có cấu trúc:

```js
card(
  "TS001",
  "Tên thẻ",
  ["Tất cả"],
  "Tâm sự",
  "Phá băng",
  "Nhẹ nhàng",
  "1–15",
  "Nội dung câu hỏi hoặc nhiệm vụ",
  "Cách thực hiện",
  "45 giây",
  1,
  "Hình phạt nhẹ",
  "Ghi chú an toàn nếu cần"
)
```

Không đổi tên các trường hoặc xóa dấu phẩy giữa các lá. Sau khi sửa, tải lại trang bằng `Ctrl + F5`.

## Các file chính

- `index.html`: giao diện và nội dung giới thiệu
- `styles.css`: màu sắc, bố cục và hiệu ứng
- `cards.js`: toàn bộ dữ liệu 200 lá
- `app.js`: lượt chơi, điểm, bộ lọc, bộ đếm và xuất dữ liệu
- `.nojekyll`: giúp GitHub Pages phục vụ file tĩnh nguyên trạng

## Dữ liệu và quyền riêng tư

Game không cần tài khoản và không gửi tên người chơi lên máy chủ. Ván đang chơi, điểm số, lượt hiện tại và danh sách lá đã bốc được lưu bằng `localStorage` ngay trên trình duyệt của thiết bị.
