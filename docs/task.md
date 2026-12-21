# Session Handoff Task Checklist — `fe-datn`

- **Updated**: `2026-12-21`
- **Branch**: `feat/ui-design-system-mock-mode` (`HEAD = 5c02d65`)
- **Mock Mode**: Disabled (`VITE_USE_MOCK=false` in `.env`; verified `npm run lint` `0`, `npm run build` `0`, `npm test` `22/22` files / `56/56` tests).
- **Working Tree Note**: Contains uncommitted `Hostings -> StayHub` copy edits (8 files), untracked `docs/uc01-ui-review.md`, and untracked `specs/004-uc04-portal-booking-payment/` (`T001`–`T022` all pending; branch `004-uc04-portal-booking-payment` has zero UC-04 code yet).
- **Audit Doc**: [usecase-audit.md](file:///d:/DATN/CODE/fe-datn/docs/usecase-audit.md) (`10 PASS / 11 PARTIAL / 3 MISMATCH / 0 MISSING / 22 N/A`; 24 Portal-applicable)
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
- [ ] **Pre-UC-04 Regression Fixes (`UC-01` & `UC-03.3`)**
  - Update Path A E2E specs (`e2e/uc01-account.spec.ts:536-579`, `e2e/uc01-live-fullstack.spec.ts:125-161`) to match no-OTP `POST /users/me/owner-request`; fix guest `OwnerRegister` expired-OTP recovery (`uc01-ui-review.md` #1).
  - Fix `SignIn` loading icon/accessible name after Admin rejection (`uc01-ui-review.md` #2).
  - Bring `AuthModal` signup / forgot-password / guest owner-register to parity with standalone pages (`PHONE_REGEX`, `PASSWORD_REGEX`, confirm password, 60s resend, `Input.OTP`, edit-email, `identityDocUrl`/`description`), and remove hardcoded `"mock-reset-token"` (`line 207`) & `"verified"` (`line 170`) fallbacks.
  - Update `e2e/uc03-location-discovery.spec.ts:360-374` & `e2e/uc03-location-discovery-live.spec.ts:43-56` for redesigned `LocationBookingSummary`, then re-run UC-01 & UC-03 E2E with `VITE_USE_MOCK=false`.
- [ ] **NEXT -> UC-04 (`UC-04.1`–`UC-04.5`)**
  - Execute `specs/004-uc04-portal-booking-payment/tasks.md` (`T001`–`T022`) on top of finalized UI (10m `holdExpiresAt`, `paymentId` SSE, reload-safe checkout, `FAILED`/`CANCELLED`/`EXPIRED` transitions, `100%/50%/0%` (`72h/24h`) refund preview + `CancelBookingResponse`, unpaid cancel & `"Thanh toán tiếp"`, `BookingsHeader` stats, unit + mocked/live E2E).
- [ ] **UC-05 (`UC-05.1`; `5.2`, `5.3` N/A)** *(blocked on BE UC-05)*
  - Replace fabricated `STH-QR.*` in `BookingCard/index.tsx:237-254` with `GET /booking/:bookingCode/ticket`, wire `BookingDetailModal` & `PaymentCheckoutResult`, fix `guestCount`, add unit + mocked/live E2E.
- [ ] **UC-06 (`UC-06.1`–`UC-06.3`; `6.4` N/A)** *(blocked on BE UC-06)*
  - Fix `eligibleBookings` deduplication, require `comment`, add star filter + distribution bars, add guest auth guard + `locationApi` + error/409 handling to `ReportReviewModal`, add unit + mocked/live E2E.
- [ ] **Cleanup (`FE-18`)**
  - Remove dead `TopBar.tsx`, dead `useNotificationStore`, placeholder routes (`Chat`, `My Locations`, `Package`), and add `*` 404 fallback route.
