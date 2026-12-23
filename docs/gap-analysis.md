# Gap Analysis — Desktop Web Portal (`fe-datn`)

- **Repository**: `CODE/fe-datn`
- **Analysis Date**: `2026-12-21` (Post-UI Freeze Review; branch `feat/ui-design-system-mock-mode` @ `5c02d65`, `VITE_USE_MOCK=false`)
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (SRS)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (System Design)
- **Constitution**: `.specify/memory/constitution.md` (`v1.0.0`)

## Summary

| Priority | `[RESOLVED]` | `[MISSING]` | `[PARTIAL]` | `[MISMATCH]` | Total |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **P0** | 0 | 0 | 2 | 2 | **4** |
| **P1** | 2 | 1 | 3 | 3 | **9** |
| **P2** | 3 | 0 | 2 | 0 | **5** |
| **Total** | **5** | **1** | **7** | **5** | **18** |

*(Resolved: `FE-06`, `FE-07`, `FE-14`, `FE-15`, `FE-16`. Regressed/Partial post-redesign: `FE-01`, `FE-02`, `FE-05`, `FE-13`. UI added / mismatch or partial: `FE-04`, `FE-12`. Open: `FE-03`, `FE-08`, `FE-09`, `FE-10`, `FE-11`, `FE-17`, `FE-18`.)*

## Verified Implemented Baseline

- **UC-01.3, UC-01.4 (core), UC-01.5**: `ProfilePage`, `PersonalInfoForm` (`PATCH /users/me` for `fullName`/`phoneNumber`), `ChangePasswordForm` (`POST /users/me/change-password`), `ForgotPassword` + `useForgotPasswordFlow` (3-step Email -> 6-digit `Input.OTP` -> Reset Password via `POST /otp/send`, `POST /otp/verify`, `POST /auth/reset-password`).
- **Token Refresh**: `src/shared/services/axiosClient.ts` injects Bearer access token and handles 401 with single-flight refresh queue (`POST /auth/refresh-token`) + `AUTH_SESSION_EXPIRED_EVENT` (`SessionExpiredModal`).
- **UC-02.1–UC-02.3**: `NavNotifications`, `useNotifications` (`GET /notifications/me`), `useMarkNotificationRead` (`PATCH /notifications/:id/read`), `NotificationStream` + `useNotificationStream` (`EventSource` to `/notifications/stream/:userId?token=...`).
- **UC-03.1–UC-03.5 (core)**: `HomePage`, `LocationList` (keyword, `locationTypeId`, `guestCount`, `minPrice`/`maxPrice`, `minArea`/`maxArea`, sort, infinite scroll, map toggle), `LocationMap` (`/map` with `LocationMapCanvas`, `LocationMapSearch` via LocationIQ/Goong, `LocationResultPanel`, `radiusKm` slider calling `GET /locations`), `LocationDetail` (`LocationDetailGallery`, `LocationDetailTags`, `LocationAmenitiesCard`, `LocationDetailMap`, `SimilarLocationsSection`), `LocationAvailabilityCalendar` + `LocationBookingSummary` (`HOURLY` and `NIGHTLY` checks via `GET /booking/available-rooms`), `useToggleLocationFavourite` (`POST /locations/:id/toggle-favourite`), and `UserFavoritesPage` (`GET /locations?isFavourite=true`).
- **UC-04.1–UC-04.5 (core)**: `LocationBookingSummary` + `useLocationBooking` (`POST /booking` for `HOURLY`/`NIGHTLY`, `isOwner` anti-self-booking UI guard + backend error display), `LocationBooking` + `useBookingFlow` (`POST /transactions/checkout`), `PaymentQRCode` (`QRCodeSVG` VietQR display, `usePaymentStream` SSE, `usePaymentLeaveGuard`), `UserBookingsPage` + `useUserBookings` (`GET /booking/me`), `BookingCancelModal` (reason + `bankName`, `accountNumber`, `accountHolder` form calling `POST /transactions/cancel-booking`).
- **UC-06.1–UC-06.2 (core)**: `LocationReviewsSection` (`GET /location-reviews/location/:locationId` including `ownerReply` & pagination) and `ReviewModal` (`POST /location-reviews` for `COMPLETED` bookings from both `UserBookingsPage` and `LocationReviewsSection`, handling `409` and backend error messages).
- **Route Guards**: `ProtectedRoute` + `LoginRequiredModal` gate protected routes via `isAuthenticated`.

