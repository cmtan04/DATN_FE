# Use-Case-by-Use-Case Audit — Desktop Web Portal (`fe-datn`)

- **Repository**: `CODE/fe-datn`
- **Audit Date**: `2026-12-21` (Post-UI Freeze Review; branch `feat/ui-design-system-mock-mode` @ `5c02d65` + uncommitted `Hostings -> StayHub` copy edits)
- **Mock Mode**: `VITE_USE_MOCK=false` (verified `npm run lint` `0`, `npm run build` `0`, `npm test` `22/22` files / `56/56` tests)
- **Branch / Spec Note**: Branch `004-uc04-portal-booking-payment` has zero UC-04 code yet; untracked `specs/004-uc04-portal-booking-payment/tasks.md` lists `T001`–`T022` all pending.
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (§4, `UC-01.1`–`UC-10.4`)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (§2.1, §3.4, §5.2, §6.2)
- **Gap Index**: [gap-analysis.md](gap-analysis.md)

## Summary Counts

| Status | Count | Use Cases |
| :--- | :---: | :--- |
| **`PASS`** | **10** | `UC-01.2`, `UC-01.3`, `UC-01.4`, `UC-02.1`–`UC-02.3`, `UC-03.1`, `UC-03.2`, `UC-03.4`, `UC-03.5` |
| **`PARTIAL`** | **11** | **5 regressed from prior `[PASS]`**: `UC-01.1`, `UC-01.5`, `UC-01.6`, `UC-01.7`, `UC-03.3` + **6 incomplete**: `UC-04.1`, `UC-04.3`, `UC-04.5`, `UC-06.1`, `UC-06.2`, `UC-06.3` |
| **`MISMATCH`** | **3** | `UC-04.2`, `UC-04.4`, `UC-05.1` |
| **`MISSING`** | **0** | — |
| **`N/A`** | **22** | `UC-02.4`, `UC-05.2`, `UC-05.3`, `UC-06.4`, `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.4`, `UC-10.1`–`UC-10.4` |
| **Total** | **46** | `UC-01.1` – `UC-10.4` (24 Portal-applicable) |

---

## Mock Data & Hardcoded Leaks Audit (`VITE_USE_MOCK=false`)

Disabling `VITE_USE_MOCK` turns off `portalMockAdapter`, `MockModeBanner`, demo payment/OTP UI hints, and mock SSE listeners. However, **3 hardcoded/fabricated leaks remain active even when `VITE_USE_MOCK=false`**:

1. **`src/modules/user/components/BookingCard/index.tsx:237-254` (P0)**: `"Xem vé QR"` opens `DigitalQrTicketModal` with fabricated unsigned token `STH-QR.${booking.bookingCode || booking.id}` (fallback `SHB-${booking.id}`, wrong `guestCount: booking.roomNumber || 1`). Never calls `GET /booking/:bookingCode/ticket`.
2. **`src/modules/auth/components/AuthModal/index.tsx:206-208` (P1)**: `handleForgotOtp` falls back to literal `"mock-reset-token"` if `verifyOtp` omits `resetToken`, regardless of `VITE_USE_MOCK`.
3. **`src/modules/auth/components/AuthModal/index.tsx:166-170` (P1)**: `handleOwnerRegister` falls back to literal `"verified"` if `verifyOtp` omits `verificationToken`/`resetToken`, regardless of `VITE_USE_MOCK`.

---

## UC-01: Quản lý tài khoản cá nhân

Standalone routes (`/signin`, `/signup`, `/forgot-password`, `/register-owner`, `/user/profile`) remain mounted, **but** primary entry points (`NavBar`, `NavAccountMenu`, `LoginRequiredModal`, `ProfilePage`) now open `AuthModal`.

### `UC-01.1`: Đăng nhập
- **Status**: `[PARTIAL]` **(REGRESSED from `[PASS]`)**
- **Remaining Work**: Fix [uc01-ui-review.md](uc01-ui-review.md) issue #2 — `SignIn` button retains loading icon/accessible name after Admin rejection (`src/modules/auth/pages/signIn/index.tsx:145-155`). Re-verify E2E on `HEAD`.
- **Gap Ref**: `FE-02`.

