# Use-Case-by-Use-Case Audit — Desktop Web Portal (`fe-datn`)

- **Repository**: `CODE/fe-datn`
- **Audit Date**: `2026-12-21` (Post-UI Freeze Regression Fixes; branch `004-uc04-portal-booking-payment-v2`)
- **Mock Mode**: `VITE_USE_MOCK=false` (verified `npm run lint` `0`, `npm run build` `0`, `npm test` `23/23` files / `60/60` tests, mocked E2E `11/11`, live full-stack E2E `2/2`)
- **Branch / Spec Note**: Branch `004-uc04-portal-booking-payment` has zero UC-04 code yet; untracked `specs/004-uc04-portal-booking-payment/tasks.md` lists `T001`–`T022` all pending.
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (§4, `UC-01.1`–`UC-10.4`)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (§2.1, §3.4, §5.2, §6.2)
- **Gap Index**: [gap-analysis.md](gap-analysis.md)

## Summary Counts

| Status | Count | Use Cases |
| :--- | :---: | :--- |
| **`PASS`** | **15** | `UC-01.1`–`UC-01.7`, `UC-02.1`–`UC-02.3`, `UC-03.1`–`UC-03.5` |
| **`PARTIAL`** | **6** | `UC-04.1`, `UC-04.3`, `UC-04.5`, `UC-06.1`, `UC-06.2`, `UC-06.3` |
| **`MISMATCH`** | **3** | `UC-04.2`, `UC-04.4`, `UC-05.1` |
| **`MISSING`** | **0** | — |
| **`N/A`** | **22** | `UC-02.4`, `UC-05.2`, `UC-05.3`, `UC-06.4`, `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.4`, `UC-10.1`–`UC-10.4` |
| **Total** | **46** | `UC-01.1` – `UC-10.4` (24 Portal-applicable) |

---

## Mock Data & Hardcoded Leaks Audit (`VITE_USE_MOCK=false`)

Disabling `VITE_USE_MOCK` turns off `portalMockAdapter`, `MockModeBanner`, demo payment/OTP UI hints, and mock SSE listeners. **1 hardcoded leak remains active even when `VITE_USE_MOCK=false`** (`AuthModal` `"mock-reset-token"` and `"verified"` fallbacks removed `2026-12-21`):

1. **`src/modules/user/components/BookingCard/index.tsx:237-254` (P0)**: `"Xem vé QR"` opens `DigitalQrTicketModal` with fabricated unsigned token `STH-QR.${booking.bookingCode || booking.id}` (fallback `SHB-${booking.id}`, wrong `guestCount: booking.roomNumber || 1`). Never calls `GET /booking/:bookingCode/ticket`.

---

## UC-01: Quản lý tài khoản cá nhân

Standalone routes (`/signin`, `/signup`, `/forgot-password`, `/register-owner`, `/user/profile`) remain mounted, **but** primary entry points (`NavBar`, `NavAccountMenu`, `LoginRequiredModal`, `ProfilePage`) now open `AuthModal`.

### `UC-01.1`: Đăng nhập
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: Added `aria-label="Đăng nhập"` on `SignIn` submit button (`src/modules/auth/pages/signIn/index.tsx:150`). `signIn/index.test.tsx`, mocked `e2e/uc01-account.spec.ts`, and live `e2e/uc01-live-fullstack.spec.ts` passed.
- **Gap Ref**: Resolved (`FE-02`).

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
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: Removed `"mock-reset-token"` fallback from `AuthModal`; added `PASSWORD_REGEX`, `confirmPassword`, `Input.OTP`, 60s resend cooldown, and back-to-edit-email. Verified in `AuthModal/index.test.tsx`, `forgotPassword/index.test.tsx`, mocked `e2e/uc01-account.spec.ts`, and live `e2e/uc01-live-fullstack.spec.ts`.
- **Gap Ref**: Resolved (`FE-01` / `AuthModal` parity).

### `UC-01.6`: Đăng ký tài khoản
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: Brought `AuthModal` signup to parity (`PHONE_REGEX`, `PASSWORD_REGEX`, `confirmPassword`, `Input.OTP`, 60s resend OTP, edit email). Verified in `AuthModal/index.test.tsx`, `signUp/index.test.tsx`, mocked `e2e/uc01-account.spec.ts`, and live `e2e/uc01-live-fullstack.spec.ts`.
- **Gap Ref**: Resolved (`FE-01`).

### `UC-01.7`: Đăng ký làm Chủ cơ sở (Gửi hồ sơ chờ duyệt)
- **Status**: `[PASS]`
- **BE Alignment (`2026-12-21`)**: `be-datn` dropped mandatory `otp`/`verificationToken` from logged-in `POST /users/me/owner-request`, matching `OwnerUpgradeSection` (`{ businessName, businessAddress, identityDocUrl?, description? }`). `POST /auth/owner-register` keeps mandatory `OWN` OTP.
- **Verification (`2026-12-21`)**: Fixed guest `OwnerRegister` expired-OTP recovery (resets verification token, cooldown, and OTP input on submit failure while preserving form values); brought `AuthModal` guest owner-register to parity and removed `"verified"` fallback; updated Path A E2E specs and closed `AuthModal` before logout in `uc01-live-fullstack.spec.ts`. Verified in `ownerRegister/index.test.tsx`, `AuthModal/index.test.tsx`, mocked `e2e/uc01-account.spec.ts`, and live `e2e/uc01-live-fullstack.spec.ts`.
- **Gap Ref**: Resolved (`FE-05`).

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
- **Status**: `[PASS]`
- **UI Finalized**: Redesigned 2-column scrollable `LocationAvailabilityCalendar` (16 x 1-hour slots, multi-day/multi-hour selection) + auto-check `LocationBookingSummary` pass unit tests.
- **Verification (`2026-12-21`)**: Updated `e2e/uc03-location-discovery.spec.ts` and `e2e/uc03-location-discovery-live.spec.ts` for redesigned selectors (`Số lượng phòng muốn đặt`, `button.availability-card__slot-row`, exact `"4 phòng"`, summary scoped to `complementary`). Mocked `e2e/uc03-location-discovery.spec.ts` (`3/3`) and live `e2e/uc03-location-discovery-live.spec.ts` (`1/1`, `9.0s`) passed with `VITE_USE_MOCK=false`.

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
