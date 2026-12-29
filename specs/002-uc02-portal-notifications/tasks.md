---
description: "Implementation tasks for Desktop Web Portal notifications (UC-02.1–02.3)"
---

# Tasks: Quản lý thông báo cá nhân trên Desktop Web Portal (`fe-datn`)

**Input**: Tài liệu trong `specs/002-uc02-portal-notifications/`.

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/portal-notifications.md](contracts/portal-notifications.md).

**Tests**: Unit (Vitest), mocked Playwright E2E và live full-stack Playwright E2E theo định nghĩa PASS của workspace. Viết kiểm chứng trước hoặc song hành chặt chẽ với code tương ứng.

**Organization**: Các pha theo thứ tự `UC-02.1`, `UC-02.2` và `UC-02.3`.

## Phase 1: Setup

- [X] T001 Xác nhận baseline trong `d:\DATN\CODE\fe-datn` (`npm run lint`, `npm run build`, `npm test`, `npm run test:e2e -- e2e/smoke.spec.ts e2e/uc01-account.spec.ts`).
- [X] T002 [P] Chuẩn bị harness Playwright live tại `e2e/helpers/uc02-live-backend.cjs`, `e2e/helpers/uc02-live-db.ts` và `e2e/uc02-notifications-live.spec.ts` dùng schema MySQL riêng `uc02_fe_e2e_*`, tài khoản `e2e-`, tắt trace chứa token/credential và dọn schema sạch.

## Phase 2: Foundational

- [X] T003 Bổ sung [`NotificationItem.type`](data-model.md) và định nghĩa [`NotificationList.items`, `NotificationList.unreadCount`](data-model.md) trong `src/modules/user/type.ts`. [FR-001, FR-002]
- [X] T004 Chuẩn hóa query key theo `userId` (`notificationsQueryKeys.me(userId)`) trong `src/modules/user/hooks/useNotifications.ts`, không đưa `accessToken` vào query key. [FR-007]

## Phase 3: User Story 1 - Xem danh sách thông báo cá nhân (P1)

**Goal**: Hiển thị đúng danh sách và `unreadCount` cho phiên Portal hiện tại, có nhãn loại (`"Chung"` fallback), trạng thái tải/trống/lỗi + `"Thử lại"` và thao tác bàn phím.

### Tests for User Story 1

- [X] T005 [P] [US1] Viết unit test cho `userApi.listNotifications` (`includeUnreadCount=true`, `AbortSignal`) trong `src/modules/user/api/user.api.test.ts`. [FR-001, SC-001]
- [X] T006 [P] [US1] Viết unit test UI & a11y cho `NavNotifications` (loading, empty, error + retry, type labels + `"Chung"`, keyboard `<button>`, badge `unreadCount`, không có lối tắt CMS `/admin/owners`) trong `src/shared/components/NavBar/NavNotifications/NavNotifications.test.tsx`. [FR-001, FR-002, SC-001]
- [X] T007 [P] [US1] Viết Playwright mocked E2E cho lỗi tải + thử lại, danh sách có thứ tự, nhãn loại + `"Chung"`, trống, bàn phím và không có lối tắt CMS trong `e2e/uc02-notifications.spec.ts`. [FR-001, FR-002, SC-001]

### Implementation for User Story 1

- [X] T008 [US1] Cập nhật `userApi.listNotifications(signal?: AbortSignal)` gọi `GET /notifications/me?includeUnreadCount=true` trả về [`NotificationList.items`, `NotificationList.unreadCount`](data-model.md) trong `src/modules/user/api/user.api.ts` và `useNotifications(enabled, userId)` trong `src/modules/user/hooks/useNotifications.ts` (đảm bảo logout/đổi tài khoản xóa cache qua `queryClient.clear()` + key theo `userId`). [FR-001, FR-007]
- [X] T009 [US1] Cập nhật `src/shared/components/NavBar/NavNotifications/index.tsx` và `style.scss` (và truyền `userId` từ `NavBar/index.tsx` nếu cần) để hiển thị [`NotificationList.unreadCount`](data-model.md), nhãn loại + `"Chung"`, loading/empty/error + `"Thử lại"`, `<button>` bàn phím, `aria-description` và không hiển thị lối tắt CMS. [FR-001, FR-002]

## Phase 4: User Story 2 - Đánh dấu thông báo đã đọc (P2)

**Goal**: Đánh dấu đã đọc 1 lần, bỏ qua gọi lặp với mục đã đọc, báo lỗi và đồng bộ lại khi `403`/`404`, chặn cập nhật phiên cũ.

### Tests for User Story 2

