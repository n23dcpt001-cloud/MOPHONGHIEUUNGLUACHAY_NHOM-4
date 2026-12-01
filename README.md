# 🔥 Mô Phỏng Hiệu Ứng Lửa, Khói & Quá Trình Cháy (Level 3)

Đồ án môn **Lập trình Đồ họa Game** — Mô phỏng quá trình cháy lan trên một vật thể đồng nhất (**tờ giấy**) kết hợp hệ thống hạt đa lớp, tương tác vật lý thời gian thực và tổng hợp âm thanh không dùng thư viện ngoài.

---

## 🚀 Hướng dẫn chạy chương trình (Dành cho nhóm làm báo cáo)

Dự án cung cấp sẵn **2 phiên bản** trong cùng thư mục để thuận tiện cho việc kiểm thử và chấm điểm:

1. **Chạy trực tiếp không cần cài đặt (Khuyên dùng để test & chụp ảnh báo cáo):**
   * Tải dự án về máy (`Code` $\rightarrow$ `Download ZIP` $\rightarrow$ Giải nén).
   * Click đúp mở trực tiếp tệp **`MoPhongHieuUngLuaChay.html`** bằng trình duyệt Chrome hoặc Edge.
2. **Chạy bản tách module (Môi trường lập trình):**
   * Mở thư mục bằng **Visual Studio Code**.
   * Chuột phải vào tệp **`index.html`** $\rightarrow$ chọn **Open with Live Server**.

---

## 🎮 Hướng dẫn thao tác & Tính năng chính

* **Hột quẹt tương tác (`Lighter`):** Di chuyển chuột để điều khiển hột quẹt. **Nhấn giữ chuột trái** để bật lửa (nút bấm lún xuống, lóe tia lửa đá và bùng lửa gas) châm cháy vào mặt giấy.
* **Tác động của Gió (`Wind Slider`):** Kéo thanh trượt từ `-100` đến `+100` để thổi lửa, khói và đẩy hướng cháy lan sang trái hoặc phải theo thời gian thực.
* **Tốc độ cháy (`Burn Speed`):** Điều chỉnh tốc độ tiêu hao nhiên liệu và tốc độ lan nhiệt từ `0.4x` đến `2.2x`.
* **Chế độ Debug (`Debug Telemetry`):** Tích chọn để hiển thị khung lưới Cellular Automata màu xanh lá trên vùng đang cháy, vector hướng gió, chỉ số **FPS**, số lượng hạt hoạt động và số ô giấy đang cháy (phục vụ chụp ảnh báo cáo và thuyết trình).
* **Âm thanh vật lý (`Sound Toggle`):** Bật/tắt hiệu ứng âm thanh tổng hợp thời gian thực.
* **Làm mới (`[R]`):** Nhấn phím `R` hoặc bấm nút **Làm mới tờ giấy** để khôi phục trạng thái ban đầu.

---

## 📂 Kiến trúc mã nguồn (5 Module hướng đối tượng)

| Tên tệp | Vai trò & Chức năng chính |
| :--- | :--- |
| **`MoPhongHieuUngLuaChay.html`** | Tệp đóng gói gộp toàn bộ HTML/CSS/JS để chạy offline 100% mà không bị lỗi CORS. |
| **`index.html`** | Giao diện chính phong cách Galaxy (Glassmorphism) chứa khung `<canvas>` `800x600` và bảng điều khiển. |
| **`main.js`** | Khởi tạo môi trường, bắt sự kiện chuột/bàn phím, chạy vòng lặp `gameLoop` (`requestAnimationFrame`) và vẽ Debug HUD. |
| **`PaperGrid.js`** | Quản lý ma trận lưới tờ giấy (`75 x 100` ô, mỗi ô `4x4 px`) và thuật toán cháy lan **Cellular Automata**. |
| **`Lighter.js`** | Vẽ mô hình hột quẹt 2D, xử lý góc nghiêng khi châm lửa, tia lửa đá và độ tạt ngọn lửa theo quán tính chuột/gió. |
| **`ParticleSystem.js`** | Quản lý vòng đời của 4 lớp hạt (**Lửa**, **Khói**, **Tàn lửa**, **Mảnh tro**) với tối đa `2.400` hạt. |
| **`SoundManager.js`** | Tổng hợp âm thanh thời gian thực bằng **Web Audio API** (không dùng file `.mp3` ngoài). |

