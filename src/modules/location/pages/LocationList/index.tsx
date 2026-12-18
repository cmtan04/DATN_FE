import {
  AppstoreOutlined,
  ColumnWidthOutlined,
  EnvironmentOutlined,
  FilterOutlined,
} from "@ant-design/icons";
import { Button, Col, Grid, Row } from "antd";
import { isAxiosError } from "axios";
import { useEffect, useRef, useState } from "react";
import { LocationCard } from "@shared/components/LocationCard";
import { LocationFilterDrawer } from "@shared/components/LocationFilterDrawer";
import { LocationListMap } from "../../components/LocationListMap";
import { useLocationList } from "../../hooks/useLocationList";
import { useLocationMapLocations } from "../../hooks/useLocationMapLocations";

import { SearchBar } from "../../components/SearchBar";
import "./style.scss";

type LocationViewMode = "grid" | "split" | "map";

const DEFAULT_MESSAGE = "Đã có lỗi xảy ra. Vui lòng thử lại.";

export const LocationList = () => {
  const {
    locations,
    total,
    isEmpty,
    isLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    error,
    refetch,
    filter,
    handleFilterApply,
    openLocationDetail,
  } = useLocationList();

  const screens = Grid.useBreakpoint();
  const isDesktop = Boolean(screens.lg);
  const [viewMode, setViewMode] = useState<LocationViewMode>("grid");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const effectiveViewMode: LocationViewMode =
    !isDesktop && viewMode === "split" ? "grid" : viewMode;

  const errorMessage = isAxiosError(error)
    ? ((error.response?.data as { message?: string } | undefined)?.message ??
      DEFAULT_MESSAGE)
    : DEFAULT_MESSAGE;

  const shouldFetchMapLocations =
    (effectiveViewMode === "map" || effectiveViewMode === "split") &&
    total > locations.length;

  const { data: mapLocationData, isFetching: isFetchingMapLocations } =
    useLocationMapLocations(filter, total, shouldFetchMapLocations);
  const mapLocations = mapLocationData?.data ?? locations;

  const handleMapOpenDetail = (id: string | number) => {
    openLocationDetail(id);
  };

  useEffect(() => {
    if (effectiveViewMode === "map" || !hasNextPage || isFetchingNextPage) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          void fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [effectiveViewMode, fetchNextPage, hasNextPage, isFetchingNextPage]);

  const renderCards = (isSplit: boolean) => (
    <Row gutter={[24, 24]}>
      {locations.map((locationItem) => (
        <Col
          xs={24}
          sm={isSplit ? 24 : 12}
          md={isSplit ? 12 : 8}
          key={locationItem.id}
        >
          <LocationCard location={locationItem} onClick={openLocationDetail} />
        </Col>
      ))}
    </Row>
  );

  const renderContent = () => {
    if (isLoading) {
      return (
        <Row gutter={[24, 24]}>
          {Array.from({ length: 8 }, (_, index) => (
            <Col
              xs={24}
              sm={effectiveViewMode !== "map" ? 12 : 24}
              md={effectiveViewMode !== "map" ? 8 : 24}
              xl={effectiveViewMode !== "map" ? 6 : 24}
              key={index}
            >
              <div className="location-page__card-skeleton" />
            </Col>
          ))}
        </Row>
      );
    }

    if (isError) {
      return (
        <div className="location-page__state">
          <p className="location-page__state-title">
            Không thể tải danh sách địa điểm
          </p>
          <p>{errorMessage}</p>
          <Button onClick={() => void refetch()}>Thử lại</Button>
        </div>
      );
    }

    if (isEmpty) {
      return (
        <div className="location-page__state">
          <p className="location-page__state-title">
            Không tìm thấy địa điểm nào phù hợp
          </p>
          <p>Hãy thử thay đổi từ khóa tìm kiếm hoặc bộ lọc.</p>
        </div>
      );
    }

    return (
      <>
        {effectiveViewMode === "map" ? (
          <>
            {isFetchingMapLocations && (
              <p className="location-page__status">
                Đang cập nhật dữ liệu bản đồ...
              </p>
            )}
            <LocationListMap
              locations={mapLocations}
              onOpenDetail={handleMapOpenDetail}
            />
          </>
        ) : effectiveViewMode === "split" ? (
          <div className="location-page__split">
            <div className="location-page__split-list">{renderCards(true)}</div>
            <div className="location-page__split-map">
              {isFetchingMapLocations && (
                <p className="location-page__status">
                  Đang cập nhật dữ liệu bản đồ...
                </p>
              )}
              <LocationListMap
                locations={mapLocations}
                onOpenDetail={handleMapOpenDetail}
              />
            </div>
          </div>
        ) : (
          renderCards(false)
        )}

        {effectiveViewMode !== "map" && (
          <div ref={loadMoreRef} className="location-page__load-more">
            {isFetchingNextPage && <span>Đang tải thêm kết quả...</span>}
          </div>
        )}
      </>
    );
  };

  return (
    <main className="location-page">
      <SearchBar />

      <section className="location-page__list">
        <Row gutter={[24, 24]}>
          {isDesktop ? (
            <Col lg={8}>
              <LocationFilterDrawer
                open={false}
                onClose={() => undefined}
                initialFilter={filter}
                onApply={handleFilterApply}
                collapseAdvancedFilters
              />
            </Col>
          ) : (
            <LocationFilterDrawer
              open={isFilterOpen}
              onClose={() => setIsFilterOpen(false)}
              initialFilter={filter}
              onApply={handleFilterApply}
            />
          )}

          <Col xs={24} lg={16}>
            <div className="location-page__toolbar">
              <h2>Tổng số địa điểm: {total}</h2>

              <div className="location-page__actions">
                {!isDesktop && (
                  <Button
                    icon={<FilterOutlined />}
                    onClick={() => setIsFilterOpen(true)}
                    size="small"
                  >
                    Bộ lọc
                  </Button>
                )}

                {isDesktop && (
                  <Button
                    type={effectiveViewMode === "split" ? "primary" : "default"}
                    aria-pressed={effectiveViewMode === "split"}
                    icon={<ColumnWidthOutlined aria-hidden="true" />}
                    onClick={() =>
                      setViewMode(effectiveViewMode === "split" ? "grid" : "split")
                    }
                    size="small"
                  >
                    Chia đôi
                  </Button>
                )}
                <Button
                  type={effectiveViewMode === "map" ? "primary" : "default"}
                  icon={
                    effectiveViewMode === "map" ? (
                      <AppstoreOutlined aria-hidden="true" />
                    ) : (
                      <EnvironmentOutlined aria-hidden="true" />
                    )
                  }
                  onClick={() =>
                    setViewMode(effectiveViewMode === "map" ? "grid" : "map")
                  }
                  size="small"
                >
                  {effectiveViewMode === "map"
                    ? "Xem dạng lưới"
                    : "Xem trong bản đồ"}
                </Button>
              </div>
            </div>
            {isFetching && !isLoading && !isFetchingNextPage && (
              <p className="location-page__status">
                Đang cập nhật danh sách...
              </p>
            )}
            <div className="location-page__content">{renderContent()}</div>
          </Col>
        </Row>
      </section>
    </main>
  );
};
