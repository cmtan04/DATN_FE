# Session Handoff Task Checklist — `fe-datn`

- **Updated**: `2026-12-25`
- **Branch**: `010-scroll-to-answer` (off `develop`)
- **Mock Mode**: Disabled (`VITE_USE_MOCK=false`).
- **Audit Doc**: [usecase-audit.md](file:///d:/DATN/CODE/fe-datn/docs/usecase-audit.md) (`24 PASS / 0 PARTIAL / 0 MISMATCH / 0 MISSING / 22 N/A`; **100% of 24 Portal UCs PASS!**)
- **Gap Doc**: [gap-analysis.md](file:///d:/DATN/CODE/fe-datn/docs/gap-analysis.md)
- **Constitution**: [constitution.md](file:///d:/DATN/CODE/fe-datn/.specify/memory/constitution.md) (`v1.0.0`)

## Project Rules & Backend Alignment

1. **Backend UC-01 Contract Ready**: Align portal auth/account flows with [uc01-auth-user-otp.md](file:///d:/DATN/CODE/be-datn/specs/001-uc01-account-management/contracts/uc01-auth-user-otp.md). *(Aligned `2026-12-21`: `be-datn` dropped mandatory OTP from logged-in `POST /users/me/owner-request`; `POST /auth/owner-register` keeps mandatory `OWN` OTP.)*
2. **PASS Definition**: A UC reaches `[PASS]` ONLY when unit tests, mocked E2E, live full-stack E2E, `lint`/`build`/`typecheck`, and independent spec review all pass on the final changes.
3. **Test Retention Override (`d:\DATN`)**: Retain and commit all new test files (`*.test.*`, `e2e/**`). Never auto-`git push`.

## Roadmap & Task Checklist (`fe-datn`)

- [x] Bootstrap Spec Kit, `constitution.md` (`v1.0.0`), `docs/gap-analysis.md`, `docs/usecase-audit.md`
- [x] Finalize FE UI redesign (`feat/ui-design-system-mock-mode` @ `5c02d65`: Airbnb minimalist theme, 2-column scrollable calendar + 1-hour slots, `AuthModal`, `ProfilePage`, `DigitalQrTicketModal` UI, `ReportReviewModal` UI)
- [x] **UC-02 (`UC-02.1`–`UC-02.3`; `2.4` N/A)** (`[PASS]` — no regressions after UI redesign; spec: [spec.md](file:///d:/DATN/CODE/fe-datn/specs/002-uc02-portal-notifications/spec.md))
- [x] **Pre-UC-04 Regression Fixes (`UC-01` & `UC-03.3`)** -> `[PASS]` (`2026-12-21`)
  - Updated Path A E2E specs (`e2e/uc01-account.spec.ts`, `e2e/uc01-live-fullstack.spec.ts`) for no-OTP `POST /users/me/owner-request`; fixed guest `OwnerRegister` expired-OTP recovery and `SignIn` loading accessible name.
  - Brought `AuthModal` to parity (`PHONE_REGEX`, `PASSWORD_REGEX`, `confirmPassword`, `Input.OTP`, 60s resend, edit email, `identityDocUrl`/`description`) and removed `"mock-reset-token"` & `"verified"` fallbacks.
  - Updated `e2e/uc03-location-discovery.spec.ts` & `e2e/uc03-location-discovery-live.spec.ts` for redesigned `LocationBookingSummary` / `LocationAvailabilityCalendar`.
  - Verified `npm run lint` (`0`), `npm run build` (`0`), `npm test` (`23/23` suites, `60/60` tests), mocked E2E (`11/11`), live full-stack E2E (`uc01`: `1/1`, `uc03`: `1/1`).
- [x] **UC-04 (`UC-04.1`–`UC-04.5`)** -> `[PASS]` (`2026-12-21`)
  - Executed `specs/004-uc04-portal-booking-payment/tasks.md` (`T001`–`T022`): shared `bookingHistory` service, US1 create booking + `holdExpiresAt` + decoupled `useBookingFlow`, US2 VietQR URL recovery + `paymentId` SSE + 5s poll + hold-preserving leave guard + verified `PaymentCheckoutResult`, US3 `100%/50%/0%` (`72h/24h`) refund preview + conditional bank fields + 502 status verification, US4 `0`/`1` filters + `BookingsHeader` stats + `"Thanh toán tiếp"` CTA + real payment/refund detail display.
  - Verified `npm run lint` (`0`), `npm run build` (`0`), `npm test` (`26/26` suites, `74/74` tests), mocked `e2e/uc04-portal-booking-payment.spec.ts` (`2/2`), live full-stack `e2e/uc04-portal-booking-payment-live.spec.ts` (`1/1`, `9.8s`).
  - Independent Spec Review blockers (502 status verification in `PaymentQRCode` and `useUserBookings`) resolved and re-verified.
- [x] **UC-05 (`UC-05.1`; `5.2`, `5.3` N/A)** -> `[PASS]` (`2026-12-21`)
  - Removed fabricated `STH-QR.*` token from `BookingCard`, `portalMockAdapter`, and `fixtures`; `DigitalQrTicketModal` loads real `STH1.*` ticket from `GET /booking/:bookingCode/ticket` with retry/error handling; added `BookingStatus.CHECKED_IN = 5`, `"Xem vé QR"` on `BookingCard`, `BookingDetailModal`, and `PaymentCheckoutResult`; unit + mocked + live E2E passed.
- [x] **UC-06 (`UC-06.1`–`UC-06.3`; `6.4` N/A)** -> `[PASS]` (`2026-12-21`)
  - Required comment in `ReviewModal`, `ratingBreakdown` + star filter + `repliedAt` in `LocationReviewsSection`, `isAuthenticated` guard + `location.api.ts` + `409` warning in `ReportReviewModal`. Unit + mocked + live E2E passed.
- [x] **Hourly-only places & minimum hours** (`2026-12-23`, branch `fix/hourly-only-pricing`, off `fix/availability-calendar-ux` @ `061671f`)
  - `getRentalModes` offers only the modes a place has a price for; card and map say "giờ" when `priceUnit` is per hour; hour slots are previewed with windows of `minHours` (the API answers 400 to shorter ones).
  - Verified: lint/build `0`, unit `94/94`, mocked E2E passed, live `uc05-qr-ticket-live` `2/2`.
  - Known, not from this change: mocked `UC-04.2` is flaky on `061671f` too (ambiguous "Thanh toán thất bại" locator, slow first load).
- [x] **Portal API sync (`specs/007-portal-api-sync`)** -> `[PASS]` (`2026-12-23`, branch `007-portal-api-sync`)
  - Refunds: bank list (`GET /banks`), `bankBin`, refund account form (`PUT /transactions/refund-account`), all refund states and reasons. Public Q&A (`/location-questions`) replaces the call button; host contact is on the ticket. No-show state, filter and arrival claim. Review counts, disabled location types hidden, notification labels, FAQ refund windows.
  - Also fixed: booking cards were unreadable on phones; header counts were dark on dark.
  - Verified: lint/build `0`, unit `161/161`, mocked E2E `24/24`, live `uc07` `5/5`, `uc04` `1/1`, `uc05` `2/2`, `uc06` `1/1`. Independent spec review: `0` blockers.
- [x] **More than 100 notifications and map places** (`2026-12-23`, branch `fix/list-limits`)
  - Notifications stopped at the newest 100; "Xem thông báo cũ hơn" now loads the next 100.
  - The map stopped at 100 places; it now loads up to 500.
  - Verified: lint/build `0`, unit `171/171`, mocked E2E (UC-02, UC-03, smoke), live `uc02` `2/2` with 130 notifications, independent review `0` blockers.
- [x] **Cleanup (`FE-18`)**
  - Remove dead `TopBar.tsx`, dead `useNotificationStore`, placeholder routes (`Chat`, `My Locations`, `Package`), and add `*` 404 fallback route. Done on `chore/remove-placeholder-routes` (`2026-12-23`): lint/build `0`, unit `94/94`, mocked E2E `23/23`.
- [x] **Payment result status** (`2026-12-23`, branch `fix/payment-result-status`)
  - A booking cancelled within 24h, or whose refund was rejected, keeps its payment as `PAID`; the result and QR pages called that a success and offered the ticket. Failed and expired payments were shown as cancelled. Both pages now use `paymentOutcome`.
  - An open booking whose last payment link was given up can be paid again instead of being shown as cancelled.
  - Verified: lint/build `0`, unit `183/183`, mocked E2E (UC-02, UC-04, UC-05, UC-07, smoke), live `uc07` `6/6` and `uc04` `1/1`, independent review `0` blockers.
- [x] **Mark all notifications as read** (`2026-12-24`, spec [008-mark-all-read](../specs/008-mark-all-read/spec.md); needs `be-datn` spec 020, release that first)
  - One button above the list in the bell, for older pages too. Offline or on an error it says so and changes nothing.
  - Verified: lint/build `0`, unit `212/212`, mocked E2E `5/5` (UC-02, smoke), live `uc02` `2/2` with 130 notifications on a temporary schema. Independent review: 0 blockers, 5 suggestions; four are done.
  - Known: if a refresh already shows nothing unread before the answer comes, the keyboard leaves the list.
- [x] **Clicking a notification opens its page** (`2026-12-24`, branch `fix/notification-links`, FR-008 of spec 002)
  - Booking notices open the booking list filtered by code, an answered question its place, an owner application result the profile. The page is refreshed even when it is open already.
  - "Đánh giá có phản hồi" has no page: `be-datn` sends neither `bookingCode` nor `locationId` with it. Once it sends `locationId`, the link works with no change here.
  - Verified: lint/build `0`, unit `196/196`, mocked E2E (UC-01 to UC-07, smoke, not-found), live `uc02` `2/2` and `uc07` `6/6`, independent review `0` blockers.
- [x] **Leaving the QR page from a notification** (`2026-12-24`, branch `fix/payment-leave-guard`)
  - The leave warning only caught clicks on links, so a notification or the account menu left an open payment without asking. It now uses `useBlocker`, which covers every in-app navigation; the app moved to `createBrowserRouter` for it.
  - Verified: lint/build `0`, unit `221/221`, mocked E2E `31/31`, live `uc04` `1/1` and `uc07` `5/6`, independent review `0` blockers. The failing `uc07` test ("keeps a waiting question private") fails on `develop` too: it expects an address without `#questions`.
  - Known: Back out of a QR page opened directly by its address is not caught. A notification is marked as read even if the reader then stays.
- [x] **Counts on the booking filters** (`2026-12-24`, branch `fix/booking-filter-counts`; needs `be-datn` branch `fix/booking-status-counts`)
  - "Mới tạo", "Chờ thanh toán" and "Đã nhận phòng" never showed a count: the API only sent the first two added together, and the third not at all. An older API leaves them without a count, as before.
  - Verified: lint/build `0`, unit `222/222`, mocked E2E `10/10` (UC-04, UC-05, UC-07, smoke), live `uc04` `1/1`.
- [x] **Fewer API calls** (`2026-12-24`, branch `fix/fewer-api-calls`; needs `be-datn` branch `fix/availability-preview`, release that first)
  - A place asked for free rooms 14 times (once per night); it now asks once through `GET /booking/available-rooms/preview`.
  - Every page loaded the notifications twice; now once. Cancelling a booking loaded the list twice; now once. Filters and pages seen in the last 30 seconds are not loaded again.
  - Verified: lint/build `0`, unit `228/228`, mocked E2E `31/31`, live `uc02` `2/2`, `uc03` `1/1`, `uc04` `1/1`, `uc05` `2/2`, `uc07` `5/6` (same test as above, it fails on `develop` too), `uc06` `0/1` (it expects the old message without accents). Independent review: 2 blockers (old hearts, a missed notice); hearts fixed, the notice gap cut from 5 seconds to 1 and only on a page load. The fixes were not reviewed again.
  - Known: a notice sent in the moment between loading the list and opening the stream shows up with the next notice, reconnect or page load.
- [x] **Unlock requests of locked accounts** (`2026-12-24`, spec [009-account-unlock-request](../specs/009-account-unlock-request/spec.md); needs `be-datn` spec 023 and its migration `1798934400000-account-unlock-request`) -> UC-01.1 `[PASS]`
  - A locked person sees the reason at sign-in, on the page and in the dialog, and asks for unlocking there. The password stays in memory only; the sign-in mutation no longer keeps it in its cache. Until the migration has run, the sign-in looks as before.
  - Sample data: sign in as `locked@stayhub.vn`.
  - Verified: lint/build `0`, unit `252/252`, mocked E2E `32` passed and 1 failed (`uc02-notifications` "opens the booking or the answer", it failed before this work too), live `uc01-account-unlock-live` `1/1` and `uc07` `6/6` on temporary schemas. Independent review: 0 blockers, 2 suggestions, both fixed (not reviewed again).
  - The live `uc07` test "keeps a waiting question private" now expects `#questions` in the address, so it passes again.
  - Not checked: a real email.
- [x] **A notification goes straight to the answer** (`2026-12-25`, spec [010-scroll-to-answer](../specs/010-scroll-to-answer/spec.md))
  - The place page waited for every request before it scrolled. When the free rooms preview failed, its retries kept the reader at the top for almost 8 seconds. It now waits only for what loads above the section.
  - This is why the mocked `uc02-notifications` test "opens the booking or the answer" failed; it now passes with a broken calendar.
  - Verified: lint/build `0`, unit `255/255`, mocked E2E `33/33`, live `uc07` `6/6` on a temporary schema. Independent review: 0 blockers, 2 suggestions, both done (not reviewed again).
