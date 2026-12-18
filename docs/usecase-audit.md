# Use-Case-by-Use-Case Audit — Desktop Web Portal (`fe-datn`)

- **Repository**: `CODE/fe-datn`
- **Audit Date**: `2026-12-18`
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (§4, `UC-01.1`–`UC-10.4`)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (§2.1, §3.4, §5.2, §6.2)
- **Gap Index**: `CODE/fe-datn/docs/gap-analysis.md`

## Summary Counts

| Status | Count | Use Cases |
| :--- | :---: | :--- |
| **`PASS`** | **11** | `UC-01.1`–`UC-01.7`, `UC-02.1`, `UC-02.2`, `UC-02.3`, `UC-03.3` |
| **`PARTIAL`** | **9** | `UC-03.1`, `UC-03.2`, `UC-03.4`, `UC-03.5`, `UC-04.1`, `UC-04.3`, `UC-04.5`, `UC-06.1`, `UC-06.2` |
| **`MISMATCH`** | **2** | `UC-04.2`, `UC-04.4` |
| **`MISSING`** | **2** | `UC-05.1`, `UC-06.3` |
| **`N/A`** | **22** | `UC-02.4`, `UC-05.2`, `UC-05.3`, `UC-06.4`, `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.4`, `UC-10.1`–`UC-10.4` |
| **Total** | **46** | `UC-01.1` – `UC-10.4` (24 Portal-applicable) |

---

## UC-01: Quản lý tài khoản cá nhân

### `UC-01.1`: Đăng nhập
- **Status**: `[PASS]`
- **Main Flow**: `SignIn` + `AuthProvider.signIn` (`POST /auth/sign-in` với `audience: "client"`), từ chối `ADMIN` (`userRole === 0`) ở cả đăng nhập và khôi phục phiên (`GET /users/me`), `axiosClient` single-flight 401 refresh + đồng bộ SSE (`AUTH_TOKEN_REFRESHED_EVENT`).
- **Alt/Exception Flows**: Hiển thị đúng thông báo lỗi backend (sai thông tin, chưa xác thực email, tài khoản khóa, Admin bị chặn) và cảnh báo hết hạn phiên (`SessionExpiredModal`). Verified by Vitest (`signIn/index.test.tsx`, `axiosClient.test.ts`) + Playwright (`e2e/uc01-account.spec.ts`).
- **Gap Ref**: `RESOLVED` (`FE-02`)

### `UC-01.2`: Đăng xuất
- **Status**: `[PASS]`
- **Main Flow**: `NavAccountMenu` (`await signOut()`) + `AuthProvider` gửi kèm `{ refreshToken }` tới `POST /auth/logout`, dọn sạch `localStorage`, `queryClient.clear()`, user state và đóng SSE trong `onSettled`/`finally`.
- **Alt/Exception Flows**: Dọn sạch phiên cục bộ ngay cả khi `POST /auth/logout` trả `401`/lỗi mạng. Verified by Vitest (`AuthProvider.logout.test.tsx`) + Playwright (`e2e/uc01-account.spec.ts`).
- **Gap Ref**: `RESOLVED` (`FE-06`)

### `UC-01.3`: Đổi mật khẩu
- **Status**: `[PASS]`
- **Main Flow**: `ChangePasswordForm` kiểm tra `PASSWORD_REGEX` (6–255 ký tự, >= 1 chữ cái + >= 1 chữ số) & xác nhận khớp, gửi `{ currentPassword, newPassword, confirmPassword }` tới `POST /users/me/change-password`, reset biểu mẫu khi thành công.
- **Alt/Exception Flows**: Trích xuất thông báo lỗi backend qua `extractApiErrorMessage` (không rò lỗi Axios thô). Verified by Vitest (`ChangePasswordForm/index.test.tsx`) + Playwright (`e2e/uc01-account.spec.ts`).
- **Gap Ref**: `RESOLVED` (`NEW`)

