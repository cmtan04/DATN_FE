# Feature Specification: UC-03 Desktop Web Portal Location Discovery, Detail, Availability & Favourites

**Feature Branch**: `003-uc03-portal-location-discovery`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "Triển khai và nghiệm thu nhóm UC-03 (`UC-03.1`–`UC-03.5`: Tìm kiếm & lọc địa điểm, Xem chi tiết địa điểm, Kiểm tra lịch phòng trống theo giờ/đêm, Lưu/bỏ lưu địa điểm yêu thích, Xem danh sách địa điểm yêu thích) cho `fe-datn` theo SRS Tuần 4 §4.3, `docs/usecase-audit.md`, `docs/gap-analysis.md` (`FE-07`, `FE-15`, `FE-16`) và hợp đồng `be-datn` UC-03."

## Clarifications

### Session 2026-12-18

- Q: Trên Desktop Web (`fe-datn`), trải nghiệm kết hợp giữa danh sách địa điểm và bản đồ nên hoạt động như thế nào? → A: Option A — Trang khám phá danh sách hỗ trợ chế độ chia đôi Danh sách + Bản đồ (Split-view trên desktop) bên cạnh dạng lưới và bản đồ, đồng thời trang tìm theo bán kính trên bản đồ dùng chung đầy đủ bộ lọc (từ khóa, loại hình, giá, diện tích, số khách, tiện ích).
- Q: Khi khách vãng lai (chưa đăng nhập) bấm biểu tượng Yêu thích trên thẻ địa điểm hoặc trang chi tiết (`UC-03.4`), giao diện nên phản hồi như thế nào? → A: Option A — Điều hướng trực tiếp sang trang Đăng nhập (lưu URL hiện tại để quay lại sau khi đăng nhập thành công) kèm thông báo ngắn nhắc đăng nhập.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Search and Filter Locations Across List and Map (Priority: P1)

Guests and signed-in customers can discover active, unlocked StayHub locations from Home or the exploration page using Vietnamese accent-insensitive keywords, region shortcuts, location type, guest capacity, price range, area range, multi-select amenities (`ALL` match), sorting, and map radius/split-view, including on mobile/tablet screens via an accessible filter drawer.

**Why this priority**: Search and filtering are the primary customer entry points on Desktop Web; missing amenity filters, unresponsive mobile/tablet filter drawers, unapplied region links, or disconnected map views prevent customers from finding suitable stays.

**Independent Test**: Can be fully tested by navigating from Home region/keyword inputs and exploration filter controls (including amenities, mobile drawer trigger, split-view, and map radius explorer), verifying URL synchronization, filtered results, empty-result guidance, and localized Vietnamese error recovery.

**Acceptance Scenarios**:

1. **Given** a customer entering keywords, region links from Home (`Miền Bắc`, `Miền Trung`, `Miền Nam`), price/area/guest/type filters, sorting, or amenities, **When** filters are applied or changed via URL navigation, **Then** the search bar and filter controls remain synchronized with URL parameters and display matching active, unlocked locations (`ALL` selected amenities).
2. **Given** a customer on a mobile or tablet viewport (`< lg`), **When** the customer opens the filter trigger button, **Then** the filter drawer opens cleanly, lets the customer adjust or clear criteria, and closes upon applying filters.
3. **Given** a customer switching between grid, split-view (List + Map side-by-side on desktop), or map view on the exploration page, or using the dedicated radius map explorer, **When** locations are displayed or filtered, **Then** both exploration and radius map pages apply the full filter set (keyword, guest capacity, type, price, area, amenities, and sort; region filter on list exploration while radius coordinates anchor the map explorer) and keep list cards and map markers synchronized.
4. **Given** valid filters yielding zero locations or a search failure, **When** results load, **Then** empty results show clear guidance to broaden filters and failed requests show a localized Vietnamese error with a `"Thử lại"` action.

---

### User Story 2 - View Complete Location Details, Media, Host & Related Stays (Priority: P1)

Guests and signed-in customers can view complete details for an active, unlocked location—including image and video gallery playback, room quantity, hourly and nightly rates, minimum hours, buffer minutes, amenities, interactive map, host summary card, share link action, and related stays—while missing, paused, or administrator-locked locations display an unavailable state.

**Why this priority**: Customers rely on complete media, transparent hourly/nightly pricing, capacity, and host details before checking availability or reserving.

**Independent Test**: Can be fully tested by opening an active location with both images and videos, relative media paths, and host details, triggering share feedback, viewing related stays, and visiting a paused/locked/non-existent location (`404`).

**Acceptance Scenarios**:

1. **Given** an active unlocked location with images, videos (uppercase or lowercase media types and relative URLs), room quantity, hourly/nightly prices, minimum hours, buffer time, and host information, **When** a customer opens its detail page, **Then** all media render/play properly, pricing and room capacity are shown accurately, and the host summary card displays the host's details.
2. **Given** a customer on the location detail page, **When** the customer clicks the Share button, **Then** the location link is shared or copied with clear confirmation feedback.
3. **Given** an active unlocked location, **When** related locations load, **Then** active unlocked suggestions are displayed and clickable; when the requested location is missing, inactive, or administrator-locked, **Then** the portal displays an unavailable/not-found view with a back-to-discovery action.

