# Quickstart — Kiểm chứng UC-02 Portal (`fe-datn`)

## Kiểm tra cục bộ

Tại `d:\DATN\CODE\fe-datn`:

```powershell
npm test
npm run lint
npm run build
npm run test:e2e -- e2e/uc02-notifications.spec.ts
```

Kiểm tra danh sách theo thứ tự mới nhất trước, `unreadCount`, nhãn loại + `"Chung"`, trạng thái trống/tải/lỗi + nút `"Thử lại"`, đánh dấu đã đọc 1 lần, lỗi `403`/`404` & lỗi mạng, khử trùng SSE, tự đồng bộ sau mất kết nối, xoay vòng token và dọn cache khi đăng xuất / đổi tài khoản.

## Live full-stack

1. Dùng backend UC-02 (`C:\Users\ADMIN\.codex\worktrees\uc02-be\be-datn`) và MySQL local cổng `3306` với schema riêng `uc02_fe_e2e_*` và tài khoản tiền tố `e2e-`.
2. Đặt `VITE_API_BASE_URL` tới loopback backend, `LIVE_E2E=1`, `UC02_BE_WORKTREE`, `PLAYWRIGHT_PORT` riêng (ví dụ `5176`) và chạy:
   ```powershell
   npm run test:e2e -- e2e/uc02-notifications-live.spec.ts
   ```
3. Kiểm chứng:
   - Đăng nhập Portal (`audience=client`), kiểm tra `EventSource` mở với `audience=client`.
   - Phát sự kiện nghiệp vụ thật qua API backend, đo độ trễ từ trước khi gửi request tới khi thông báo hiển thị trên chuông đạt `< 1000 ms`.
   - Đánh dấu đã đọc, reload kiểm tra bền vững trạng thái đã đọc và `unreadCount`.
   - Ngắt kết nối mạng/SSE, phát sự kiện thứ hai ngoài trình duyệt, khôi phục kết nối và xác nhận danh sách + badge tự đồng bộ.
   - Kiểm tra cách ly dữ liệu giữa hai tài khoản Portal khác nhau và dọn sạch schema tạm sau khi chạy.
