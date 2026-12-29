# Hợp đồng Portal Notifications — UC-02

| Tương tác | Hành vi Desktop Web Portal (`fe-datn`) |
|---|---|
| `GET /notifications/me?includeUnreadCount=true` | Gọi qua `axiosClient` kèm `AbortSignal` khi `isAuthenticated && userId !== undefined`. Trả `{ items, unreadCount }`, giữ thứ tự backend. `401` theo vòng đời refresh/logout hiện có; lỗi khác hiển thị `Alert` + nút `"Thử lại"`. |
| `PATCH /notifications/:id/read` | Chỉ gửi cho mục `isRead === false`. `200` xác nhận `isRead: true` và giảm `unreadCount` đúng `1` (kèm resync). `403`/`404` báo lỗi và đồng bộ lại danh sách; lỗi mạng báo lỗi và giữ trạng thái đã xác nhận. |
| `GET /notifications/stream/:userId` | `EventSource` truyền `token` và `audience=client`. Xác thực payload `NotificationItem` + `item.userId === userId`, chống trùng theo `id`, sắp xếp mới nhất trước. `onopen` và terminal `onerror` (`EventSource.CLOSED`) hủy query đang chạy và đồng bộ lại qua GET. |
| Nhãn phân loại (`type`) | Map nhãn tiếng Việt theo ma trận sự kiện (`BOOKING_CREATED`, `PAYMENT_SUCCEEDED`, `HOLD_EXPIRED`, `BOOKING_CANCELLED`, `REFUND_REQUESTED`, `REVIEW_REPLIED`, `OWNER_APPLICATION_DECIDED`, ...); loại cũ/chưa nhận diện hiển thị `"Chung"`. |
| Giao diện (`NavNotifications`) | Hiển thị `unreadCount` trên `Badge`, trạng thái tải (`role="status"`), rỗng (`Empty`), lỗi + thử lại, item chưa đọc dùng `<button>` hỗ trợ bàn phím và `aria-description` cho nút chuông. |
