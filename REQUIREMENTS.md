# ♣️ Web App Tính Điểm Sâm Lốc (Zero-Sum Game) ♦️

Ứng dụng web tối ưu cho thiết bị di động giúp tính toán và theo dõi điểm số các trận bài (Sâm Lốc, Phỏm, Tiến Lên) theo cơ chế tổng bằng không.

## 🚀 Công nghệ sử dụng
- **Framework:** Next.js 14+ (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **State Management:** React Hooks (`useState`, `useEffect`) kết hợp `localStorage` để lưu trữ dữ liệu offline.

## 🎯 Logic & Tính năng cốt lõi (Quy tắc cho Cursor)

### 1. Cơ chế Zero-Sum (Bắt buộc)
- Mỗi ván đấu bao gồm đúng **4 người chơi**.
- Người thắng nhập số **Dương** (ví dụ: `60`), người thua nhập số **Âm** (ví dụ: `-15`).
- Hệ thống chỉ cho phép "Chốt điểm" khi **Tổng điểm ván đó bằng đúng 0**. Nếu lệch, hiển thị thông báo lỗi rõ ràng và chặn ghi dữ liệu.

### 2. Các chức năng trên giao diện
- **Đổi tên người chơi:** Cho phép nhấp trực tiếp vào tên của từng người trên bảng để sửa đổi nhanh.
- **Hoàn tác (Undo):** Cho phép xóa ván đấu gần nhất nếu lỡ nhập sai điểm.
- **Chơi trận mới (Reset):** Xóa toàn bộ lịch sử và đưa điểm số về 0 (yêu cầu có popup xác nhận).
- **Lưu trạng thái:** Sử dụng `localStorage` để khi F5 hoặc đóng trình duyệt, dữ liệu trận đấu hiện tại không bị mất.

### 3. Quy chuẩn UI/UX cho Mobile
- Giao diện **Mobile-First**, bố cục dọc, không có thanh cuộn ngang, các nút bấm to, dễ thao tác bằng một tay.
- Các ô nhập điểm phải có thuộc tính `inputMode="numeric"` để tự động bật bàn phím số (nút âm/dương) trên iOS và Android.
- Hiển thị màu sắc trực quan: Điểm số dương (Thắng) màu xanh lá (`text-emerald-600`), điểm số âm (Thua) màu đỏ (`text-rose-600`).

## 🛠️ Hướng dẫn phát triển với Cursor

Khi cần chỉnh sửa hoặc code tính năng này bằng Cursor, hãy mở **Composer (`Ctrl + I` hoặc `Cmd + I`)**, gõ tag `@README.md` và sử dụng prompt sau:

> *"Dựa vào tài liệu cấu trúc và logic trong @README.md, hãy tạo/cập nhật file `src/app/page.tsx` để hoàn thiện toàn bộ mã nguồn cho ứng dụng tính điểm này."*