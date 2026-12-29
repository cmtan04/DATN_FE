# Quickstart: 007-portal-api-sync

## Chuẩn bị
- `be-datn` ở `develop`, đã `npm run build`.
- MySQL local `3306`. Fixture live tự tạo và xóa schema `uc07_fe_e2e_*`; không chạm schema của ứng dụng.

## Lệnh
```powershell
npm run lint
npm run build
npm test
npx playwright test e2e/uc07-portal-api-sync.spec.ts
$env:LIVE_E2E = '1'; $env:VITE_USE_MOCK = 'false'; $env:VITE_API_BASE_URL = 'http://127.0.0.1:8089'; npx playwright test e2e/uc07-portal-api-sync-live.spec.ts
```

## Kịch bản
1. **Hoàn tiền**: đơn `NEEDS_BANK_INFO` hiện lý do → cập nhật tài khoản → "Chờ duyệt hoàn tiền".
2. **Hủy đơn**: chọn ngân hàng, hủy → yêu cầu gửi `bankBin`, không gửi `bankName`. Cho `GET /banks` lỗi → gõ được tên.
3. **Hỏi đáp**: gửi câu hỏi → nhãn chờ trả lời. Gửi câu có số điện thoại → thấy lý do, chữ còn nguyên. Đăng xuất → câu chờ biến mất.
4. **Vé**: đơn còn hơn 72 giờ hiện thời điểm mở; đơn còn dưới 72 giờ hiện số.
5. **Không đến**: gửi giải trình → "Đang xem xét", nút biến mất.
6. **Phần nhỏ**: thẻ có số lượt đánh giá, bộ lọc không có loại hình đã tắt.
7. **Hết quyền phản hồi**: dùng đơn `CLOSED` để nhận 409, không dùng đơn vừa quá hạn.

Kết quả mong đợi: mọi lệnh 0 lỗi, schema tạm đã bị xóa.
