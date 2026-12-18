# Research & Technical Decisions — UC-03 Portal Location Discovery (`fe-datn`)

**Feature**: `003-uc03-portal-location-discovery` | **Date**: 2026-12-18

## 1. Shared Catalog API & Filter Drawer Placement (Constitution Principle I)
- **Decision**: Place shared location catalog types (`LocationQueryFilter`), catalog API calls (`getAllLocationType`, `getAllServices`), `LOCATION_CATALOG_QUERY_KEYS`, and the reusable `LocationFilterDrawer` component inside `src/shared/` (`src/shared/types/location.ts`, `src/shared/api/locationCatalog.api.ts`, `src/shared/components/LocationFilterDrawer/`). Re-export `LocationQueryFilter` / `getAllLocationType` / `getAllServices` / `LocationFilterDrawer` from `src/modules/location/` for compatibility. Both `src/modules/location` and `src/modules/map` import the shared filter drawer and types strictly from `@shared/*`, eliminating cross-module coupling.
- **Rationale**: Enforces Constitution Principle I (`pages -> module hooks/stores/services -> shared`; zero coupling between `map` and `location`).

## 2. Amenity Catalog (`GET /services`) & `serviceIds` (`ALL` Match)
- **Decision**: Fetch `GET /services` via `getAllServices()` in `src/shared/api/locationCatalog.api.ts`, retaining only items where `isActive !== false`. Serialize `serviceIds` as comma-separated deduplicated positive integers (`serviceIds: ids.join(",")`) in `toLocationQueryParams` and URL query params via `buildURLFromFilter`/`parseFilterFromURL`.
- **Rationale**: Matches `be-datn` `GetLocationsQueryDto.serviceIds` (`?serviceIds=1,2`) and `Q-01=C` (`ALL`-match filtering on backend).

## 3. Unified List + Split-View + Map & Responsive Drawer (`Q-01=A`)
- **Decision**:
  - In `LocationList` (`/locations`), support three desktop view modes: `"grid"` (`Lưới`), `"split"` (`Chia đôi`), and `"map"` (`Bản đồ`). On `< lg`, hide the desktop sidebar `<Col xs={0} lg={7}>`, collapse `"split"` safely to `"grid"`, and show a `"Bộ lọc"` button opening `LocationFilterDrawer` (`open={isFilterOpen}`).
  - In `LocationFilterDrawer`, accept `showRegion?: boolean` (true on `/locations`) and `showSearchFields?: boolean` (true on `/map` to provide `keyword` & `guestCount` inputs alongside `locationTypeId`, `serviceIds`, `priceRange`, `areaRange`, and `sort`), plus `"Xóa bộ lọc"` / `"Đặt lại"` and `"Áp dụng"`.
  - In `SearchBar`, sync `query` and `guests` with `searchParams` via `useEffect` (plus `allowClear`) so Home links (`?region=...`, `?q=...`) and browser back/forward stay synchronized.
  - Map `region` (`north` -> Hà Nội `21.0285, 105.8542`, `central` -> Đà Nẵng `16.0544, 108.2022`, `south` -> TP.HCM `10.7769, 106.7009` with `radiusKm: 100`) inside shared `toLocationQueryParams` when explicit `lat`/`lng` are absent.
  - On `/map` (`LocationMap`), hide `region` (`showRegion={false}` because map coordinates anchor the radius search) and enable `showSearchFields={true}`, forwarding the full filter set (`keyword`, `locationTypeId`, `guestCount`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `serviceIds`, `sortBy`, `sortOrder`) into `useLocationMap` -> `useNearbyLocations` -> `getLocationsNearCoordinates`. Surface a clear Vietnamese alert/message when browser GPS permission is denied.
- **Rationale**: Satisfies `Q-01=A`, `FE-07`, and Constitution I, III, IV.

## 4. Location Detail Media Normalization, Owner Card, Pricing, Share & Vietnamese Polish (`UC-03.2`)
- **Decision**:
  - Normalize `media.type.trim().toUpperCase()` in `LocationDetailGallery` so `"VIDEO"`, `"video"`, `"IMAGE360"` render properly, and resolve every media URL through `resolveMediaUrl` across `LocationDetailGallery`, `BookingSummary`, and `LocationResultPanel`.
  - Render `LocationOwnerCard` (showing `owner.avatarUrl` via `resolveMediaUrl`) inside `LocationDetailView`, display `quantity` in `LocationDetailTags`, and ensure `LocationDetail`, `LocationOwnerCard`, `LocationDetailGallery`, and `LocationAmenitiesCard` use proper accented Vietnamese diacritics (`FR-006`).
  - Wire `LocationDetailHeader` Share button (`navigator.share` fallback to `navigator.clipboard.writeText(window.location.href)` + `message.success("Đã sao chép liên kết địa điểm!")`).
  - Detect `404` Axios errors in `useLocationDetail` (`isNotFound`) and render `<Result status="404" title="Địa điểm hiện không khả dụng" ... />`.

## 5. Availability Check & Cost Breakdown Sync (`UC-03.3`)
- **Decision**: Add `getAvailableRoomsDetail(params)` returning `{ availableRooms, bookingType, unitPrice, durationUnits, roomCount, estimatedTotal, depositAmount }`. Render the room count `InputNumber` (`min={1}`, `max={location.quantity ?? undefined}` before check or `availableRooms` when checked) directly in `LocationBookingSummary` so customers choose `roomCount` before checking availability, and automatically re-fetch `getAvailableRoomsDetail` when `rooms` changes after an availability check so `unitPrice`, `durationUnits`, `estimatedTotal`, and 15% `depositAmount` always come directly from the backend. Disable `"Đặt ngay"` when `availableRooms === 0` and extract errors via `extractApiErrorMessage`.

## 6. Guest Redirect on Favourite Toggle & Unavailable Favourites (`/user/favorites`, `Q-02=A`)
- **Decision**:
  - In `useToggleLocationFavourite`: when `!isAuthenticated`, show `message.info("Vui lòng đăng nhập để thêm địa điểm vào danh sách yêu thích!")` and navigate directly to `ROUTER_PATH.SIGNIN` with `{ state: { from: `${location.pathname}${location.search}` } }`. On success/settle, update `detail`, `featuredLocations`, `newLocations`, `LOCATION_QUERY_KEYS.list` (`["locations", "list", ...]`, which also backs `useUserFavoritesList`), and `LOCATION_QUERY_KEYS.map` (`["locations", "map", ...]`), and extract mutation errors via `extractApiErrorMessage`.
  - In `LocationCard`: display `<Tag color="error">Hiện không khả dụng</Tag>` when `location.isActive === false || location.isLocked === true`, keeping the heart button enabled for unfavouriting; when `onClick` is invoked on an unavailable card (e.g., in `/user/favorites`), `UserFavoritesPage` displays `message.warning("Địa điểm này hiện không khả dụng. Bạn có thể bỏ lưu khỏi danh sách yêu thích.")` instead of navigating into an unavailable booking flow.
  - In `UserFavoritesPage` (`/user/favorites`): replace `"Try again"` with `"Thử lại"`, and render a `"Khám phá địa điểm"` CTA button navigating to `ROUTER_PATH.LOCATIONS` when `favorites.length === 0`.
