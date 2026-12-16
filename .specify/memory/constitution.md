# StayHub Desktop Web Portal (fe-datn) Constitution

## Core Principles

### I. Feature-Modular Client Architecture

All portal code MUST reside under `src/app`, `src/modules/{auth,home,location,map,payment,support,user}`, and `src/shared` with unidirectional dependencies (`pages/routes -> module hooks/stores/services -> shared`). Modules MUST encapsulate their domain API calls, hooks, and components without cross-module coupling.

### II. Client Session Scope & Role Guardrails

Desktop Web Portal MUST authenticate strictly within the `aud = "client"` token scope and MUST reject `Admin` accounts. It MUST support both `Customer` and `Owner`-as-booker flows while clearly surfacing backend anti-self-booking and anti-self-review rejections. Token refresh and logout cleanup MUST be centralized in the shared API client.

### III. Real-Time Booking & Payment UX Integrity

Search and booking flows MUST support seamless switching between `HOURLY` and `NIGHTLY` availability checks, split-view list + map discovery, and instant favourite toggling. Checkout views MUST display a synchronized 10-minute hold-slot countdown alongside VietQR payment, react in real time to SSE payment/notification events, render digital QR tickets for confirmed bookings, and collect required bank details for refund-eligible cancellations.

### IV. State Separation, Map Performance & Type Safety

Server state MUST be managed with TanStack Query v5 while ephemeral UI/session state uses Zustand v5; server data MUST NOT be mirrored redundantly in Zustand. Interactive Leaflet/`react-leaflet` views MUST remain responsive without unnecessary re-renders. TypeScript build (`npm run build`, running `clean-deprecated.js` + `tsc -b && vite build`) and `npm run lint` MUST pass with zero errors.

### V. Pragmatic Verification & Simplicity

Changes MUST follow YAGNI, reuse existing `src/shared` components and utilities, and avoid superfluous dependencies. Critical user journeys (auth/OTP, search/filter, hourly/nightly booking, VietQR checkout/SSE, QR ticket, review) MUST be verified with `npm run build`, `npm run lint`, and targeted Playwright E2E tests (`npm run test:e2e`).

## Technical Constraints & Architecture

- **Core Stack**: React 19, Vite 8, TypeScript 6, Ant Design 6, `@ant-design/icons`, `react-router-dom` 7, `@tanstack/react-query` 5, Zustand 5, Axios, Sass.
- **Maps, QR & Media**: Leaflet 1.9, `react-leaflet` 5, `qrcode.react` 4, `lottie-react` 2.
- **Quality & Testing**: ESLint 10, Playwright (`@playwright/test`), `clean-deprecated.js` pre-hooks.

## Development Workflow & Quality Gates

- Feature work MUST follow `.agents/rules/speckit_flow_routing.md`, keeping Spec Kit artifacts in `specs/<###-feature-name>/` and documentation/gap analyses in `docs/`.
- Direct commits to `main`, `master`, `dev`, or `develop` and unapproved `git push` commands are prohibited; work MUST stay on isolated feature branches.
- Protected configuration and build files (`package.json`, `vite.config.ts`, `vercel.json`, `clean-deprecated.js`, `.env*`, `.gitignore`) MUST NOT be modified without explicit approval.

## Governance

This constitution supersedes ad-hoc conventions in `fe-datn`. Amendments require updating `.specify/memory/constitution.md` using semantic versioning (`MAJOR` for incompatible principle removals/redefinitions, `MINOR` for added principles/sections, `PATCH` for clarifications) and validating compliance on active Spec Kit artifacts.

**Version**: 1.0.0 | **Ratified**: 2026-12-16 | **Last Amended**: 2026-12-16
