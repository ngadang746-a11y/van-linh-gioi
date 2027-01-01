# VẠN LINH GIỚI — bản thử nghiệm 0.1

Game nhập vai thế giới mở 3D chạy trên trình duyệt điện thoại. Bản thử nghiệm có địa hình 3D, nhân vật, điều khiển cảm ứng, linh thú hoang, thu phục cơ bản, túi đồ và phòng nhiều người chơi qua WebSocket.

## Chạy máy chủ trên Android bằng Termux

1. Cài Termux từ F-Droid: https://f-droid.org/packages/com.termux/
2. Mở Termux và chạy:

```sh
pkg update && pkg upgrade -y
pkg install nodejs-lts git -y
```

3. Tải mã nguồn vào điện thoại (có thể tải ZIP từ GitHub rồi giải nén vào thư mục `van-linh-gioi`). Nếu dùng Git:

```sh
git clone https://github.com/USERNAME/van-linh-gioi.git
cd van-linh-gioi
```

4. Cài thư viện và chạy:

```sh
npm install
npm start
```

5. Mở trình duyệt trên chính điện thoại: `http://127.0.0.1:3000`

## Chơi nhiều người trong cùng mạng Wi-Fi

Người chơi khác mở `http://DIA-CHI-IP-DIEN-THOAI:3000` (thay bằng IP LAN của điện thoại). Hai thiết bị cần cùng mạng Wi-Fi và Android không được dừng Termux.

## Đưa mã nguồn lên GitHub

Tạo repository tên `van-linh-gioi`, tải toàn bộ nội dung thư mục này lên. GitHub lưu mã nguồn; máy chủ vẫn chạy trong Termux trên điện thoại. Bản đầu tiên phục vụ game trực tiếp từ Node.js để WebSocket cùng nguồn hoạt động ổn định. GitHub Pages có thể được cấu hình sau nếu muốn tách website khỏi máy chủ.

## Điều khiển

- Dùng cần điều khiển bên trái để đi lại.
- Nút THU PHỤC để thử thu phục linh thú ở gần.
- Nút TÚI ĐỒ để xem vật phẩm.
- Nút ĐA NGƯỜI để kết nối máy chủ và hiển thị người chơi khác.

## Lưu ý

Đây là bản mẫu kỹ thuật 0.1, chưa phải game hoàn chỉnh. Dữ liệu người chơi hiện được lưu trong `data/players.json`. Không công khai máy chủ ra Internet khi chưa bổ sung xác thực, giới hạn truy cập và bảo vệ dữ liệu. Không xóa thư mục `data` nếu muốn giữ tiến trình.
