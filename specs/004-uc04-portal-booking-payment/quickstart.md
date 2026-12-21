# Quickstart — Nghiệm thu Portal UC-04

Chạy từ gốc `fe-datn` bằng Windows PowerShell 5.1.

```powershell
npm run lint
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx tsc -b
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm test
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run test:e2e -- --workers=1
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

- Luồng mocked ở `e2e/uc04-portal-booking-payment.spec.ts` phải bao phủ tạo đơn hai chế độ, hết hạn sau tải lại, thanh toán trực tiếp, mất SSE, hủy tại các bậc 100/50/0, lỗi đóng link và lọc trạng thái 0/1.
- Luồng live ở `e2e/uc04-portal-booking-payment-live.spec.ts` dùng NestJS tại `eed72d0`, MySQL local `127.0.0.1:3306`, seed tài khoản `e2e-*` vào schema tạm, và fixture gateway. Runner phải khởi động backend riêng, chạy migration, xác nhận tạo đơn thật/checkout thật và tự dọn process/schema kể cả khi test lỗi. Dùng cổng Portal riêng với `CI=1` để Playwright không tái sử dụng server, trỏ `VITE_API_BASE_URL` tới cổng backend loopback dành riêng cho test, kiểm tra cấu hình cổng/commit/schema trước khi seed, và xác nhận request của trình duyệt tới đúng backend cô lập trước khi thao tác booking. Nếu cổng bận, API URL sai hoặc backend khác commit, dừng suite.

```powershell
$live = @'
$env:LIVE_UC04 = '1'
$env:PLAYWRIGHT_PORT = '5184'
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8184'
$env:CI = '1'
npm run test:e2e -- e2e/uc04-portal-booking-payment-live.spec.ts --workers=1
exit $LASTEXITCODE
'@
powershell.exe -NoProfile -Command $live
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

Đạt khi unit, mocked, live, lint/build/typecheck và Independent Spec Review đều qua sau lần chỉnh sửa cuối. Lưu kết quả về `docs/task.md` và `docs/usecase-audit.md` của Portal. Xem [contract](contracts/portal-uc04.md) để đối chiếu từng hành vi.