### `UC-01.4`: Cập nhật hồ sơ cá nhân
- **Status**: `[PASS]`
- **Main Flow**: `ProfilePage` + `PersonalInfoForm` giữ `email` chỉ đọc (`disabled readOnly`), loại bỏ `bio` (`Q-03`) và số liệu giả lập, kiểm tra `PHONE_REGEX` & chống submit thừa khi không thay đổi, hỗ trợ tải ảnh đại diện qua `/upload/signature` -> `PATCH /users/me` và đồng bộ `UserAvatar` trên `ProfilePage` + `NavAccountMenu`.
- **Alt/Exception Flows**: Chặn tệp sai định dạng/quá 5 MB trước khi xin chữ ký tải ảnh; xử lý lỗi backend sạch. Verified by Vitest (`ProfilePage/index.test.tsx`) + Playwright (`e2e/uc01-account.spec.ts`).
- **Gap Ref**: `RESOLVED` (`FE-14`, `NEW`)

### `UC-01.5`: Quên mật khẩu
- **Status**: `[PASS]`
- **Main Flow**: `ForgotPassword` + `useForgotPasswordFlow` (`POST /otp/send { purpose: "RESET" }` -> 6-digit OTP `POST /otp/verify { purpose: "RESET" }` -> `POST /auth/reset-password` kèm `PASSWORD_REGEX`).
- **Alt/Exception Flows**: Reset token khi đổi email, đếm ngược gửi lại 60s, lỗi backend rõ ràng. Verified by Vitest (`forgotPassword/index.test.tsx`) + Playwright (`e2e/uc01-account.spec.ts`).
- **Gap Ref**: `NONE`

### `UC-01.6`: Đăng ký tài khoản
- **Status**: `[PASS]`
- **Main Flow**: `SignUp` quy trình 2 bước liên tục: `POST /auth/sign-up` (không lưu token sớm) -> màn xác thực Email OTP 6 chữ số (`POST /auth/verify-email`), đếm ngược gửi lại 60s (`POST /otp/send { purpose: "REG" }`), hỗ trợ quay lại sửa email và điều hướng về `/signin`.
- **Alt/Exception Flows**: Kiểm tra `PHONE_REGEX`/`PASSWORD_REGEX` trước khi gọi API; hiển thị lỗi trùng email `409` / OTP từ backend. Verified by Vitest (`signUp/index.test.tsx`) + Playwright (`e2e/uc01-account.spec.ts`).
- **Gap Ref**: `RESOLVED` (`FE-01`, `FE-02`)

### `UC-01.7`: Đăng ký làm Chủ cơ sở (Gửi hồ sơ chờ duyệt)
- **Status**: `[PASS]`
- **Main Flow**: Hỗ trợ cả 2 luồng (`Q-02`): (a) Khách hàng đăng nhập nâng cấp qua `OwnerUpgradeSection` trong `ProfilePage` / `NavAccountMenu` (`POST /users/me/owner-request`, hỗ trợ tải ảnh hoặc URL `identityDocUrl` + `OWN` OTP); (b) Khách vãng lai đăng ký qua `/register-owner` (`OwnerRegister`, `POST /auth/owner-register`, URL-only `identityDocUrl` + `OWN` OTP, tự điều hướng nếu đã đăng nhập).
- **Alt/Exception Flows**: Hiển thị trạng thái `OWNER`/`PENDING`/`REJECTED`, chặn nộp trùng, vô hiệu hóa `verificationToken` khi đổi email; tự chuyển tab `"info"` khi vào `#owner-upgrade`. Verified by Vitest (`OwnerUpgradeSection/index.test.tsx`, `ownerRegister/index.test.tsx`), Playwright mocked (`e2e/uc01-account.spec.ts`), and **Live Full-Stack E2E** (`e2e/uc01-live-fullstack.spec.ts` `LIVE_E2E=1` hitting live `be-datn:8089` + MySQL `datn:3306`).
- **Gap Ref**: `RESOLVED` (`FE-05`)

---

## UC-02: Quản lý thông báo