---

## 🧠 Tóm tắt thuật toán & Kỹ thuật đồ họa (Nội dung trọng tâm cho Báo cáo)

### 1. Mô phỏng cháy lan bằng Ô tự động (Cellular Automata - `PaperGrid.js`)
* Tờ giấy được chia thành lưới các ô vuông nhỏ, mỗi ô lưu trữ `state` (trạng thái), `fuel` (nhiên liệu `1.0 -> 0.0`), `heat` (nhiệt độ `0.0 -> 1.0`) và `ashTimer`.
* **Vòng đời 4 trạng thái vật chất:**
  `INTACT` (Giấy nguyên / Xém nâu khi `heat > 0.15`) $\rightarrow$ `BURNING` (Than hồng vàng-cam-đỏ) $\rightarrow$ `ASH` (Tro đen) $\rightarrow$ `GONE` (Rụi thủng lỗ).
* **Truyền nhiệt bất đẳng hướng:** Mỗi ô đang cháy truyền nhiệt sang 8 ô lân cận có nhân hệ số ngẫu nhiên (`Math.random()`), trọng số đối lưu hướng lên (`upwardBias = 1.35`) và hệ số hướng gió (`windBias`).

### 2. Hệ thống hạt đa lớp & Tối ưu 60 FPS (`ParticleSystem.js`)
* **4 lớp hạt phối hợp:**
  * `FLAME`: Hình lưỡi lửa thuôn nhọn có làm mờ (`blur`), xoay góc theo vector vận tốc thực tế (`Math.atan2`), chuyển 3 tầng màu theo tuổi thọ hạt.
  * `SMOKE`: Phình to dần theo thời gian, uốn lượn theo sóng lượng giác đa tần số.
  * `EMBER`: Tàn lửa nhỏ bay vọt lên cao.
  * `ASH`: Mảnh tro đen bay lên theo khí nóng rồi nguội và rơi chao đảo, giả lập hiệu ứng lật 3D bằng hàm `Math.cos`.
* **Kỹ thuật tối ưu hiệu năng:**
  * **Object Pooling:** Khởi tạo sẵn mảng tĩnh `2.400` hạt và tái sử dụng lại các hạt đã hết vòng đời, loại bỏ hiện tượng giật khung hình do Garbage Collection.
  * **Offscreen Canvas Sprites:** Vẽ sẵn các mẫu gradient của lửa/khói lên canvas ẩn lúc khởi động và dùng `drawImage()` để kết xuất thay vì tính gradient mỗi khung hình.
* **Chế độ hòa trộn (Composite Operations):** Dùng `lighter` (cộng sáng) để tạo độ rực cho tâm lửa và `source-atop` để ánh sáng cam của lửa hắt ngược lên bề mặt giấy trắng xung quanh mép cháy.

### 3. Tổng hợp âm thanh thủ tục (Procedural Audio - `SoundManager.js`)
* Sử dụng **Web Audio API** tạo bộ đệm **Pink Noise** (thuật toán Paul Kellet) và **White Noise** kết hợp các bộ lọc tần số (`BiquadFilterNode`):
  * *Tiếng hột quẹt:* Sóng tam giác tần số cao tạo tiếng *tách* cơ học + nhiễu trắng lọc thông dải `3800Hz` tạo tiếng *xẹt* đá lửa + tiếng *xì* khí gas.
  * *Tiếng lửa cháy:* Nhiễu hồng lọc thông thấp `420Hz` tự động tăng giảm âm lượng theo số lượng ô đang cháy, kèm các xung nhiễu ngắn tạo tiếng nổ lách tách.
  * *Tiếng gió:* Nhiễu hồng qua bộ lọc cộng hưởng (`Q = 4.2`) thay đổi tần số theo biến thiên hàm Sin và thanh trượt gió.
