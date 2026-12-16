# Gap Analysis — Desktop Web Portal (`fe-datn`)

- **Repository**: `CODE/fe-datn`
- **Analysis Date**: `2026-12-16`
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (SRS)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (System Design)
- **Constitution**: `.specify/memory/constitution.md` (`v1.0.0`)

## Summary

| Priority | `[MISSING]` | `[PARTIAL]` | `[MISMATCH]` | Total |
| :--- | :---: | :---: | :---: | :---: |
| **P0** | 2 | 1 | 1 | **4** |
| **P1** | 3 | 4 | 2 | **9** |
| **P2** | 0 | 3 | 2 | **5** |
| **Total** | **5** | **8** | **5** | **18** |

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

### 1. FE-01: Sign-Up Lacks 6-Digit Email OTP Verification Flow
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-01.6` (steps 3–5), `FR-1.1`, Tuần 5 §5.2 (`POST /auth/sign-up`, `POST /otp/send`, `POST /otp/verify`), Constitution V
- **Code Evidence**:
  - `src/modules/auth/pages/signUp/index.tsx` (`SignUp`, `handleSubmit`) submits `{ fullName, email, phoneNumber, password }` to `signUp()`, immediately shows a success toast, and navigates to `ROUTER_PATH.SIGNIN`.
  - `src/app/providers/AuthProvider.tsx` (`signUpMutation`) calls `handleAuthSuccess` directly without initiating `POST /otp/send` or `POST /otp/verify` with a 6-digit `Input.OTP` step (those endpoints are only wired in `useForgotPasswordFlow`).
- **Required Action**: Add a 6-digit Email OTP verification step during account sign-up before activating/signing in the user.

### 2. FE-02: Missing `aud = "client"` Enforcement, Admin Role Blocking, and Auth Error Surfacing
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-01.1`, `FR-1.2`, Tuần 5 §3.4 (`Admin (0)` blocked `403` on Desktop Web `aud = "client"`), §5.2, §6.2, Constitution II
- **Code Evidence**:
  - `src/modules/auth/api/auth.api.ts` (`authApi.signIn`) and `src/modules/auth/types.ts` (`LoginRequest`) send `{ email, password, rememberMe }` with no `aud: "client"` scope field.
  - `src/app/providers/AuthProvider.tsx` (`handleAuthSuccess`, `currentUserQuery`) and `src/app/router/ProtectedRoute.tsx` have no check rejecting `user.userRole === 0` (`Admin`). `src/modules/user/pages/ProfilePage/index.tsx` (`RoleOptions`) includes `"Quản trị viên"` at index `0`.
  - `SignIn` and `SignUp` (`handleSubmit`) ignore `authError` from `useAuth()`, replacing backend `403`/unverified/locked messages with a generic login failure toast.
- **Required Action**: Send client audience scope on sign-in, reject/clear Admin sessions if returned, and display exact backend auth error messages.

### 3. FE-03: VietQR Checkout Uses Hardcoded 15-Minute Countdown Instead of 10-Minute `holdExpiresAt`
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-04.1`, `UC-04.2`, `FR-4.1`, `FR-4.3`, Tuần 5 §3.1, §3.2 (`TTL = 600 giây` / 10 minutes), §4.2 (`tb_booking.holdExpiresAt`), §6.2, Constitution III
- **Code Evidence**:
  - `src/modules/payment/pages/PaymentQRCode/index.tsx` hardcodes `const COUNTDOWN_DURATION_MS = 15 * 60 * 1000;` and `const [deadline] = useState(() => Date.now() + COUNTDOWN_DURATION_MS);`.
  - `CreateBookingResponse` (`src/shared/types/location.ts`) and `useBookingStore` omit `holdExpiresAt`; `PaymentQRCodeState` (`src/modules/payment/types.ts`) omits `expiredAt`/`holdExpiresAt`; `useBookingFlow.ts` (`handleConfirmAndPay`) does not forward expiration timestamps.
  - `PaymentQRCode` calls `navigate("/", { replace: true })` during render when `location.state` is missing, breaking on browser refresh.
- **Required Action**: Drive the checkout timer from `holdExpiresAt` / `expiredAt` with a 10-minute (`600s`) ceiling and support reload-safe checkout state.

### 4. FE-04: Digital QR Ticket Display for `CONFIRMED` Bookings Is Not Implemented
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-05.1`, `FR-5.1`, `UC-04.5` (step 4), Tuần 5 §3.3, §5.2 (`GET /booking/:bookingCode/ticket`), §6.2, Constitution III
- **Code Evidence**:
  - Neither `USER_ENDPOINTS`, `userApi`, nor `LocationEndpoint` defines or calls `GET /booking/:bookingCode/ticket`.
  - `QRCodeSVG` (`qrcode.react`) is only used in `PaymentQRCode` for VietQR payment; `BookingCard`, `BookingDetailModal`, and `PaymentCheckoutResult` have no action or modal to view the signed check-in QR ticket for `CONFIRMED` bookings.
