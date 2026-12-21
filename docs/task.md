# Session Handoff Task Checklist — `fe-datn`

- **Updated**: `2026-12-21`
- **Branch**: `004-uc04-portal-booking-payment-v2` (off `feat/ui-design-system-mock-mode` @ `ab39195`)
- **Mock Mode**: Disabled (`VITE_USE_MOCK=false` in `.env`; verified `npm run lint` `0`, `npm run build` `0`, `npm test` `26/26` files / `74/74` tests, mocked UC-04 E2E `2/2`, live full-stack UC-04 E2E `1/1`).
- **Audit Doc**: [usecase-audit.md](file:///d:/DATN/CODE/fe-datn/docs/usecase-audit.md) (`20 PASS / 3 PARTIAL / 1 MISMATCH / 0 MISSING / 22 N/A`; 24 Portal-applicable)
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
- [ ] **NEXT -> UC-05 (`UC-05.1`; `5.2`, `5.3` N/A)** *(blocked on BE UC-05)*
  - Replace fabricated `STH-QR.*` in `BookingCard/index.tsx:237-254` with `GET /booking/:bookingCode/ticket`, wire `BookingDetailModal` & `PaymentCheckoutResult`, fix `guestCount`, add unit + mocked/live E2E.
- [ ] **UC-06 (`UC-06.1`–`UC-06.3`; `6.4` N/A)** *(blocked on BE UC-06)*
  - Fix `eligibleBookings` deduplication, require `comment`, add star filter + distribution bars, add guest auth guard + `locationApi` + error/409 handling to `ReportReviewModal`, add unit + mocked/live E2E.
- [ ] **Cleanup (`FE-18`)**
  - Remove dead `TopBar.tsx`, dead `useNotificationStore`, placeholder routes (`Chat`, `My Locations`, `Package`), and add `*` 404 fallback route.