- [X] T010 [P] [US2] Viết unit test cho `useMarkNotificationRead(userId)` (cập nhật cache 1 lần, lỗi `403`/`404` resync, lỗi mạng giữ trạng thái xác nhận, chặn phiên cũ `isCurrent()`) trong `src/modules/user/hooks/useNotifications.test.tsx`. [FR-003, FR-004, FR-007, SC-002]
- [X] T011 [P] [US2] Bổ sung test trong `e2e/uc02-notifications.spec.ts` cho lặp thao tác đọc, lỗi `403`/`404` hiển thị thông báo lỗi và đồng bộ lại danh sách. [FR-003, FR-004, SC-002]

### Implementation for User Story 2

- [X] T012 [US2] Cập nhật `useMarkNotificationRead(userId)` trong `src/modules/user/hooks/useNotifications.ts` (xác nhận [`NotificationItem.id`, `NotificationItem.userId`, `NotificationItem.isRead`](data-model.md), hủy query cũ, cập nhật [`NotificationList.items`, `NotificationList.unreadCount`](data-model.md), chặn phiên cũ `isCurrent()`, resync khi `403`/`404`). [FR-003, FR-004, FR-007]
- [X] T013 [US2] Cập nhật `NavNotifications/index.tsx` để bỏ qua `PATCH` lặp với mục đã đọc và hiển thị `message.error(...)` khi `markRead` thất bại. [FR-003, FR-004]

## Phase 5: User Story 3 - Nhận trực tiếp và đồng bộ lại (P3)

**Goal**: Nhận SSE tức thì với `audience=client`, khử trùng, tự đồng bộ lại khi `onopen`/terminal `onerror`, đóng/đổi nguồn khi xoay vòng token, đăng xuất hoặc đổi tài khoản.

### Tests for User Story 3

- [X] T014 [P] [US3] Viết unit test cho `useNotificationStream` (`audience=client`, `onopen` + terminal `CLOSED` resync, `AUTH_TOKEN_REFRESHED_EVENT` reconnect, khử trùng theo `id`, lọc `userId`/sai định dạng, hủy query đang chạy khi nhận SSE, cleanup) trong `src/modules/user/hooks/useNotificationStream.test.tsx`. [FR-005–FR-007, SC-003, SC-004]
- [X] T015 [P] [US3] Bổ sung test trong `e2e/uc02-notifications.spec.ts` cho SSE realtime, chống trùng lặp, phục hồi mục bị lỡ khi reconnect và dọn cache khi đăng xuất / đổi tài khoản. [FR-005–FR-007, SC-003, SC-004]
- [X] T016 [P] [US3] Hoàn thiện live full-stack E2E trong `e2e/uc02-notifications-live.spec.ts` kết nối `be-datn` UC-02 + MySQL local, xác minh `audience=client`, độ trễ `< 1000 ms`, `PATCH` bền vững sau reload, phục hồi sau ngắt kết nối, cách ly 2 tài khoản và dọn schema sạch. [FR-001–FR-007, SC-001–SC-004]

### Implementation for User Story 3

- [X] T017 [US3] Cập nhật `src/modules/user/hooks/useNotificationStream.ts` (và kiểm tra `src/app/providers/NotificationStream.tsx` giữ nguyên wiring) theo [`PortalNotificationSession.userId`, `PortalNotificationSession.audience`, `NotificationItem.id`, `NotificationItem.userId`, `NotificationItem.type`, `NotificationItem.createdAt`, `NotificationItem.isRead`, `NotificationList.unreadCount`](data-model.md): truyền `audience=client`, kiểm tra `item.userId === userId` và `typeof item.type === "string"` (chuỗi rỗng/lạ fallback `"Chung"`), gộp/khử trùng + sort mới nhất trước, `onopen` & terminal `onerror` `CLOSED` resync, cleanup `active = false` + `close()`. [FR-005–FR-007]

## Phase 6: Polish & Verification

- [X] T018 Chạy đầy đủ `specs/002-uc02-portal-notifications/quickstart.md` sau chỉnh sửa cuối (`npm run lint`, `npm run build`, `npm test`, `npm run test:e2e`, live full-stack `e2e/uc02-notifications-live.spec.ts`).
- [X] T019 Converge và chạy Independent Spec Reviewer (`0` blockers), rồi cập nhật `docs/usecase-audit.md` và `docs/task.md` (chuyển UC-02 sang `[PASS]`, cập nhật `NEXT -> UC-03`) và commit cục bộ.

## Dependencies & Execution Order

- Phase 1 & 2 (`T001`–`T004`) đi trước các User Story.
- US1 (`T005`–`T009`) hoàn tất trước khi tích hợp US2 & US3 trên `NavNotifications`.
- US2 (`T010`–`T013`) hoàn tất trước `T017` để kiểm chứng tương tác đọc/SSE đồng thời.
- Phase 6 (`T018`–`T019`) chạy sau cùng sau khi cả 3 User Story hoàn tất.
