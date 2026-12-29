# Research — Portal UC-02 (`fe-datn`)

## 1. Hiện trạng mã nguồn liên quan

- **`src/modules/user/type.ts` & `api/user.api.ts`**:
  - `NotificationItem` hiện thiếu trường `type: string`.
  - `userApi.listNotifications` đang gọi `GET /notifications/me` không truyền `includeUnreadCount=true` và không nhận `AbortSignal`.
  - `userApi.markNotificationRead(id)` gọi `PATCH /notifications/:id/read`.
- **`src/modules/user/hooks/useNotifications.ts`**:
  - `notificationsQueryKey` đang dùng cố định `["notifications", "me"]` -> dễ rò cache nếu đổi tài khoản nhanh hoặc query cũ chưa hủy. Cần tách theo `userId`: `notificationsQueryKeys.me(userId)` (`["notifications", "me", userId]`) và bật `enabled: enabled && userId !== undefined`.
  - `useMarkNotificationRead(userId)` hiện chỉ `invalidateQueries` trong `onSuccess`, chưa kiểm tra `isCurrent()` chống phiên cũ, chưa cập nhật optimistic/confirmed `unreadCount`, và chưa hủy/đồng bộ lại cache khi gặp `403`/`404`.
- **`src/modules/user/hooks/useNotificationStream.ts` & `src/app/providers/NotificationStream.tsx`**:
  - Đã lắng nghe `AUTH_TOKEN_REFRESHED_EVENT` để reconnect khi token xoay vòng.
  - Thiếu `audience=client` trong query string của `/notifications/stream/:userId`.
  - Chưa kiểm tra `item.type` và `item.userId === userId` trước khi gộp cache.
  - Chưa có `onopen` / terminal `onerror` (`EventSource.CLOSED`) để đồng bộ lại lịch sử qua `GET /notifications/me?includeUnreadCount=true`.
- **`src/shared/components/NavBar/NavNotifications/index.tsx`**:
  - Chưa hiển thị `unreadCount` từ server, chưa có nhãn loại thông báo (`typeLabels` + fallback `"Chung"`), chưa có UI `isLoading` / `isError` + nút `"Thử lại"`, dùng `List.Item` clickable thay vì `<button>` chuẩn bàn phím/a11y, và chưa báo lỗi khi `markRead` thất bại.
- **`src/shared/stores/notification.store.ts`**:
  - Không có bất kỳ file nào trong `src/` import store này (`Select-String` trả 0 kết quả). Giữ nguyên không dùng để tránh duplicate server state (Constitution IV).

## 2. Chiến lược Live Full-Stack E2E

- Tái sử dụng build đã nghiệm thu của `be-datn` tại `C:\Users\ADMIN\.codex\worktrees\uc02-be\be-datn` (hoặc truyền qua `UC02_BE_WORKTREE`) và MySQL local cổng `3306` với schema tạm `uc02_fe_e2e_<uuid>`.
- Seed tài khoản Khách hàng `e2e-` và kích hoạt sự kiện nghiệp vụ thật (ví dụ nâng cấp hồ sơ / duyệt hồ sơ hoặc thông báo đặt phòng) để kiểm chứng SSE `audience=client`, DOM chuông, `PATCH /notifications/:id/read`, phục hồi khi ngắt kết nối và dọn schema sạch sau khi chạy.
