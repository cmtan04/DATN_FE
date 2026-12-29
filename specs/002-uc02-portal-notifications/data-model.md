# Data Model — Portal Notifications (`fe-datn`)

## 1. `NotificationItem` (`src/modules/user/type.ts`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `number` | Safe integer `>= 1` | Định danh duy nhất thông báo |
| `userId` | `number` | Safe integer `>= 1` | Phải khớp `user.id` của phiên hiện tại |
| `type` | `string` | Non-null string | Mã loại sự kiện backend; chuỗi rỗng hoặc loại lạ hiển thị nhãn `"Chung"` |
| `title` | `string` | Non-null string | Tiêu đề thông báo |
| `message` | `string` | Non-null string | Nội dung tóm tắt |
| `isRead` | `boolean` | `true \| false` | Trạng thái đã đọc |
| `createdAt` | `string` | ISO date string | Dùng sắp xếp mới nhất trước (`createdAt DESC, id DESC`) |
| `updatedAt` | `string` | ISO date string | Thời điểm cập nhật cuối |

## 2. `NotificationList` (`src/modules/user/type.ts`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `items` | `NotificationItem[]` | Non-null array | Giữ thứ tự từ server / merge mới nhất trước |
| `unreadCount` | `number` | Safe integer `>= 0` | Tổng chưa đọc do backend trả và cập nhật nhất quán |

## 3. `PortalNotificationSession`

| Attribute | Source | Rule |
|---|---|---|
| `userId` | `useAuth().user?.id` | Dùng để scope `notificationsQueryKeys.me(userId)` và lọc message SSE |
| `audience` | Hằng số `"client"` | Bắt buộc truyền trên `GET /notifications/stream/:userId?token=...&audience=client` |
| `accessToken` | `getAccessToken()` + `AUTH_TOKEN_REFRESHED_EVENT` | Không đưa vào query key; thay đổi token sẽ đóng stream cũ và mở stream mới |
