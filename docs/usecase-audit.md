# Use-Case-by-Use-Case Audit — Desktop Web Portal (`fe-datn`)

- **Repository**: `CODE/fe-datn`
- **Audit Date**: `2026-12-21` (UC-06 Completed — 100% Portal UCs PASS; branch `006-uc06-portal-reviews`)
- **Mock Mode**: `VITE_USE_MOCK=false`
- **Branch / Spec Note**: Branch `004-uc04-portal-booking-payment` has zero UC-04 code yet; untracked `specs/004-uc04-portal-booking-payment/tasks.md` lists `T001`–`T022` all pending.
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (§4, `UC-01.1`–`UC-10.4`)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (§2.1, §3.4, §5.2, §6.2)
- **Gap Index**: [gap-analysis.md](gap-analysis.md)

## Summary Counts

| Status | Count | Use Cases |
| :--- | :---: | :--- |
| **`PASS`** | **24** | `UC-01.1`–`UC-01.7`, `UC-02.1`–`UC-02.3`, `UC-03.1`–`UC-03.5`, `UC-04.1`–`UC-04.5`, `UC-05.1`, `UC-06.1`–`UC-06.3` |
| **`PARTIAL`** | **0** | — |
| **`MISMATCH`** | **0** | — |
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
- **Update (`2026-12-24`, spec `009-account-unlock-request`)**: a locked account sees the reason and can ask for unlocking. Verified by unit, mocked and live `e2e/uc01-account-unlock*.spec.ts`.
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
- **Older items** (branch `fix/list-limits`): "Xem thông báo cũ hơn" loads the notifications after the newest 100, one page at a time.
- **Note**: Uncommitted edits on `NavBar` and `TopBar` only change `"Hostings"` -> `"StayHub"`. `TopBar.tsx` remains unused dead code.
- **Gap Ref**: Resolved (`FE-18` SSE resync).

### `UC-02.4`: Đăng ký thiết bị nhận thông báo (FCM Device Token)
- **Status**: `[N/A]` (Mobile App only)

---

## Update `2026-12-23` — Portal API sync (`specs/007-portal-api-sync`)

Counts unchanged (`24 PASS`). Covered by mocked `e2e/uc07-portal-api-sync.spec.ts` (`5/5`) and live `e2e/uc07-portal-api-sync-live.spec.ts` (`5/5`).

- **`UC-02`**: every notification type sent to guests and owners has its own label.
- **`UC-02`**: clicking a notification opens its booking, its place or the profile (`2026-12-24`), and reaches the answer even when another part of the page is slow or broken (`2026-12-25`, spec 010).
- **`UC-02`**: "Đánh dấu tất cả là đã đọc" in the bell marks everything on the web and app side in one request, older pages too (`2026-12-24`, spec 008).
- **`UC-03`**: review counts on card, map list and detail; disabled location types hidden; public Q&A replaces the call button.
- **`UC-04.3`, `UC-04.4`**: guest picks a listed bank (typed name if the list fails) and can fix the refund account.
- **`UC-04.5`**: status `6` "Khách không đến" with filter, deadline and arrival claim; admin cancellations show who and why.
- **`UC-04.2`** (branch `fix/payment-result-status`): the result and QR pages read booking and payment status together (`paymentOutcome`): a cancelled booking whose deposit was kept is no longer shown as a successful payment.
- **`UC-04.2`** (branch `fix/payment-leave-guard`): the leave warning on the QR page covers every in-app navigation, not only links; notifications used to skip it.
- **`UC-05.1`**: ticket shows the host name, and the phone or the time it opens (72h before check-in).

---

## UC-03: Tìm kiếm và lưu địa điểm yêu thích

### `UC-03.1`, `UC-03.2`, `UC-03.4`, `UC-03.5`
- **Status**: `[PASS]` *(no regression; redesigned `LocationDetail` header/gallery/anchor bar/owner strip preserve 404, uppercase `VIDEO`/`resolveMediaUrl`, `quantity`, share button, and pass unit tests)*
- **Map** (branch `fix/list-limits`): loads up to 500 places in the radius instead of 100.
- **Gap Ref**: Resolved (`FE-07`, `FE-15`, `FE-16`).

### `UC-03.3`: Kiểm tra lịch phòng trống (Theo giờ / Theo đêm)
- **Status**: `[PASS]`
- **UI Finalized**: Redesigned 2-column scrollable `LocationAvailabilityCalendar` (16 x 1-hour slots, multi-day/multi-hour selection) + auto-check `LocationBookingSummary` pass unit tests.
- **Verification (`2026-12-21`)**: Updated `e2e/uc03-location-discovery.spec.ts` and `e2e/uc03-location-discovery-live.spec.ts` for redesigned selectors (`Số lượng phòng muốn đặt`, `button.availability-card__slot-row`, exact `"4 phòng"`, summary scoped to `complementary`). Mocked `e2e/uc03-location-discovery.spec.ts` (`3/3`) and live `e2e/uc03-location-discovery-live.spec.ts` (`1/1`, `9.0s`) passed with `VITE_USE_MOCK=false`.

---

## UC-04: Đặt phòng

*(All tasks `T001`–`T022` completed in `specs/004-uc04-portal-booking-payment/tasks.md`.)*