- **Branch Verified**: `002-uc02-portal-notifications`
- **Verification Evidence**: `npm run lint` (`0` errors), `npm run build` (`tsc -b && vite build`, `0` errors), `npm test` (`13/13` Vitest suites, `33/33` tests passed), `npm run test:e2e` (`11/11` Playwright mocked tests passed, `1` live UC-01 skipped), **Live Full-Stack E2E** (`LIVE_E2E=1` `e2e/uc02-notifications-live.spec.ts`: `1/1` Playwright suite passed hitting live `be-datn` UC-02 + MySQL `127.0.0.1:3306`, request-to-visible `63 ms` `< 1000 ms`, disposable schema cleaned), Independent Spec Reviewer (`0` blockers, `1` suggestion).

### `UC-02.1`: Xem danh sách thông báo cá nhân
- **Status**: `[PASS]`
- **Main Flow**: `NavNotifications` (reused in `NavBar` and `TopBar`) + `useNotifications(enabled, userId)` (`GET /notifications/me?includeUnreadCount=true`) renders newest-first list, Vietnamese `typeLabels` (`"Chung"` fallback), localized timestamps, unread styling + sr-only label, and `unreadCount` badge scoped by `notificationsQueryKeys.me(userId)`.
- **Alt/Exception Flows**: `2a` (empty): **PASS** (`<Empty description="Chưa có thông báo." />`); load error + `"Thử lại"` button; keyboard `<button>` access; zero CMS `/admin/owners` shortcuts; cache cleared on logout/account switch — **PASS**.
- **Test Evidence**: `src/modules/user/api/user.api.test.ts`, `src/modules/user/hooks/useNotifications.test.tsx`, `src/shared/components/NavBar/NavNotifications/NavNotifications.test.tsx`, `e2e/uc02-notifications.spec.ts`, `e2e/uc02-notifications-live.spec.ts`.
- **Gap Ref**: `RESOLVED` (`NONE`)

### `UC-02.2`: Đánh dấu thông báo đã đọc
- **Status**: `[PASS]`
- **Main Flow**: `NavNotifications` + `useMarkNotificationRead(userId)` (`PATCH /notifications/:id/read`) skips repeat `PATCH` on already-read items, updates `isRead` and decrements `unreadCount` once, guards stale-session mutations (`isCurrent()`), and resyncs cache.
- **Alt/Exception Flows**: `2a` (`403`/`404`/network error): **PASS** — displays Vietnamese `message.error(...)` toast, preserves confirmed state on network error, and cancels + invalidates cache on `403`/`404`.
- **Test Evidence**: `src/modules/user/hooks/useNotifications.test.tsx`, `src/shared/components/NavBar/NavNotifications/NavNotifications.test.tsx`, `e2e/uc02-notifications.spec.ts`, `e2e/uc02-notifications-live.spec.ts`.
- **Gap Ref**: `RESOLVED` (`NEW`)

### `UC-02.3`: Nhận thông báo thời gian thực (SSE Web Stream)
- **Status**: `[PASS]`
- **Main Flow**: `NotificationStream` + `useNotificationStream` connects `EventSource` to `/notifications/stream/:userId?token=...&audience=client`, validates `NotificationItem` payload + `userId`, deduplicates by `id`, sorts newest-first, updates `unreadCount`, and reconnects on `AUTH_TOKEN_REFRESHED_EVENT` while closing stale streams on logout/account switch.
- **Alt/Exception Flows**: `2a`/`3a` (reconnect/terminal `CLOSED` resync): **PASS** (`onopen` and terminal `onerror` reconcile via `cancelQueries` + `invalidateQueries`).
- **Test Evidence**: `src/modules/user/hooks/useNotificationStream.test.tsx`, `e2e/uc02-notifications.spec.ts`, `e2e/uc02-notifications-live.spec.ts`.
- **Gap Ref**: `RESOLVED` (`FE-18`)

### `UC-02.4`: Đăng ký thiết bị nhận thông báo (FCM Device Token)
- **Status**: `[N/A]` (Mobile App only)

---

## UC-03: Tìm kiếm và lưu địa điểm yêu thích