---

### User Story 3 - Check Real-Time Room Availability and Cost Estimate (Priority: P1)

On a location's detail page, customers can switch between hourly and nightly rental modes, select valid future dates/times and desired room count, and see real-time remaining rooms alongside server-calculated unit price, duration units, estimated total, and 15% deposit estimate.

**Why this priority**: Real-time availability checks prevent customers from starting doomed reservations and surface transparent pricing and deposit expectations upfront.

**Independent Test**: Can be fully tested on the detail page by running hourly and nightly availability checks with chosen room counts, verifying remaining room counts (including sold-out `0`), server-returned total/deposit estimates, and validation feedback for past/invalid ranges or sub-minimum hourly durations.

**Acceptance Scenarios**:

1. **Given** an active unlocked location and valid future hourly or nightly inputs plus chosen room count (selectable before checking and updated on change), **When** availability is checked, **Then** the portal displays remaining rooms alongside the unit price, duration units, estimated total, and 15% deposit returned by the server.
2. **Given** a valid future window where remaining rooms equal `0`, **When** availability is checked, **Then** the portal clearly indicates sold-out status and prevents proceeding to create a reservation for that window.
3. **Given** a past time/date, inverted range (`end <= start`), hourly duration below `minHours`, or unsupported rental mode, **When** availability is checked, **Then** clear Vietnamese validation/error feedback is displayed.

---

### User Story 4 - Save or Remove Favourite Location (Priority: P2)

Signed-in customers can toggle the favourite heart icon from search cards, map panels, location detail headers, or the favourites page with immediate UI feedback, while unauthenticated visitors are directed to sign in with their current page preserved.

**Why this priority**: Saving preferred stays increases engagement and repeat visits, while guest redirection and error handling prevent silent failures.

**Independent Test**: Can be fully tested by toggling favourite as a signed-in customer across list/detail/favourites (verifying optimistic update and failure rollback/toast) and clicking favourite as an unauthenticated visitor.

**Acceptance Scenarios**:

1. **Given** an authenticated customer, **When** the customer clicks the favourite toggle on an active unlocked location, **Then** the heart state updates immediately across active views and persists on the server.
2. **Given** a location that is already saved (even if later paused or locked), **When** an authenticated customer clicks to unfavourite it, **Then** it is removed cleanly without error; if adding a missing/unavailable location fails (`404`/network error), the UI reverts and shows a clear Vietnamese error toast.
3. **Given** an unauthenticated visitor clicking the favourite toggle, **When** the action runs, **Then** the portal displays a short Vietnamese reminder toast and redirects directly to the Sign-In page (`/signin`) with the current URL preserved as return state.

---

### User Story 5 - View Saved Favourite Locations (Priority: P2)

Signed-in customers can open their saved favourites page (`/user/favorites`) to browse paginated/infinite saved stays, identify any previously saved stay that became inactive or administrator-locked, unfavourite items, recover from load errors in Vietnamese, or jump back to explore when empty.

**Why this priority**: Saved favourites may become unavailable after being bookmarked; surfacing unavailable badges, unfavourite controls, empty-state CTAs, and localized errors ensures a complete, non-dead-end UX.

**Independent Test**: Can be fully tested by visiting `/user/favorites` with mixed active and paused/locked saved locations, with zero saved locations (clicking CTA to `/locations`), and under simulated error (verifying Vietnamese `"Thử lại"` retry).

**Acceptance Scenarios**:

1. **Given** an authenticated customer with saved favourites including active and paused/locked locations, **When** the customer opens `/user/favorites`, **Then** saved items render with unavailable status badges (`"Hiện không khả dụng"`) on inactive/locked locations and remain unfavouritable, while clicking an unavailable card warns the customer in Vietnamese instead of navigating into booking.
2. **Given** an authenticated customer with no saved favourites, **When** the favourites page loads, **Then** an empty state message and a clear CTA button navigating to location discovery (`/locations`) are shown.
3. **Given** an error loading the favourites list, **When** the error view renders, **Then** a localized Vietnamese error message and a `"Thử lại"` retry button are displayed.

---

### Edge Cases