### `UC-04.1`: Tạo đơn đặt phòng
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: Updated types, `useBookingStore` (`holdExpiresAt`, `note`), `LocationBookingSummary`, `LocationBooking`, `BookingSummary` (`72h/24h`), decoupled `useBookingFlow` from `@modules/payment`. Verified in `LocationBookingSummary.test.tsx` (`2/2`) and live `e2e/uc04-portal-booking-payment-live.spec.ts` (`1/1`, `9.8s`).

### `UC-04.2`: Thanh toán cọc trực tuyến (Quét VietQR PayOS)
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: URL recovery `?bookingCode=`, server `holdExpiresAt` countdown (removed 15m default), SSE `paymentId` + `audience=client` + 5s poll + `isClosedRef` guard, `409` retryable, `400`/terminal hides QR & transfer info, hold-preserving leave guard, server-verified `PaymentCheckoutResult`, 502 status verification fix. Verified in `PaymentQRCode.test.tsx` (`6/6`) and mocked `e2e/uc04-portal-booking-payment.spec.ts` (`2/2`).

### `UC-04.3`: Hủy đặt phòng
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: Enabled cancel for `CREATED`/`PENDING_PAYMENT`/`CONFIRMED`, shared `cancelBookingTransaction`, `extractApiErrorMessage`, 502 reload-verification before closing/navigating. Verified in unit tests, mocked E2E, and live full-stack E2E.

### `UC-04.4`: Tạo yêu cầu hoàn tiền (Theo chính sách hủy)
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: `computeRefundPreview` (`>=72h` `100%`, `24–72h` `50%`, `<24h` `0%`, `NIGHTLY` `14:00 GMT+7 = 07:00 UTC`), bank fields hidden & omitted when unpaid or `0%`, returns & displays `CancelBookingResult`. Verified in `booking.utils.test.ts` (`4/4`) and mocked E2E.

### `UC-04.5`: Xem lịch sử đặt phòng
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: `status=0` & `status=1` filters, `BookingsHeader` summary stats, `"Thanh toán tiếp"` CTA for unexpired pending holds, real `paymentStatus` label (`null` distinguished from `0`) + `depositAmount` + `refundStatus`/`refundAmount` in `BookingDetailModal`. Verified in `bookingHistory.test.ts` (`3/3`), `user.api.test.ts` (`3/3`), mocked E2E, and live full-stack E2E.

---

## UC-05: Xác thực nhận và trả phòng (Check-in / Check-out)

### `UC-05.1`: Xem / xuất trình vé điện tử QR
- **Status**: `[PASS]`
- **Details**: Removed fabricated `STH-QR.*` token from `BookingCard`, `portalMockAdapter`, and `fixtures`; `DigitalQrTicketModal` fetches `GET /booking/:bookingCode/ticket`, handles loading/error/retry without fake QR, renders real `STH1.*` `QRCodeSVG` with accurate `roomNumber` and `guest.fullName`; added `BookingStatus.CHECKED_IN = 5`, `"Xem vé QR"` on `CONFIRMED` & `CHECKED_IN` (cancel hidden on `CHECKED_IN`), plus `"Xem vé QR"` on `BookingDetailModal` & `PaymentCheckoutResult`.
- **Verification (`2026-12-21`)**: `DigitalQrTicketModal/index.test.tsx`, mocked `e2e/uc05-qr-ticket.spec.ts`, live full-stack `e2e/uc05-qr-ticket-live.spec.ts` (`1.9s`), Independent Spec Reviewer blocker (`portalMockAdapter`/`fixtures`) resolved.
- **Gap Ref**: Resolved (`FE-04`).

### `UC-05.2` & `UC-05.3`: Quét QR Check-in / Xác nhận Check-out
- **Status**: `[N/A]` (Web CMS Owner only)

---

## UC-06: Đánh giá và phản hồi

### `UC-06.1`: Viết đánh giá & chấm điểm sao
- **Status**: `[PASS]`
- **Details**: `ReviewModal` requires non-empty `comment` (`Alt 2a`) and handles `409` duplicate booking review cleanly.
- **Gap Ref**: Resolved (`FE-17`).

### `UC-06.2`: Xem danh sách đánh giá
- **Status**: `[PASS]`
- **Details**: `LocationReviewsSection` renders `ratingBreakdown` bars (`5★`–`1★`), server-side star filter tags (`1`–`5`), and `repliedAt` timestamp on owner replies.
- **Verification (`2026-12-21`)**: `LocationReviewsSection/index.test.tsx`, mocked `e2e/uc06-reviews.spec.ts`, live full-stack `e2e/uc06-reviews-live.spec.ts`.
- **Gap Ref**: Resolved (`FE-17`).

### `UC-06.3`: Báo cáo đánh giá vi phạm
- **Status**: `[PASS]`
- **Details**: `ReportReviewModal` uses `location.api.ts` (`reportLocationReview`), guards guest clicks behind `isAuthenticated`, sends `{ reason }`, and surfaces `409` duplicate warnings cleanly.
- **Verification (`2026-12-21`)**: `LocationReviewsSection/index.test.tsx`, mocked `e2e/uc06-reviews.spec.ts`, live full-stack `e2e/uc06-reviews-live.spec.ts`.
- **Gap Ref**: Resolved (`FE-12`).

### `UC-06.4`: Phản hồi đánh giá
- **Status**: `[N/A]` (Web CMS Owner only)

---

## UC-07 .. UC-10 (Web CMS Only)

- `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.4`, `UC-10.1`–`UC-10.4`: `[N/A]`
