# Session Handoff Task Checklist — `fe-datn`

- **Updated**: `2026-12-18`
- **Branch**: `003-uc03-portal-location-discovery`
- **Base Audit Commit**: `076e87a`
- **Working Tree Note**: UC-01 completed on `001-uc01-account-management`; UC-02 completed on `002-uc02-portal-notifications`; UC-03 completed cleanly via `speckit-flow-full` on `003-uc03-portal-location-discovery` (local only — NOT pushed to remote).
- **Audit Doc**: [usecase-audit.md](file:///d:/DATN/CODE/fe-datn/docs/usecase-audit.md) (`15 PASS / 5 PARTIAL / 2 MISMATCH / 2 MISSING / 22 N/A`; 24 Portal-applicable)
- **Gap Doc**: [gap-analysis.md](file:///d:/DATN/CODE/fe-datn/docs/gap-analysis.md)
- **Constitution**: [constitution.md](file:///d:/DATN/CODE/fe-datn/.specify/memory/constitution.md) (`v1.0.0`)

## Project Rules & Backend Alignment

1. **Backend UC-01 Contract Ready**: Align portal auth/account flows with [uc01-auth-user-otp.md](file:///d:/DATN/CODE/be-datn/specs/001-uc01-account-management/contracts/uc01-auth-user-otp.md) (`audience: 'client'` / omitted default, `POST /auth/verify-email` on sign-up, `PATCH /users/me` with `fullName` + `phoneNumber` + `avatarUrl` and no bio field, both `POST /users/me/owner-request` and `POST /auth/owner-register` with `OWN` OTP).
2. **PASS Definition**: Run `speckit-flow-full` per UC group; a UC is `[PASS]` ONLY when unit tests, mocked E2E, and live full-stack E2E pass.
3. **Test Retention Override (`d:\DATN`)**: Retain and commit all new test files (`*.test.*`, `e2e/**`). Never auto-`git push`.

## Roadmap & Task Checklist (`fe-datn`)

- [x] Restore the UC-03 discovery layout used before `00b4674` on `/locations` and `/map`. Use grid and map modes on `/locations` and retain advanced filters. See the [UC-03 audit](./usecase-audit.md#uc-03-tìm-kiếm-và-lưu-địa-điểm-yêu-thích) for verification.
- [x] Bootstrap Spec Kit, `constitution.md` (`v1.0.0`), `docs/gap-analysis.md`, `docs/usecase-audit.md`
- [x] **UC-01 (`UC-01.1`–`UC-01.7`)** (`[PASS]` — `9/9` Vitest suites / `24` unit tests, `eslint`, `tsc -b && vite build`, `8/8` Playwright Chromium E2E specs + `1/1` live full-stack Playwright E2E `e2e/uc01-live-fullstack.spec.ts` against `be-datn` + MySQL; spec: [spec.md](file:///d:/DATN/CODE/fe-datn/specs/001-uc01-account-management/spec.md))
- [x] **UC-02 (`UC-02.1`–`UC-02.3`; `2.4` N/A)** (`[PASS]` — `002-uc02-portal-notifications`; `npm run lint` `0`, `npm run build` `0`, `npm test` `13/13` suites / `33/33` tests, `npm run test:e2e` `11/11` mocked tests + `1/1` live full-stack Playwright E2E `e2e/uc02-notifications-live.spec.ts` against `be-datn` UC-02 + MySQL `127.0.0.1:3306` with `63 ms` latency, Independent Spec Reviewer `0` blockers; spec: [spec.md](file:///d:/DATN/CODE/fe-datn/specs/002-uc02-portal-notifications/spec.md))
- [x] **UC-03 (`UC-03.1`–`UC-03.5`)** (`[PASS]` — `003-uc03-portal-location-discovery`; `npm run lint` `0`, `npm run build` `0`, `npm test` `20/20` suites / `52/52` tests, `npm run test:e2e` `14/14` mocked Chromium tests + `1/1` live full-stack Playwright E2E `e2e/uc03-location-discovery-live.spec.ts` (`8.7s`) against `be-datn` UC-03 + MySQL `127.0.0.1:3306`, Independent Spec Reviewer `APPROVED` `0` blockers; spec: [spec.md](file:///d:/DATN/CODE/fe-datn/specs/003-uc03-portal-location-discovery/spec.md))
- [ ] **NEXT -> UC-04 (`UC-04.1`–`UC-04.5`)** (`PARTIAL`: `4.1`, `4.3`, `4.5`; `MISMATCH`: `4.2`, `4.4`)
- [ ] **UC-05 (`UC-05.1`; `5.2`, `5.3` N/A)** (`MISSING`: `5.1` Digital QR Ticket)
- [ ] **UC-06 (`UC-06.1`–`UC-06.3`; `6.4` N/A)** (`PARTIAL`: `6.1`, `6.2`; `MISSING`: `6.3`)