### `UC-01.2`: Đăng xuất
- **Status**: `[PASS]`
- **Main Flow**: `NavAccountMenu` + `AuthProvider` sends `{ refreshToken }` to `POST /auth/logout` and clears local storage, `queryClient`, user state, and SSE in `onSettled`/`finally`.
- **Gap Ref**: Resolved (`FE-06`).

### `UC-01.3`: Đổi mật khẩu
- **Status**: `[PASS]`
- **Main Flow**: `ChangePasswordForm` validates `PASSWORD_REGEX` & confirmation match, calls `POST /users/me/change-password`, resets form on success.

### `UC-01.4`: Cập nhật hồ sơ cá nhân
- **Status**: `[PASS]`
- **Main Flow**: Redesigned `ProfilePage` + `PersonalInfoForm` keep `email` read-only, omit `bio`, upload avatar via `/upload/signature` -> `PATCH /users/me`, and pass `ProfilePage/index.test.tsx`.
- **Gap Ref**: Resolved (`FE-14`).

### `UC-01.5`: Quên mật khẩu
- **Status**: `[PARTIAL]` **(REGRESSED from `[PASS]`)**
- **Main Flow**: Standalone `/forgot-password` passes.
- **Regression**: `AuthModal` (`src/modules/auth/components/AuthModal/index.tsx:433-464`) lacks `PASSWORD_REGEX`, confirm password, and 60s resend cooldown, and has hardcoded `"mock-reset-token"` fallback (`line 207`).
- **Gap Ref**: `FE-01` / `AuthModal` parity.

### `UC-01.6`: Đăng ký tài khoản
- **Status**: `[PARTIAL]` **(REGRESSED from `[PASS]`)**
- **Main Flow**: Standalone `/signup` passes.
- **Regression**: `AuthModal` (`src/modules/auth/components/AuthModal/index.tsx:347-379`) lacks `PHONE_REGEX`, `PASSWORD_REGEX`, confirm password, 60s resend OTP, back-to-edit-email, and `Input.OTP`.
- **Gap Ref**: `FE-01`.