- **Required Action**: Integrate `GET /booking/:bookingCode/ticket` and render a dedicated Digital QR Ticket modal/view for `CONFIRMED` bookings.

---

## P1 (Required UC / Screen / Flow)

### 5. FE-05: Owner Registration Application (`UC-01.7`) Unreachable & Lacks Fields, Document Upload, and OTP
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-01.7`, `FR-1.4`, Tuần 5 §4.2 (`tb_owner_application`), §5.2 (`POST /users/me/owner-request`)
- **Code Evidence**:
  - `WebLayout.tsx` renders `<NavBar />` with no Owner Registration link or route. `src/shared/components/TopBar/TopBar.tsx` (which has a host request modal) is dead code never rendered in `src/`.
  - `userApi.submitOwnerRequest` (`src/modules/user/api/user.api.ts`) calls `POST /users/me/owner-request` with no payload (`businessName`, `businessAddress`, `identityDocUrl`, `description`), no document upload, and no OTP verification.
- **Required Action**: Expose a reachable Owner Registration flow with business profile fields, identity document upload, and OTP verification.

### 6. FE-06: Logout Does Not Send `refreshToken` & Fails to Clear Local Session on API Failure
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-01.2` (steps 2–4, Alt 3a), `FR-1.2`, `NFR-03`, Constitution II
- **Code Evidence**:
  - `AuthProvider.tsx` (`logoutMutation`, `signOut`) and `NavAccountMenu` call `authApi.logout({})` without passing `getRefreshToken()`.
  - `logoutMutation` only runs `clearSessionState` in `onSuccess` — if `POST /auth/logout` fails (e.g., expired session), tokens and `NotificationStream` remain active in browser state.
- **Required Action**: Pass `refreshToken` to `POST /auth/logout` and clear local session state inside `onSettled`/`finally`.

### 7. FE-07: Search Lacks Amenities Filter, Unified Split-View, and Working Mobile/Tablet Filter Drawer
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-03.1`, `FR-3.1`, Tuần 5 §5.2 (`GET /locations`, `GET /services`), §6.2, Constitution III
- **Code Evidence**:
  - `LocationFilterDrawer`, `GetLocationsQuery`, `toLocationQueryParams`, and `filter.ts` lack amenities/services filtering and never call `GET /services`.
  - `LocationList` toggles exclusively between grid and map (`viewMode`) rather than unified split-view, while `LocationMap` (`/map`) has split-view + `radiusKm` slider but lacks keyword, type, price, area, and amenity filters.
  - `LocationList` hardcodes `<LocationFilterDrawer open={false} onClose={() => undefined} ... />` with no trigger on `< lg` screens, and `parseFilterFromURL` ignores `region` set by `useHomePage.ts`.
- **Required Action**: Add `GET /services` amenity filter, unify filters across list and map split-view, wire the mobile filter drawer trigger, and support `region` query param.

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

### 12. FE-12: Report Violating Review (`POST /location-reviews/:id/report`) Is Not Implemented
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-06.3`, `FR-6.3`, Tuần 5 §5.2 (`POST /location-reviews/:id/report`)
- **Code Evidence**: `LocationEndpoint`, `locationApi`, and `LocationReviewsSection` have no "Báo cáo vi phạm" button, reason modal, or call to `POST /location-reviews/:id/report`.
- **Required Action**: Add review reporting button + reason modal calling `POST /location-reviews/:id/report` (with login redirect for guests).

