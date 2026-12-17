# Use-Case-by-Use-Case Audit — Desktop Web Portal (`fe-datn`)

- **Repository**: `CODE/fe-datn`
- **Audit Date**: `2026-12-16`
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (§4, `UC-01.1`–`UC-10.4`)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (§2.1, §3.4, §5.2, §6.2)
- **Gap Index**: `CODE/fe-datn/docs/gap-analysis.md`

## Summary Counts

| Status | Count | Use Cases |
| :--- | :---: | :--- |
| **`PASS`** | **3** | `UC-01.5`, `UC-02.1`, `UC-03.3` |
| **`PARTIAL`** | **16** | `UC-01.1`, `UC-01.2`, `UC-01.3`, `UC-01.4`, `UC-01.6`, `UC-02.2`, `UC-02.3`, `UC-03.1`, `UC-03.2`, `UC-03.4`, `UC-03.5`, `UC-04.1`, `UC-04.3`, `UC-04.5`, `UC-06.1`, `UC-06.2` |
| **`MISMATCH`** | **2** | `UC-04.2`, `UC-04.4` |
| **`MISSING`** | **3** | `UC-01.7`, `UC-05.1`, `UC-06.3` |
| **`N/A`** | **22** | `UC-02.4`, `UC-05.2`, `UC-05.3`, `UC-06.4`, `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.4`, `UC-10.1`–`UC-10.4` |
| **Total** | **46** | `UC-01.1` – `UC-10.4` (24 Portal-applicable) |

---

## UC-01: Quản lý tài khoản cá nhân

### `UC-01.1`: Đăng nhập
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `SignIn` + `AuthProvider.signIn` (`POST /auth/sign-in`), token persistence, `axiosClient` single-flight 401 refresh (`POST /auth/refresh-token`).
  - **Fails**: Missing `aud: "client"`; `AuthProvider` and `ProtectedRoute` do not reject `Admin` (`userRole === 0`, and `ProfilePage` maps index `0` to `"Quản trị viên"`).
- **Alt/Exception Flows**:
  - `2a`, `3a`: **FAIL** — `SignIn.handleSubmit` ignores `authError` and shows generic login failed toast instead of backend reason.
  - `5a`: **PASS** (`SessionExpiredModal` triggered on refresh expiration).
- **Gap Ref**: `FE-02`

### `UC-01.2`: Đăng xuất
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `NavAccountMenu` triggers `signOut()` -> `POST /auth/logout` and navigates home.
  - **Fails**: Calls `authApi.logout({})` without `getRefreshToken()` and does not `await signOut()`.
- **Alt/Exception Flows**: `3a`: **FAIL** (`clearSessionState` runs only in `onSuccess`, not `onSettled`/`onError`); `4a`: **PASS**.
- **Gap Ref**: `FE-06`

### `UC-01.3`: Đổi mật khẩu
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `ChangePasswordForm` validates `min: 6` + confirm match and calls `POST /users/me/change-password`.
  - **Fails**: Only checks minimum length 6.
- **Alt/Exception Flows**: `3a`: **PASS** (mismatch / `< 6`); `4a` (wrong current password): **FAIL** — `useUpdateCurrentUser.ts:33-39` displays raw `AxiosError.message` (`"Request failed with status code 400"`) instead of `error.response?.data?.message`.
- **Gap Ref**: `NEW`

### `UC-01.4`: Cập nhật hồ sơ cá nhân
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `PersonalInfoForm` updates `fullName` & `phoneNumber` (`PATCH /users/me`).
  - **Fails**: `ProfilePage` hardcodes stats `"5"`/`"3"` and omits `avatarUrl` on `UserAvatar`; `PersonalInfoForm` lacks avatar upload & bio, and keeps `email` editable without submitting it.
- **Alt/Exception Flows**: `3a`: **PARTIAL** (missing phone format regex; `useUpdateCurrentUser` shows raw `AxiosError.message`; `PersonalInfoForm:29` lacks `.catch()`); `3b`: **PASS**.
- **Gap Ref**: `FE-14`, `NEW`

### `UC-01.5`: Quên mật khẩu
- **Status**: `[PASS]`
- **Main Flow**: `ForgotPassword` + `useForgotPasswordFlow` (`POST /otp/send` -> 6-digit `Input.OTP` `POST /otp/verify` -> `POST /auth/reset-password`).
- **Alt/Exception Flows**: `2a` (unregistered email), `3a` (wrong/expired OTP + 60s resend): **PASS**.
- **Gap Ref**: `NONE`

### `UC-01.6`: Đăng ký tài khoản
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `SignUp` validates form and calls `POST /auth/sign-up`.
  - **Fails**: Skips Email OTP verification (`POST /otp/send`, `POST /otp/verify`), signing user in directly (`AuthProvider.signUpMutation`).
- **Alt/Exception Flows**: `2a` (duplicate email): **FAIL** (ignores `authError`); `4a` (OTP error): **MISSING**.
- **Gap Ref**: `FE-01`, `FE-02`

### `UC-01.7`: Đăng ký làm Chủ cơ sở (Gửi hồ sơ chờ duyệt)
- **Status**: `[MISSING]`
- **Main Flow**: Unreachable in active `NavBar`/`WebRouter` (`TopBar.tsx` is dead code); `submitOwnerRequest` sends empty body without business info, document upload, or OTP.
- **Alt/Exception Flows**: `1a`, `3a` — **MISSING**.
- **Gap Ref**: `FE-05`

---

## UC-02: Quản lý thông báo

### `UC-02.1`: Xem danh sách thông báo cá nhân
- **Status**: `[PASS]`
- **Main Flow**: `NavNotifications` + `useNotifications` (`GET /notifications/me`) renders unread badge, list, and unread highlight.
- **Alt/Exception Flows**: `2a` (empty): **PASS**.
- **Gap Ref**: `NONE`

### `UC-02.2`: Đánh dấu thông báo đã đọc
- **Status**: `[PARTIAL]`
- **Main Flow**: `NavNotifications` marks read (`PATCH /notifications/:id/read`) and updates unread count.
- **Alt/Exception Flows**: `2a` (missing/not owned): **FAIL** (`useMarkNotificationRead` lacks `onError` feedback).
- **Gap Ref**: `NEW`

### `UC-02.3`: Nhận thông báo thời gian thực (SSE Web Stream)
- **Status**: `[PARTIAL]`
- **Main Flow**: `NotificationStream` (`EventSource` `/notifications/stream/:userId`) prepends incoming items.
- **Alt/Exception Flows**: `2a`: **PASS**; `3a` (reconnect resync): **FAIL** (no `onopen`/`onerror` query invalidation).
- **Gap Ref**: `FE-18`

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
