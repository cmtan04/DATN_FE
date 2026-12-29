# Rà soát giao diện UC-01 trên Web khách hàng

**Trạng thái Spec Kit** [SẴN SÀNG]

- `/signin` và menu tài khoản bao phủ đăng nhập và đăng xuất (UC-01.1–.2).
- `/user/profile` có thông tin cá nhân, đổi mật khẩu, tải ảnh đại diện và mục đăng ký làm Chủ cơ sở (UC-01.3–.4, UC-01.7).
- `/forgot-password` có các bước email, OTP và đặt lại mật khẩu. `/signup` có bước xác thực email sau đăng ký. `/register-owner` dành cho khách vãng lai (UC-01.5–.7). [Khai báo đường dẫn](../src/app/router/routes.ts)

## Phát hiện

1. **UC-01.7 — Khách hàng bị kẹt khi xác thực OTP hết hạn.** Khi máy chủ trả lỗi hết hạn lúc gửi hồ sơ, biểu mẫu hiện lỗi nhưng vẫn giữ mã xác thực cũ. Nút gửi lại và ô OTP vẫn khóa sau khi bộ đếm về 0. Chromium tái hiện được với phản hồi API giả lập. Cần cho phép xác thực lại và giữ các trường hồ sơ đã nhập. [OwnerUpgradeSection](../src/modules/user/components/OwnerUpgradeSection/index.tsx#L170)
2. **UC-01.1 — Nút đăng nhập có thể giữ biểu tượng tải sau lỗi.** Sau khi Admin bị từ chối, nút đã bấm được nhưng tên truy cập vẫn là `loading Đăng nhập`. Ca Playwright dùng tên chính xác hết thời gian chờ. Thao tác qua nút submit trong biểu mẫu vẫn đăng nhập Customer thành công với cùng dữ liệu giả lập. Cần đưa nút về tên và trạng thái hiển thị bình thường khi yêu cầu kết thúc. [SignIn](../src/modules/auth/pages/signIn/index.tsx#L145) · [Ca kiểm thử](../e2e/uc01-account.spec.ts#L298)

**Kiểm chứng.** Playwright chạy 7 ca với API giả lập, 6 đạt và 1 hết thời gian chờ như trên. Các trang công khai đã được mở bằng Chromium ở độ rộng 320, 390 và 1440 px.
