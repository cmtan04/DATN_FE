# Implementation Plan: UC-03 Desktop Web Portal Location Discovery, Detail, Availability & Favourites

**Branch**: `003-uc03-portal-location-discovery` | **Date**: 2026-12-18 | **Spec**: [spec.md](file:///d:/DATN/CODE/fe-datn/specs/003-uc03-portal-location-discovery/spec.md)

## Summary

Complete and verify `UC-03.1`–`UC-03.5` in `fe-datn` (`FE-07`, `FE-15`, `FE-16`) aligned with `be-datn` `003-uc03-location-discovery` and Constitution Principles I–V:
1. Extract shared filter types (`LocationQueryFilter`), catalog API (`getAllLocationType`, `getAllServices`), and `LocationFilterDrawer` into `src/shared/` so `/locations` and `/map` share complete filters without cross-module coupling.
2. Add `serviceIds` (`ALL` match), `region` (`north`/`central`/`south`), URL-synced `SearchBar`, working `< lg` drawer trigger, desktop `grid`/`split`/`map` modes on `/locations`, and shared full filters + GPS denial feedback on `/map` (`Q-01=A`).
3. Normalize case-insensitive `"VIDEO"`/`"IMAGE360"` + `resolveMediaUrl` across gallery/map/booking summary, render `LocationOwnerCard` + room `quantity` + accented Vietnamese labels across detail views, wire Share feedback, and render a `404` unavailable screen when missing/inactive/locked.
4. Integrate backend `GET /booking/available-rooms` response (`roomCount` selectable pre/post-check, `unitPrice`, `durationUnits`, `estimatedTotal`, 15% `depositAmount`) in `LocationBookingSummary`.
5. Redirect guest favourite clicks to `/signin` with `from` state (`Q-02=A`), mark saved inactive/locked favourites with `"Hiện không khả dụng"` + click warning on `/user/favorites` while allowing unfavourite, localize `"Thử lại"`, and add `/locations` empty CTA.

## Technical Context

**Language/Version**: TypeScript 6, React 19, Vite 8  
**Primary Dependencies**: Ant Design 6, TanStack Query v5, Zustand v5, Axios, `react-router-dom` 7, Leaflet 1.9 / `react-leaflet` 5  
**Testing**: Vitest (`npm test`) + Playwright (`npm run test:e2e`, plus `LIVE_E2E=1` full-stack against `be-datn` + MySQL 3306)  
**Target Platform**: Desktop & responsive Web Portal (`fe-datn`)  
**Project Type**: Frontend SPA (`src/modules/*`, `src/shared/*`, `e2e/`)  
**Constraints**: Preserve `pages -> module hooks/stores/services -> shared` unidirectional dependencies (no `map` <-> `location` imports); never modify protected `package.json`, `vite.config.ts`, `clean-deprecated.js`, or `.env*`; `npm run lint` + `npm run build` `0` errors.

## Constitution Check

- **Principle I (Feature-Modular Client Architecture)**: PASS — Shared filter drawer, catalog API, and types reside in `src/shared/` (`src/shared/api/locationCatalog.api.ts`, `src/shared/components/LocationFilterDrawer/`, `src/shared/types/location.ts`) so `src/modules/map` and `src/modules/location` depend strictly on `src/shared/`.
- **Principle II (Client Session Scope & Role Guardrails)**: PASS — Guest favourite clicks redirect to `/signin` (`aud="client"` scope), and `ProtectedRoute` guards `/user/favorites`.
- **Principle III (Real-Time Booking & Payment UX Integrity)**: PASS — Seamless `HOURLY`/`NIGHTLY` switching, split-view list + map discovery, and instant optimistic favourite toggling.
- **Principle IV (State Separation, Map Performance & Type Safety)**: PASS — Server data stays in TanStack Query; Leaflet markers remain memoized; `npm run build` + `npm run lint` enforced.
- **Principle V (Pragmatic Verification & Simplicity)**: PASS — Reuses `resolveMediaUrl`, `extractApiErrorMessage`, `LocationOwnerCard`, and `LocationListMap`; adds Vitest + Playwright mocked and live E2E suites.

## Project Structure

### Documentation (this feature)

```text
specs/003-uc03-portal-location-discovery/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/uc03-portal-ui.md
├── checklists/
│   ├── requirements.md
│   └── ui-and-contract.md
└── tasks.md
```

### Source Code (`d:\DATN\CODE\fe-datn`)

```text
src/
├── shared/
│   ├── types/location.ts
│   ├── api/locationCatalog.api.ts
│   └── components/
│       ├── LocationFilterDrawer/
│       │   ├── index.tsx
│       │   ├── style.scss
│       │   └── LocationFilterDrawer.test.tsx
│       └── LocationCard/
│           ├── index.tsx
│           └── LocationCard.test.tsx
├── modules/
│   ├── location/
│   │   ├── api/location.endpoints.ts & location.api.ts
│   │   ├── constants/queryKeys.ts
│   │   ├── utils/filter.ts & filter.test.ts
│   │   ├── hooks/useLocationList.ts, useLocationDetail.ts, useToggleLocationFavourite.ts
│   │   ├── components/
│   │   │   ├── SearchBar/index.tsx
│   │   │   ├── LocationFilterDrawer/index.tsx (thin re-export from @shared)
│   │   │   ├── LocationDetail/Header/index.tsx, LocationDetailGallery/index.tsx, LocationOwnerCard/index.tsx, LocationAmenitiesCard/index.tsx, Tags/index.tsx
│   │   │   ├── LocationBookingSummary/index.tsx (+ .test.tsx)
│   │   │   └── BookingSummary/index.tsx
│   │   └── pages/LocationList/index.tsx & style.scss (+ .test.tsx), LocationDetail/index.tsx (+ .test.tsx)
│   ├── map/
│   │   ├── hooks/useNearbyLocations.ts, useLocationMap.ts, useMapAddressPicker.ts
│   │   ├── components/LocationResultPanel/index.tsx
│   │   └── page/index.tsx & style.scss
│   └── user/
│       └── pages/UserFavoritesPage/index.tsx & UserFavoritesPage.test.tsx
e2e/
├── uc03-location-discovery.spec.ts
└── uc03-location-discovery-live.spec.ts
```

## Complexity Tracking

No constitution violations to justify.
