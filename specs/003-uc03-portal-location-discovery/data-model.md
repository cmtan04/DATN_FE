# Data Model & Client Types — UC-03 Portal Location Discovery (`fe-datn`)

**Feature**: `003-uc03-portal-location-discovery` | **Date**: 2026-12-18

## 1. Shared Types (`src/shared/types/location.ts`)

| Type / Interface | Field & Type | Notes |
| :--- | :--- | :--- |
| `GetLocationsQuery` | `serviceIds?: number[]`, `region?: "north" \| "central" \| "south"` | `serviceIds` serialized comma-separated (`1,2`); `region` mapped to regional coords + `radiusKm: 100` when explicit `lat`/`lng` omitted |
| `LocationOwner` | `id: number`, `fullName: string \| null`, `phoneNumber: string \| null`, `avatarUrl?: string \| null` | Returned inside `LocationDetail.owner` |
| `LocationListItem` | `isActive?: boolean`, `isLocked?: boolean` | Always `true`/`false` on public search; reflects real DB state on `isFavourite=true` |
| `LocationDetail` | `quantity?: number`, `hourlyPrice?: number \| null`, `nightlyPrice?: number \| null`, `minHours?: number`, `bufferMinutes?: number`, `isActive?: boolean`, `isLocked?: boolean`, `owner: LocationOwner \| null` | Aligned with `be-datn` `GET /locations/:id` |
| `ServiceCatalogItem` | `id: number`, `name: string`, `icon?: string \| null`, `isActive?: boolean` | Retrieved from `GET /services`; client keeps active items (`isActive !== false`) |
| `GetAvailableRoomsRequest` | `locationId: number`, `bookingType?: BookingType`, `startDate?: string \| Date`, `endDate?: string \| Date`, `startTime?: string \| Date`, `endTime?: string \| Date`, `roomCount?: number` | `roomCount` defaults to `1` on backend |
| `GetAvailableRoomsResponse` | `availableRooms: number`, `bookingType: BookingType`, `unitPrice: number`, `durationUnits: number`, `roomCount: number`, `estimatedTotal: number`, `depositAmount: number` | Aligned with `be-datn` `Q-03=A` |
| `LocationRadiusSearchParam` | `lat: number`, `lng: number`, `radiusKm: number`, `page?: number`, `limit?: number`, `keyword?: string`, `locationTypeId?: number`, `guestCount?: number`, `minPrice?: number`, `maxPrice?: number`, `minArea?: number`, `maxArea?: number`, `serviceIds?: number[]`, `sortBy?: LocationSortBy`, `sortOrder?: LocationSortOrder` | Enables `/map` to share full filters with `/locations` via `@shared` |
| `LocationQueryFilter` | `searchValue?: string`, `region?: "north" \| "central" \| "south"`, `locationTypeId?: number`, `guestCount?: number`, `minPrice?: number`, `maxPrice?: number`, `minArea?: number`, `maxArea?: number`, `serviceIds?: number[]`, `sortBy?: string`, `sortOrder?: "ASC" \| "DESC"`, `page?: number`, `limit?: number`, `isFavourite?: boolean` | Shared filter contract in `src/shared/types/location.ts` |

## 2. Filter & URL Serialization (`src/modules/location/utils/filter.ts`)

- `parseFilterFromURL(searchParams)`: parses `q`, `region` (`north` | `central` | `south`), `locationTypeId`, `guestCount`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `serviceIds` (comma-separated positive unique ints), `sortBy`, `sortOrder`, `page`, `limit`.
- `buildURLFromFilter(filter)`: serializes active filters back into clean `URLSearchParams` (omitting default `page=1` and `limit=6`).