### `UC-01.7`: Đăng ký làm Chủ cơ sở (Gửi hồ sơ chờ duyệt)
- **Status**: `[PARTIAL]` **(REGRESSED from `[PASS]`)**
- **BE Alignment (`2026-12-21`)**: `be-datn` dropped mandatory `otp`/`verificationToken` from logged-in `POST /users/me/owner-request`, matching `OwnerUpgradeSection` (`5c02d65`: `{ businessName, businessAddress, identityDocUrl?, description? }`). `POST /auth/owner-register` keeps mandatory `OWN` OTP.
- **Remaining Regressions**:
  - `e2e/uc01-account.spec.ts:536-579` and `e2e/uc01-live-fullstack.spec.ts:125-161` still assert OTP steps on Path A (`POST /users/me/owner-request`).
  - Guest `OwnerRegister` (`src/modules/auth/pages/ownerRegister/index.tsx:160-194`) still gets stuck on expired OTP (`uc01-ui-review.md` issue #1).
  - `AuthModal` guest owner form (`lines 381-431`) lacks `PHONE_REGEX`, `PASSWORD_REGEX`, confirm password, `identityDocUrl`, `description`, 60s resend cooldown, and has hardcoded `"verified"` fallback (`line 170`).
- **Remaining Work**: Update Path A E2E specs (remove OTP steps), fix guest `OwnerRegister` expired-OTP recovery and `AuthModal` parity, remove `"verified"` fallback, and re-run UC-01 mocked + live E2E.
- **Gap Ref**: `FE-05`.

---

## UC-02: Quản lý thông báo

### `UC-02.1`–`UC-02.3`: Danh sách, Đánh dấu đọc, SSE Web Stream
- **Status**: `[PASS]` *(no regression from UI redesign; `mock` branch cleanly gated by `isMockModeEnabled()`)*
- **Note**: Uncommitted edits on `NavBar` and `TopBar` only change `"Hostings"` -> `"StayHub"`. `TopBar.tsx` remains unused dead code.
- **Gap Ref**: Resolved (`FE-18` SSE resync).

### `UC-02.4`: Đăng ký thiết bị nhận thông báo (FCM Device Token)
- **Status**: `[N/A]` (Mobile App only)

---

## UC-03: Tìm kiếm và lưu địa điểm yêu thích

### `UC-03.1`, `UC-03.2`, `UC-03.4`, `UC-03.5`
- **Status**: `[PASS]` *(no regression; redesigned `LocationDetail` header/gallery/anchor bar/owner strip preserve 404, uppercase `VIDEO`/`resolveMediaUrl`, `quantity`, share button, and pass unit tests)*
- **Gap Ref**: Resolved (`FE-07`, `FE-15`, `FE-16`).

### `UC-03.3`: Kiểm tra lịch phòng trống (Theo giờ / Theo đêm)
- **Status**: `[PARTIAL]` **(REGRESSED E2E from `[PASS]`)**
- **UI Finalized**: Redesigned 2-column scrollable `LocationAvailabilityCalendar` (16 x 1-hour slots, multi-day/multi-hour selection) + auto-check `LocationBookingSummary` pass unit tests.
- **Regression**: Both `e2e/uc03-location-discovery.spec.ts:360-374` and `e2e/uc03-location-discovery-live.spec.ts:43-56` still query removed `#location-booking-rooms` and button `"Kiểm tra số lượng trống"`.
- **Remaining Work**: Update E2E selectors and re-run mocked + live UC-03 E2E with `VITE_USE_MOCK=false`.

---

## UC-04: Đặt phòng

*(Execution checklist ready in untracked `specs/004-uc04-portal-booking-payment/tasks.md`: `T001`–`T022` all pending.)*

### `UC-04.1`: Tạo đơn đặt phòng
- **Status**: `[PARTIAL]`
- **Remaining Work**: Add `holdExpiresAt` & `depositAmount` to `CreateBookingResponse` (`shared/types/location.ts:174-186`) & `useBookingStore.ts`; forward `note`; show confirmed hold deadline before checkout; fix `LocationBooking` reload handling; add unit + mocked/live E2E. *(`PKG`/`pricingId` deferred to UC-07 per `specs/004` C-03.)*
- **Gap Ref**: `FE-08`, `FE-03`.

### `UC-04.2`: Thanh toán cọc trực tuyến (Quét VietQR PayOS)
- **Status**: `[MISMATCH]`
- **Remaining Work**: Replace hardcoded `15 * 60 * 1000` (`PaymentQRCode/index.tsx:31`) with backend `holdExpiresAt`/`expiredAt` (10m); pass `paymentId` (not `orderCode`, `line 93`) to `SSE /transactions/stream`; remove render-time `navigate("/")` (`line 147`) and add reload recovery; hide QR & transition on `FAILED`/`CANCELLED`/`EXPIRED`; add fallback polling & server verification on `PaymentCheckoutResult`; update `usePaymentLeaveGuard` so leaving preserves hold; unit + E2E.
- **Gap Ref**: `FE-03`, `FE-10`.

### `UC-04.3`: Hủy đặt phòng
- **Status**: `[PARTIAL]`
- **Remaining Work**: Enable cancel for `CREATED` (`0`) & `PENDING_PAYMENT` (`1`) without bank fields; replace raw `err.message` (`useUserBookings.ts:119`) with `extractApiErrorMessage`; handle `502` PayOS close retry state; unit + E2E.
- **Gap Ref**: `FE-09`, `FE-11`.

### `UC-04.4`: Tạo yêu cầu hoàn tiền (Theo chính sách hủy)
- **Status**: `[MISMATCH]`
- **Remaining Work**: Compute preview using `be-datn` verified tiers (`be-datn/src/utils/refund.util.ts:11-13`: `>= 72h` = `100%`, `24h–72h` = `50%`, `< 24h` = `0%`); hide/clear bank fields when `0%` or unpaid; return & display `CancelBookingResponse` (`refundAmount`, `cancellationFee`, `refundPercentage`, `refundRequestId`) instead of `Promise<void>` (`user.api.ts:79`); unit + E2E.
- **Gap Ref**: `FE-09`.

### `UC-04.5`: Xem lịch sử đặt phòng
- **Status**: `[PARTIAL]`
- **Remaining Work**: Add `CREATED`/`PENDING_PAYMENT` (and `CHECKED_IN` for UC-05) statuses & filter tabs; add `"Thanh toán tiếp"` CTA for unexpired unpaid bookings; replace hardcoded `"Đã cọc (15%)"` (`BookingDetailModal:268`) with real `depositAmount`/`paymentStatus`/`refundStatus`/`refundAmount`; wire `BookingsHeader` summary props (currently `void _props`); unit + E2E.
- **Gap Ref**: `FE-11`, `FE-04`.

---

## UC-05: Xác thực nhận và trả phòng (Check-in / Check-out)

### `UC-05.1`: Xem / xuất trình vé điện tử QR
- **Status**: `[MISMATCH]` *(UI finalized; blocked on BE UC-05)*
- **UI Finalized**: `DigitalQrTicketModal/index.tsx` + `"Xem vé QR"` button in `BookingCard/index.tsx:195-202`.
- **Remaining Work**: Replace fabricated `STH-QR.${booking.bookingCode}` token (`BookingCard:237-254`) with real `GET /booking/:bookingCode/ticket`; handle loading/error/non-`CONFIRMED` (`Alt 1a`); fix `guestCount` (currently passing `roomNumber`); expose `"Xem vé QR"` in `BookingDetailModal` & `PaymentCheckoutResult`; add unit + mocked/live E2E.
- **Gap Ref**: `FE-04`.

### `UC-05.2` & `UC-05.3`: Quét QR Check-in / Xác nhận Check-out
- **Status**: `[N/A]` (Web CMS Owner only)

---

## UC-06: Đánh giá và phản hồi

### `UC-06.1`: Viết đánh giá & chấm điểm sao
- **Status**: `[PARTIAL]` *(blocked on BE UC-06)*
- **Remaining Work**: Fix `eligibleBookings` deduplication (currently only checks current 5-item page + ephemeral `reviewedBookingIds`); require `comment` per SRS `Alt 2a` (`ReviewModal:150` currently optional); add unit + mocked/live E2E.
- **Gap Ref**: `FE-17`.

### `UC-06.2`: Xem danh sách đánh giá
- **Status**: `[PARTIAL]` *(blocked on BE UC-06)*
- **Remaining Work**: Add star-rating filter (`1–5` query param) and star-distribution breakdown bars; add unit + mocked/live E2E.
- **Gap Ref**: `FE-17`.

### `UC-06.3`: Báo cáo đánh giá vi phạm
- **Status**: `[PARTIAL]` *(UI shell added; blocked on BE UC-06)*
- **UI Finalized**: `ReportReviewModal/index.tsx` + `"Báo cáo"` button in `LocationReviewsSection/index.tsx:154-162`.
- **Remaining Work**: Gate click behind `isAuthenticated` with login redirect/modal (`Alt 1a`); move `POST /location-reviews/:id/report` into `LocationEndpoint` + `location.api.ts`; align payload (`reason`/`note`) with BE contract; use `extractApiErrorMessage` (handle `409` duplicate `Alt 3a`); add unit + mocked/live E2E.
- **Gap Ref**: `FE-12`.

### `UC-06.4`: Phản hồi đánh giá
- **Status**: `[N/A]` (Web CMS Owner only)

---

## UC-07 .. UC-10 (Web CMS Only)

- `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.4`, `UC-10.1`–`UC-10.4`: `[N/A]`