### 13. FE-13: Playwright E2E Coverage Limited to a Single Root Smoke Test
- **Status**: `[PARTIAL]`
- **Spec Ref**: Constitution V
- **Code Evidence**: `e2e/smoke.spec.ts` (12 lines) only checks `/` title, `#root` visibility, and `pageErrors === []`; zero E2E tests cover auth/OTP, search/filter/map, booking, VietQR checkout/SSE, QR ticket, cancellation, or reviews.
- **Required Action**: Add Playwright E2E coverage for core customer booking, payment, and review journeys.

---

## P2 (Secondary / Polish / Hygiene)

### 14. FE-14: Profile Page Hardcodes Booking Stats and Lacks Avatar Upload / Bio Editing
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-01.4`
- **Code Evidence**: `ProfilePage` hardcodes `"5"` ("Chuyến đã đặt") and `"3"` ("Hoàn thành") and omits `src={user?.profile?.avatarUrl}` on `UserAvatar`; `PersonalInfoForm` lacks avatar upload (`avatarUrl`) and personal description fields, and keeps `email` editable without submitting it.
- **Required Action**: Compute stats from real bookings, pass `avatarUrl` to `UserAvatar`, add avatar upload + bio, and mark `email` read-only.

### 15. FE-15: Guest Favourite Toggle Does Not Redirect to Sign-In; Empty Favourites Lacks CTA
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-03.4` (Alt 1a), `UC-03.5` (Alt 2a)
- **Code Evidence**: `useToggleLocationFavourite` shows `message.info(...)` instead of redirecting/opening login modal; `UserFavoritesPage` lacks a CTA button to `/locations` and renders English `"Try again"`.
- **Required Action**: Trigger login prompt/redirect on guest favourite toggle and localize + add CTA on empty favourites page.

### 16. FE-16: Location Media Uppercase `"VIDEO"` / Relative URL Mismatch and Unused Owner Card
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-03.2`, Tuần 5 §4.2 (`tb_location_media`)
- **Code Evidence**: `LocationDetailGallery` checks `media.type === "video"` (lowercase) against backend `"VIDEO"` and skips `resolveMediaUrl`; `LocationOwnerCard` exists but is not rendered in `LocationDetail`.
- **Required Action**: Normalize media type comparisons, apply `resolveMediaUrl`, and render `LocationOwnerCard`.

### 17. FE-17: Reviews Section Lacks Star-Rating Filter/Distribution and Makes Comment Optional
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-06.1` (Alt 2a), `UC-06.2`
- **Code Evidence**: `LocationReviewsSection` and `GetLocationReviewsQuery` lack star-rating filter and distribution bars, and deduplicate `eligibleBookings` only against the current page of 5 reviews; `ReviewModal` marks `comment` optional instead of required.
- **Required Action**: Add star-rating filter + distribution summary and validate required review comment.

### 18. FE-18: Notification SSE Lacks Reconnect Resync; Unused Zustand Store & Placeholder Routes
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-02.3` (Alt 3a), Constitution I & IV
- **Code Evidence**: `useNotificationStream` lacks `onopen`/`onerror` invalidation to resync missed notifications on reconnect; `useNotificationStore` (`src/shared/stores/notification.store.ts`) is dead code; `WebRouter` renders placeholder `<div>Chat</div>`, `<div>My Locations</div>`, `<div>Package</div>` and lacks a `*` 404 route.
- **Required Action**: Resync notifications on SSE reconnect, remove unused `useNotificationStore`, and clean up placeholder/404 routes.
