# Quickstart Verification Guide — UC-03 (`fe-datn`)

**Feature**: `003-uc03-portal-location-discovery` | **Date**: 2026-12-18

## Prerequisites

- Working directory: `d:\DATN\CODE\fe-datn`
- For live full-stack E2E (`LIVE_E2E=1`): local MySQL running on `127.0.0.1:3306` and `be-datn` (`003-uc03-location-discovery`) built/runnable against a disposable test database.

## Verification Commands

1. **ESLint & Production Build**:
   ```powershell
   npm run lint
   if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
   npm run build
   ```
   Expected: `0` ESLint errors/warnings, `tsc -b && vite build` succeeds cleanly.

2. **Unit Tests (Vitest)**:
   ```powershell
   npm test
   ```
   Expected: All Vitest suites pass (including UC-01, UC-02, and UC-03 specs).

3. **Mocked E2E Tests (Playwright)**:
   ```powershell
   npm run test:e2e
   ```
   Expected: `e2e/uc03-location-discovery.spec.ts` and existing mocked specs pass (`live` specs skipped when `LIVE_E2E` is unset).

4. **Live Full-Stack Playwright E2E (`LIVE_E2E=1`)**:
   ```powershell
   $env:LIVE_E2E="1"; npx playwright test e2e/uc03-location-discovery-live.spec.ts
   ```
   Expected: Boots isolated `be-datn` (`003-uc03-location-discovery`) against disposable MySQL schema on `127.0.0.1:3306`, seeds `e2e-*` customer/owner and active/inactive/locked locations + amenities, verifies real browser flows for `UC-03.1`–`UC-03.5` against Vite preview/dev server + `be-datn`, and drops the temporary schema cleanly on teardown.