---

## P0 (Blocker / Security / Core Flow)

### 1. FE-01: Sign-Up & AuthModal Email OTP Verification Parity
- **Status**: `[PARTIAL — standalone /signup RESOLVED; AuthModal regressed]`
- **Spec Ref**: `UC-01.5`, `UC-01.6`, `FR-1.1`, Tuần 5 §5.2
- **Code Evidence**: Standalone `/signup` and `/forgot-password` pass, **but** new `AuthModal` (`src/modules/auth/components/AuthModal/index.tsx:347-379, 433-464`) lacks `PHONE_REGEX`, `PASSWORD_REGEX`, confirm password, 60s resend, back-to-edit-email, `Input.OTP`, and has hardcoded `"mock-reset-token"` fallback (`line 207`).
- **Required Action**: Bring `AuthModal` to full parity with standalone pages and remove `"mock-reset-token"` fallback.

### 2. FE-02: `aud = "client"` Enforcement, Admin Role Blocking, and Auth Error Surfacing
- **Status**: `[PARTIAL — logic RESOLVED; uc01-ui-review #2 open]`
- **Spec Ref**: `UC-01.1`, `FR-1.2`, Tuần 5 §3.4, §5.2, §6.2, Constitution II
- **Code Evidence**: `aud = "client"`, Admin role block, and backend error surfacing are implemented. Remaining: `SignIn` button retains loading icon/accessible name after Admin rejection (`src/modules/auth/pages/signIn/index.tsx:145-155`; `docs/uc01-ui-review.md` #2).
- **Required Action**: Reset loading state cleanly on auth rejection and re-run UC-01 E2E.

### 3. FE-03: VietQR Checkout Uses Hardcoded 15-Minute Countdown Instead of 10-Minute `holdExpiresAt`
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-04.1`, `UC-04.2`, `FR-4.1`, `FR-4.3`, Tuần 5 §3.1, §3.2 (`TTL = 600 giây` / 10 minutes), §4.2 (`tb_booking.holdExpiresAt`), §6.2, Constitution III
- **Code Evidence**:
  - `src/modules/payment/pages/PaymentQRCode/index.tsx` hardcodes `const COUNTDOWN_DURATION_MS = 15 * 60 * 1000;` and `const [deadline] = useState(() => Date.now() + COUNTDOWN_DURATION_MS);`.
  - `CreateBookingResponse` (`src/shared/types/location.ts`) and `useBookingStore` omit `holdExpiresAt`; `PaymentQRCodeState` (`src/modules/payment/types.ts`) omits `expiredAt`/`holdExpiresAt`; `useBookingFlow.ts` (`handleConfirmAndPay`) does not forward expiration timestamps.
  - `PaymentQRCode` calls `navigate("/", { replace: true })` during render when `location.state` is missing, breaking on browser refresh.
- **Required Action**: Drive the checkout timer from `holdExpiresAt` / `expiredAt` with a 10-minute (`600s`) ceiling and support reload-safe checkout state.

### 4. FE-04: Digital QR Ticket Display for `CONFIRMED` Bookings
- **Status**: `[MISMATCH — UI added; fabricated token, no API call]`
- **Spec Ref**: `UC-05.1`, `FR-5.1`, `UC-04.5` (step 4), Tuần 5 §3.3, §5.2 (`GET /booking/:bookingCode/ticket`), §6.2, Constitution III
- **Code Evidence**: `DigitalQrTicketModal` UI is built, **but** `BookingCard` (`src/modules/user/components/BookingCard/index.tsx:237-254`) fabricates unsigned `STH-QR.${booking.bookingCode || booking.id}` (wrong `guestCount: booking.roomNumber || 1`) and never calls `GET /booking/:bookingCode/ticket`. Missing from `BookingDetailModal` & `PaymentCheckoutResult`.
- **Required Action**: Call `GET /booking/:bookingCode/ticket`, handle loading/error/non-`CONFIRMED`, fix `guestCount`, and wire into `BookingDetailModal` & `PaymentCheckoutResult`.

---

## P1 (Required UC / Screen / Flow)

### 5. FE-05: Owner Registration Application (`UC-01.7`) E2E Update & `AuthModal` Parity
- **Status**: `[PARTIAL — BE contract aligned 2026-12-21]`
- **Spec Ref**: `UC-01.7`, `FR-1.4`, Tuần 5 §4.2 (`tb_owner_application`), §5.2 (`POST /users/me/owner-request`)
- **Code Evidence**:
  - `be-datn` removed mandatory OTP on authenticated `POST /users/me/owner-request` (`2026-12-21`), aligning with `OwnerUpgradeSection` (`5c02d65`).
  - `e2e/uc01-account.spec.ts:536-579` and `e2e/uc01-live-fullstack.spec.ts:125-161` still expect OTP steps on Path A.
  - Guest `OwnerRegister` (`ownerRegister/index.tsx:160-194`) remains stuck on expired OTP (`uc01-ui-review.md` #1).
  - `AuthModal` guest owner form (`lines 381-431`) lacks fields and has hardcoded `"verified"` fallback (`line 170`).
- **Required Action**: Update Path A E2E specs (drop OTP steps), fix expired-OTP recovery, remove `"verified"` fallback, and bring `AuthModal` to parity.

### 6. FE-06: Logout Does Not Send `refreshToken` & Fails to Clear Local Session on API Failure
- **Status**: `[RESOLVED on 001-uc01-account-management]`
- **Resolution**: `AuthProvider.tsx:172-201` sends `refreshToken` and clears session/cache/SSE inside `onSettled`/`finally`.

### 7. FE-07: Search Amenities Filter, Unified Split-View, and Working Mobile/Tablet Filter Drawer
- **Status**: `[RESOLVED on 003-uc03-portal-location-discovery]`
- **Resolution**: `LocationList`, `LocationMap`, and shared `LocationFilterDrawer` support `GET /services` active amenities, `region`, and mobile Drawer trigger.

### 8. FE-08: Package (`PKG` / `pricingId`) Booking Mode Is Missing
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-04.1`, Tuần 5 §4.2 (`tb_location_pricing`: `HOUR`/`NIGHT`/`PKG`; `tb_booking`: `pricingId`, `bookingType`)
- **Code Evidence**: `src/shared/types/location.ts` (`BookingType`, `LocationDetail`, `CreateBookingRequest`) and `LocationBookingSummary` only support `"HOURLY"` and `"NIGHTLY"`; `"PKG"` and `pricingId` are absent.
- **Required Action**: Support package pricing display and selection (`bookingType: "PKG"`, `pricingId`) in detail and booking flows.

### 9. FE-09: Cancellation Modal Ignores Time-Based Refund Policy (`100%`/`50%`/`0%`) and Discards Response
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-04.3`, `UC-04.4`, `FR-4.4`, Tuần 5 §4.2 (`tb_refund_request`), §5.2 (`POST /transactions/cancel-booking`), Constitution III
- **Code Evidence**:
  - `BookingCancelModal` (`src/modules/user/components/BookingCancelModal/index.tsx`) always displays 100% of the 15% deposit regardless of hours before check-in (`>= 48h`, `24h–48h`, `< 24h`), never handles `0%` refund (`< 24h`), and always marks bank fields `required: true`.
  - `userApi.cancelBooking` returns `Promise<void>`, discarding `refundAmount`, `cancellationFee`, and `refundPercentage`.
- **Required Action**: Preview the exact refund tier based on time until check-in, make bank fields optional/hidden when `refundPercentage === 0`, and surface server-returned refund amounts.

### 10. FE-10: Payment SSE Passes `orderCode` as `paymentId` and Lacks Failed/Cancelled UI Transition
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-04.2`, Tuần 5 §5.2 (`SSE /transactions/stream`), Constitution III
- **Code Evidence**: `PaymentQRCode` passes `state?.orderCode` as `paymentId` to `usePaymentStream` (`?paymentId=${orderCode}&token=...`), and `handleStatusChange` only displays `message.error(...)` on `FAILED`/`CANCELLED` without disabling the QR code or navigating to the result/cancelled screen.
- **Required Action**: Align SSE query identifier (`paymentId` vs `orderCode`) with Backend contract and transition UI cleanly on `FAILED` / `CANCELLED` / `EXPIRED`.

### 11. FE-11: Booking History Omits `CHECKED_IN` Status, `CREATED`/`PENDING_PAYMENT` Actions, and Refund Status
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-04.5`, `UC-04.3`, `UC-05.2`, `UC-05.3`
- **Code Evidence**:
  - `src/modules/user/type.ts` (`BookingStatus`) and `src/modules/user/constants.ts` omit `CHECKED_IN`, and `BOOKING_FILTERS` omits `CREATED` / `PENDING_PAYMENT`.
  - `BookingCard` and `BookingDetailModal` provide no "Thanh toán tiếp" or "Hủy đặt phòng" action for unpaid (`CREATED`/`PENDING_PAYMENT`) bookings.
  - `BookingDetailModal` hardcodes `"Đã cọc (15%)"` regardless of status and omits refund status/amounts (`tb_refund_request`).
- **Required Action**: Add `CHECKED_IN` and unpaid filter tabs, enable continue-payment and unpaid-cancel actions, and render accurate payment/refund statuses.

### 12. FE-12: Report Violating Review (`POST /location-reviews/:id/report`)
- **Status**: `[PARTIAL — UI shell added]`
- **Spec Ref**: `UC-06.3`, `FR-6.3`, Tuần 5 §5.2 (`POST /location-reviews/:id/report`)
- **Code Evidence**: `ReportReviewModal/index.tsx` and `"Báo cáo"` button (`LocationReviewsSection/index.tsx:154-162`) are added, **but** missing guest auth guard (`Alt 1a`), `LocationEndpoint`/`location.api.ts` wiring, `extractApiErrorMessage` / `409` duplicate handling (`Alt 3a`), and tests.
- **Required Action**: Gate click behind login, wire API cleanly, handle errors/409, and add tests.

### 13. FE-13: Playwright E2E Coverage
- **Status**: `[PARTIAL]`
- **Spec Ref**: Constitution V
- **Code Evidence**: `uc01`, `uc02`, `uc03` E2E specs exist, **but** UC-01 Path A (`e2e/uc01-account.spec.ts:536-579`, `uc01-live-fullstack.spec.ts:125-161`) and UC-03.3 (`e2e/uc03-location-discovery.spec.ts:360-374`, `uc03-location-discovery-live.spec.ts:43-56`) are currently broken after UI redesign; zero E2E exist for `UC-04`, `UC-05`, `UC-06`.
- **Required Action**: Fix UC-01 & UC-03.3 E2E selectors and add E2E coverage for `UC-04`, `UC-05`, `UC-06`.

---

## P2 (Secondary / Polish / Hygiene)

### 14. FE-14: Profile Page Hardcodes Booking Stats and Lacks Avatar Upload
- **Status**: `[RESOLVED on 001-uc01-account-management — intact after 86fd3ba redesign]`

### 15. FE-15: Guest Favourite Toggle Redirect & Empty Favourites CTA
- **Status**: `[RESOLVED on 003-uc03-portal-location-discovery]`

### 16. FE-16: Location Media Uppercase `"VIDEO"` / Relative URL Mismatch and Unused Owner Card
- **Status**: `[RESOLVED on 003-uc03-portal-location-discovery — intact after LocationDetail redesign]`

### 17. FE-17: Reviews Section Lacks Star-Rating Filter/Distribution and Makes Comment Optional
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-06.1` (Alt 2a), `UC-06.2`
- **Code Evidence**: `LocationReviewsSection` and `GetLocationReviewsQuery` lack star-rating filter and distribution bars, and deduplicate `eligibleBookings` only against the current page of 5 reviews; `ReviewModal` marks `comment` optional instead of required.
- **Required Action**: Add star-rating filter + distribution summary and validate required review comment.

### 18. FE-18: Notification SSE Resync; Unused Store, Dead `TopBar`, & Placeholder Routes
- **Status**: `[PARTIAL — SSE resync RESOLVED on 002; dead code & routes remain]`
- **Spec Ref**: `UC-02.3` (Alt 3a), Constitution I & IV
- **Code Evidence**: SSE `onopen`/`onerror` resync is resolved. Remaining: dead `src/shared/stores/notification.store.ts`, dead `src/shared/components/TopBar/TopBar.tsx`, placeholder routes (`Route.tsx:58-63`: `Chat`, `My Locations`, `Package`), and missing `*` 404 route.
- **Required Action**: Remove dead store/`TopBar`/placeholder routes and add `*` 404 fallback route.

## Update `2026-12-23` — new `be-datn` APIs

- **Status**: `[RESOLVED on 007-portal-api-sync]`
- Banks and refund account, public Q&A, ticket contact, no-show claim, `reviewCount`, `isActive`, notification labels. See `specs/007-portal-api-sync/spec.md`.
- Still open from this area: links to a stub "Tin nhắn" / chat page in the Footer and Support page (part of `FE-18`).
