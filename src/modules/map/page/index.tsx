import { FilterOutlined } from "@ant-design/icons";
import { Alert, Button, Grid, Slider } from "antd";
import { LocationFilterDrawer } from "@shared/components/LocationFilterDrawer";
import {
  LocationMapCanvas,
  LocationMapSearch,
  LocationResultPanel,
} from "../components";
import { MAX_RADIUS_KM, MIN_RADIUS_KM, RADIUS_STEP_KM } from "../constants";
import { useLocationMap } from "../hooks/useLocationMap";
import { formatRadius } from "../utils/locationMap";
import "./style.scss";

export const LocationMap = () => {
  const screens = Grid.useBreakpoint();
  const isDesktop = Boolean(screens.lg);

  const {
    searchState,
    locationNotice,
    center,
    radiusKm,
    sliderRadiusKm,
    setSliderRadiusKm,
    setRadiusKm,
    filter,
    isFilterOpen,
    setIsFilterOpen,
    handleFilterApply,
    activePopupLocationId,
    setActivePopupLocationId,
    hoveredLocationId,
    locations,
    total,
    isLoading,
    isFetching,
    isError,
    isNetworkError,
    errorMessage,
    resolveCoordinates,
    refetch,
    handleOpenDetail,
    handlePopupClose,
    handleHover,
    handleHoverEnd,
  } = useLocationMap();

  return (
    <main className="location-map">
      <div className="location-map__header">
        <div>
          <h1 className="location-map__title">Tìm phòng gần bạn</h1>
          <p className="location-map__subtitle">
            Chọn một địa điểm trên bản đồ hoặc nhập địa chỉ để tìm kiếm các
            phòng gần đó.
          </p>
        </div>

        {!isDesktop && (
          <Button
            icon={<FilterOutlined />}
            onClick={() => setIsFilterOpen(true)}
          >
            Bộ lọc
          </Button>
        )}
      </div>

      {locationNotice && (
        <Alert
          type="info"
          showIcon
          message={locationNotice}
          className="location-map__notice"
        />
      )}

      <div className="location-map__layout">
        {isDesktop ? (
          <div className="location-map__filter-col">
            <LocationFilterDrawer
              open={false}
              onClose={() => undefined}
              initialFilter={filter}
              onApply={handleFilterApply}
              showRegion={false}
              showSearchFields
            />
          </div>
        ) : (
          <LocationFilterDrawer
            open={isFilterOpen}
            onClose={() => setIsFilterOpen(false)}
            initialFilter={filter}
            onApply={handleFilterApply}
            showRegion={false}
            showSearchFields
          />
        )}

        <div className="location-map__map-wrap">
          {searchState && <LocationMapSearch searchState={searchState} />}

          <LocationMapCanvas
            center={center}
            radiusKm={radiusKm}
            visualRadiusKm={sliderRadiusKm}
            locations={locations}
            activePopupLocationId={activePopupLocationId}
            hoveredLocationId={hoveredLocationId}
            isDropdownOpen={searchState?.isDropdownOpen ?? false}
            onCoordinateSelect={(value) => {
              void resolveCoordinates(value);
            }}
            onOpenDetail={handleOpenDetail}
            onPopupOpen={setActivePopupLocationId}
            onPopupClose={handlePopupClose}
            onHover={handleHover}
            onHoverEnd={handleHoverEnd}
          />
        </div>
        <div>
          <div className="location-map__radius">
            <div className="location-map__radius-head">
              <span className="location-map__radius-label">
                Bán kính tìm kiếm
              </span>
              <strong className="location-map__radius-value">
                {formatRadius(sliderRadiusKm)}
              </strong>
            </div>
            <Slider
              min={MIN_RADIUS_KM}
              max={MAX_RADIUS_KM}
              step={RADIUS_STEP_KM}
              value={sliderRadiusKm}
              tooltip={{ formatter: (value) => formatRadius(value ?? 0) }}
              onChange={(value) => setSliderRadiusKm(value)}
              onChangeComplete={(value) => setRadiusKm(value)}
            />
          </div>

          <LocationResultPanel
            locations={locations}
            center={center}
            radiusKm={radiusKm}
            total={total}
            isLoading={isLoading}
            isFetching={isFetching}
            isError={isError}
            isNetworkError={isNetworkError}
            errorMessage={errorMessage}
            hoveredLocationId={hoveredLocationId}
            onRetry={() => void refetch()}
            onOpenDetail={(location) => setActivePopupLocationId(location.id)}
            onHover={handleHover}
            onHoverEnd={handleHoverEnd}
          />
        </div>
      </div>
    </main>
  );
};