### `UC-03.1`: Tìm kiếm và lọc địa điểm (Từ khóa, bản đồ, giá, loại hình)
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `HomePage`, `LocationList`, `LocationMap` (`/map`) support keyword, type, guests, price/area, sort, radius slider.
  - **Fails**: Missing amenities filter (`GET /services`), disconnected list vs map split-view, `< lg` `LocationFilterDrawer` stuck `open={false}`, `region` param ignored, `SearchBar` state not synced to URL changes.
- **Alt/Exception Flows**: `2a` (empty results): **PASS**.
- **Gap Ref**: `FE-07`, `NEW`

### `UC-03.2`: Xem chi tiết địa điểm
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `LocationDetail` renders gallery, tags, header, map, amenities, availability calendar, reviews, booking summary, related locations.
  - **Fails**: `LocationDetailGallery` checks lowercase `"video"` against `"VIDEO"` and skips `resolveMediaUrl` (also skipped in `BookingSummary`/`LocationResultPanel`); `LocationOwnerCard` unused; `quantity` omitted; Share button has no handler.
- **Alt/Exception Flows**: `2a` (missing/inactive/locked): **PASS** (shows `<Result>` error view).
- **Gap Ref**: `FE-16`, `NEW`

### `UC-03.3`: Kiểm tra lịch phòng trống (Theo giờ / Theo đêm)
- **Status**: `[PASS]`
- **Main Flow**: `LocationAvailabilityCalendar` & `LocationBookingSummary` check `HOURLY`/`NIGHTLY` via `GET /booking/available-rooms` with live cost estimation.
- **Alt/Exception Flows**: `2a` (invalid/past range), `3a` (0 available): **PASS**.
- **Gap Ref**: `NONE`

### `UC-03.4`: Lưu / bỏ lưu địa điểm yêu thích
- **Status**: `[PARTIAL]`
- **Main Flow**: `useToggleLocationFavourite` (`POST /locations/:id/toggle-favourite`) updates list/detail/map caches optimistically.
- **Alt/Exception Flows**: `1a` (guest -> redirect to login): **FAIL** (only shows `message.info`); `2a` (404): **PARTIAL** (generic error toast).
- **Gap Ref**: `FE-15`, `NEW`

### `UC-03.5`: Xem danh sách địa điểm yêu thích
- **Status**: `[PARTIAL]`
- **Main Flow**: `UserFavoritesPage` (`GET /locations?isFavourite=true`) supports infinite scroll and unfavourite.
- **Alt/Exception Flows**: `2a` (empty -> CTA to search): **FAIL** (no CTA to `/locations`; English `"Try again"` text on error).
- **Gap Ref**: `FE-15`

---

## UC-04: Đặt phòng

### `UC-04.1`: Tạo đơn đặt phòng
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `LocationBookingSummary` (`POST /booking`) + `isOwner` anti-self-booking guard + `LocationBooking` summary.
  - **Fails**: Missing `"PKG"` (`pricingId`) package mode; `CreateBookingResponse` & `useBookingStore` omit `holdExpiresAt`.
- **Alt/Exception Flows**: `2a`, `3a`: **PASS**; `4a` (hold expiry countdown): **PARTIAL** (not displayed before checkout).
- **Gap Ref**: `FE-08`, `FE-03`

### `UC-04.2`: Thanh toán cọc trực tuyến (Quét VietQR PayOS)
- **Status**: `[MISMATCH]`
- **Main Flow**: `PaymentQRCode` renders `QRCodeSVG` + SSE stream, **but** hardcodes 15m countdown (`15 * 60 * 1000`) instead of 10m `holdExpiresAt`, breaks on browser refresh (`navigate("/")` in render), passes `orderCode` as `paymentId` to `SSE /transactions/stream`, and doesn't disable QR / navigate on `FAILED`/`CANCELLED`.
- **Alt/Exception Flows**: `1a`: **PASS**.
- **Gap Ref**: `FE-03`, `FE-10`

