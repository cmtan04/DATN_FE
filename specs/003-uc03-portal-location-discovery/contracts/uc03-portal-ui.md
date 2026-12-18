# UI & Integration Contracts — UC-03 Portal Location Discovery (`fe-datn`)

**Feature**: `003-uc03-portal-location-discovery` | **Date**: 2026-12-18

## 1. `UC-03.1`: Search, Filter & Unified Map (`/locations` & `/map`)
- **API**: `GET /locations` + `GET /locations/location-types` + `GET /services`.
- **Shared Layer**: `LocationQueryFilter`, `LocationFilterDrawer`, and `locationCatalog.api.ts` live in `src/shared/` so `/locations` and `/map` share them without cross-module imports.
- **URL Params (`/locations`)**: `q`, `region` (`north` | `central` | `south`), `locationTypeId`, `guestCount`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `serviceIds` (`1,2`), `sortBy`, `sortOrder`, `page`, `limit`.
- **Desktop (`/locations`)**: `Xem trong bản đồ` and `Xem dạng lưới` switch between map and grid. `Chia đôi` toggles the side-by-side view. The sidebar groups region and amenities under `Bộ lọc nâng cao`.
- **Mobile/Tablet (`< lg`)**: Visible `"Bộ lọc"` button opens `LocationFilterDrawer` (`open={isFilterOpen}`); applying filters triggers `onApply` and closes drawer.
- **`/map`**: The map and result list use a two-column desktop layout. The `Bộ lọc` button opens the shared drawer at all widths, with keyword and guest count fields. Applying filters forwards `LocationRadiusSearchParam` to `GET /locations`. The map also displays a Vietnamese notice when geolocation permission is denied.

## 2. `UC-03.2`: Location Detail (`/locations/:id`)
- **API**: `GET /locations/:id`, `GET /locations/:id/related`.
- **UI**:
  - `LocationDetailGallery`: handles `type.trim().toUpperCase() === "VIDEO"` and `"IMAGE360"`, resolves all URLs via `resolveMediaUrl`.
  - `LocationDetailTags` / `LocationDetailHeader`: shows `type.name`, `area`, `maxGuestCount`, `quantity` (`N phòng`), and Share button (`navigator.share` / clipboard copy + `"Đã sao chép liên kết địa điểm!"`).
  - `LocationOwnerCard`: rendered in detail view with host name, avatar (`resolveMediaUrl(owner.avatarUrl)`), and `"Gọi điện"` action for non-owners.
  - `LocationBookingSummary`: displays `hourlyPrice`, `nightlyPrice`, `minHours`, `bufferMinutes`.
  - `404` / unavailable state: renders `<Result status="404" title="Địa điểm hiện không khả dụng" ... />` with `"Quay lại danh sách"`.
  - Consistent accented Vietnamese labels across `LocationDetail`, `LocationOwnerCard`, `LocationDetailGallery`, and `LocationAmenitiesCard`.

## 3. `UC-03.3`: Availability Check & Cost Breakdown
- **API**: `GET /booking/available-rooms` with `{ locationId, bookingType, startDate/endDate | startTime/endTime, roomCount }`.
- **UI (`LocationBookingSummary`)**: Displays selectable `roomCount` input (default `1`) before and after checking, re-queries `getAvailableRoomsDetail` on `roomCount` change after initial check, renders backend `availableRooms`, `unitPrice`, `durationUnits`, `estimatedTotal`, and 15% `depositAmount`, disables `"Đặt ngay"` when `availableRooms === 0`, and surfaces extracted Vietnamese errors via `extractApiErrorMessage`.

## 4. `UC-03.4` & `UC-03.5`: Favourites Toggle & List (`/user/favorites`)
- **Guest Click (`UC-03.4`)**: Shows Vietnamese login prompt toast and navigates directly to `/signin` with `{ state: { from: currentUrl } }` (`Q-02=A`).
- **Authenticated Toggle**: Optimistically updates `detail`, `featuredLocations`, `newLocations`, `LOCATION_QUERY_KEYS.list` (`["locations", "list", ...]`), and `LOCATION_QUERY_KEYS.map` (`["locations", "map", ...]`); on failure reverts/resyncs and shows extracted Vietnamese error message.
- **Favourites Page (`/user/favorites`)**:
  - Displays `<Tag color="error">Hiện không khả dụng</Tag>` on cards where `isActive === false || isLocked === true` while keeping the heart toggle enabled; clicking the card body of an unavailable favourite triggers a Vietnamese warning toast instead of navigating to booking.
  - Empty state includes `"Khám phá địa điểm"` button navigating to `/locations`.
  - Error state renders Vietnamese message and `"Thử lại"` button.