- What happens when a location card on search or favourites has a relative media URL (e.g., `/uploads/...`) or `"VIDEO"` media item? All media URLs are normalized consistently, and both `"IMAGE"`/`"image"` and `"VIDEO"`/`"video"` (and `"image360"`) are handled case-insensitively.
- What happens when a user clicks an unavailable (`isActive = false` or `isLocked = true`) item in their favourites list? The card clearly shows `"Hiện không khả dụng"`, allows clicking the favourite heart to remove it, and warns the user when clicking the card body rather than navigating to an unavailable booking flow.
- What happens when the user switches accounts or logs out while viewing search results or favourites? Cached personal favourite state and user-scoped lists are cleared immediately so another user's saved state never leaks across sessions.
- What happens when URL query parameters contain `region`, `serviceIds`, `guestCount`, or `q`? Navigating via browser back/forward or links from Home keeps filter inputs and search bar synchronized without stale local state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST support complete `UC-03.1` filtering on Desktop Web—including Vietnamese keyword, `region` parameter propagation, location type, guest count, price range, area range, multi-select amenities (`serviceIds` matched as `ALL` on backend), sorting, URL back/forward synchronization, and an accessible mobile/tablet filter drawer (`< lg`)—with desktop split-view (List + Map) alongside grid/map modes on `/locations` and shared full filtering (keyword, guests, type, price, area, amenities, sort) alongside radius search on `/map`.
- **FR-002**: System MUST display complete `UC-03.2` location details—normalizing case-insensitive image/video media and relative URLs, displaying room quantity, hourly/nightly pricing, minimum hours, buffer time, amenities, map, host summary card, share link feedback, and related locations—and MUST render a clear unavailable/not-found screen when a location is missing, inactive, or locked (`404`).
- **FR-003**: System MUST integrate `UC-03.3` real-time hourly and nightly room availability checks supporting selectable `roomCount` (default `1`) before and after checking, displaying remaining rooms, `unitPrice`, `durationUnits`, `estimatedTotal`, and 15% `depositAmount`, disabling reservation when remaining rooms equal `0`, and displaying clear Vietnamese errors for past, inverted, or sub-`minHours` ranges.
- **FR-004**: System MUST handle `UC-03.4` favourite toggling for authenticated customers with optimistic UI sync and Vietnamese error rollback/feedback, and redirect unauthenticated guests directly to `/signin` (preserving the current URL in return state) with a brief Vietnamese prompt.
- **FR-005**: System MUST render `UC-03.5` personal favourites at `/user/favorites`, clearly marking saved locations where `isActive === false` or `isLocked === true` with `"Hiện không khả dụng"` while preserving unfavourite capability and warning on unavailable card clicks, providing a localized `"Thử lại"` error retry state, and displaying an exploration CTA button to `/locations` when empty.
- **FR-006**: System MUST keep all UC-03 UI labels (including accented Vietnamese diacritics across detail, owner card, gallery, amenities, search, and favourites), empty states, and error messages in consistent Vietnamese without raw technical error strings.

### Key Entities

- **Public Location Summary**: Listing item containing identity, name, pricing, area, guest capacity, average rating, favourite flag, active/lock flags, address coordinates, type metadata, and thumbnail media.
- **Location Detail**: Extended public listing including room quantity, hourly/nightly pricing, minimum hours, buffer minutes, active/lock flags, owner profile, ordered media gallery, and active amenities.
- **Amenity Service**: Filterable facility option (identifier, name, icon, active status).
- **Availability Estimate**: Real-time calculation result for a rental window (remaining rooms, booking mode, unit price, duration units, room count, estimated total, deposit amount).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can filter locations by keyword, `region`, price/area/capacity/type, and multiple amenities on both desktop and `< lg` viewports across `/locations` (grid/split/map) and `/map`, with 100% synchronization between URL parameters, filter controls, and displayed list/map results.
- **SC-002**: 100% of location detail views display normalized images/videos, host summary card, room quantity, hourly/nightly pricing rules, accented Vietnamese labels, and share confirmation, and cleanly handle `404` unavailable locations.
- **SC-003**: Hourly and nightly availability checks display remaining rooms, estimated total, and 15% deposit matching backend responses for selected room counts and block sold-out or invalid requests with clear Vietnamese feedback.
- **SC-004**: Favourites page (`/user/favorites`) displays saved unavailable badges (`"Hiện không khả dụng"`), warns on unavailable card clicks while allowing unfavouriting, provides a working empty-state CTA to `/locations`, localizes retry controls (`"Thử lại"`), and redirects guest favourite clicks to `/signin` with return state.

## Assumptions

- `be-datn` UC-03 endpoints (`003-uc03-location-discovery`) are finalized with `Q-01=C` (`ALL` `serviceIds`, `startDate`/`endDate` ignored by list search), `Q-02=B` (saved inactive/locked favourites retained with `isActive`/`isLocked` flags), and `Q-03=A` (`roomCount` default `1`, `unitPrice`, `durationUnits`, `estimatedTotal`, `depositAmount`).
- Guest favourite list access (`UC-03.5`) remains protected at `/user/favorites` alongside backend `401` enforcement.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| Q-01 | GAP | Unified list + map split-view layout on `/locations` vs `/map` radius explorer | Option A: `/locations` supports desktop Split-view (List + Map side-by-side) alongside grid/map modes, and `/map` shares the full filter set (keyword, guests, type, price, area, `serviceIds`, sort) | RESOLVED | User (Clarify `Q-01`) | FR-001, US1, SC-001 |
| Q-02 | GAP | Guest favourite click UX (`redirect /signin` vs modal) | Option A: Redirect directly to `/signin` preserving current URL in `from` state with a short Vietnamese reminder | RESOLVED | User (Clarify `Q-02`) | FR-004, US4, SC-004 |