### `UC-04.3`: Hủy đặt phòng
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `BookingCancelModal` (`POST /transactions/cancel-booking`) for `CONFIRMED` bookings and `usePaymentLeaveGuard` for unpaid checkout.
  - **Fails**: `BookingCard` & `BookingDetailModal` hide cancel button for `CREATED`/`PENDING_PAYMENT`; bank inputs forced even when unpaid/0% refund.
- **Alt/Exception Flows**: `3a`: **FAIL** (`useUserBookings.ts:117` shows raw `err.message` `"Request failed with status code 400"`).
- **Gap Ref**: `FE-09`, `FE-11`, `NEW`

### `UC-04.4`: Tạo yêu cầu hoàn tiền (Theo chính sách hủy)
- **Status**: `[MISMATCH]`
- **Main Flow**: `BookingCancelModal` always previews 100% of deposit (ignores `100%`/`50%`/`0%` time tiers) and `userApi.cancelBooking` discards `CancelBookingResponse` (`refundAmount`, `cancellationFee`, `refundPercentage`).
- **Alt/Exception Flows**: `2a`: **PASS**; `3a` (`< 24h` `0%` refund): **FAIL** (requires bank fields and doesn't show `0%`).
- **Gap Ref**: `FE-09`

### `UC-04.5`: Xem lịch sử đặt phòng
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `UserBookingsPage` (`GET /booking/me`) with search, filter, pagination, detail modal.
  - **Fails**: Omits `CHECKED_IN` status, `CREATED`/`PENDING_PAYMENT` filters & `"Thanh toán tiếp"` / unpaid cancel / `"Xem vé QR"` actions, hardcodes `"Đã cọc (15%)"`, omits refund status, `BookingsHeader` ignores props.
- **Alt/Exception Flows**: `3a` (empty + CTA): **PASS**.
- **Gap Ref**: `FE-11`, `FE-04`, `NEW`

---

## UC-05: Xác thực nhận và trả phòng (Check-in / Check-out)

### `UC-05.1`: Xem / xuất trình vé điện tử QR
- **Status**: `[MISSING]`
- **Main Flow**: No `GET /booking/:bookingCode/ticket` call or QR ticket view/modal for `CONFIRMED` bookings.
- **Alt/Exception Flows**: `1a` — **MISSING**.
- **Gap Ref**: `FE-04`

### `UC-05.2` & `UC-05.3`: Quét QR Check-in / Xác nhận Check-out
- **Status**: `[N/A]` (Web CMS Owner only per Tuần 5 §3.3, §5.2)

---

## UC-06: Đánh giá và phản hồi

### `UC-06.1`: Viết đánh giá & chấm điểm sao
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `ReviewModal` (`POST /location-reviews`) from both `UserBookingsPage` and `LocationReviewsSection`.
  - **Fails**: Deduplicates `eligibleBookings` only against current 5-item page; `reviewedBookingIds` state lost on reload.
- **Alt/Exception Flows**: `2a`: **PARTIAL** (`comment` optional); `3a`: **PASS**.
- **Gap Ref**: `FE-17`, `NEW`

### `UC-06.2`: Xem danh sách đánh giá
- **Status**: `[PARTIAL]`
- **Main Flow**: `LocationReviewsSection` (`GET /location-reviews/location/:locationId`) renders paginated reviews + `ownerReply`, but lacks star filter & star distribution bars.
- **Alt/Exception Flows**: `3a` (empty): **PASS**.
- **Gap Ref**: `FE-17`

### `UC-06.3`: Báo cáo đánh giá vi phạm
- **Status**: `[MISSING]`
- **Main Flow**: No report button, reason modal, or `POST /location-reviews/:id/report` integration.
- **Alt/Exception Flows**: `1a`, `3a` — **MISSING**.
- **Gap Ref**: `FE-12`

### `UC-06.4`: Phản hồi đánh giá
- **Status**: `[N/A]` (Web CMS Owner only)

---

## UC-07 .. UC-10 (Web CMS Only)

- `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.4`, `UC-10.1`–`UC-10.4`: `[N/A]`
