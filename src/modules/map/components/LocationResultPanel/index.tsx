import {
  EnvironmentOutlined,
  StarFilled,
} from "@ant-design/icons";
import { Button, Empty, Result, Tag } from "antd";
import type { LocationListItem } from "@shared/types/location";
import { isPricedByHour } from "@shared/utils/price";
import { resolveMediaUrl } from "@shared/utils/media";
import {
  calculateDistanceKm,
  formatDistance,
  formatLocationMapPrice,
  formatRadius,
  parseCoordinate,
} from "../../utils/locationMap";
import { SkeletonItem } from "./SkeletonItem";
import "./style.scss";

type LocationId = LocationListItem["id"];

interface LocationResultPanelProps {
  locations: LocationListItem[];
  center: [number, number];
  radiusKm: number;
  total: number;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  isNetworkError: boolean;
  errorMessage: string;
  hoveredLocationId: LocationId | null;
  onRetry: () => void;
  onOpenDetail: (location: LocationListItem) => void;
  onHover: (id: LocationId) => void;
  onHoverEnd: () => void;
}

const SKELETON_COUNT = 4;

const getItemDistance = (
  location: LocationListItem,
  center: [number, number],
): string | null => {
  const lat = parseCoordinate(location.address?.lat);
  const lng = parseCoordinate(location.address?.lng);

  if (lat === undefined || lng === undefined) {
    return null;
  }

  const distanceKm = calculateDistanceKm(center[0], center[1], lat, lng);

  return formatDistance(distanceKm);
};

export const LocationResultPanel = ({
  locations,
  center,
  radiusKm,
  total,
  isLoading,
  isFetching,
  isError,
  isNetworkError,
  errorMessage,
  hoveredLocationId,
  onRetry,
  onOpenDetail,
  onHover,
  onHoverEnd,
}: LocationResultPanelProps) => (
  <aside className="location-result-panel">
    <div className="location-result-panel__head">
      <h2>Kết quả tìm kiếm</h2>
      <span>
        {isFetching && !isLoading ? "Đang cập nhật..." : `${total} phòng`}
      </span>
    </div>

    {isLoading && (
      <div className="location-result-panel__skeleton-list">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <SkeletonItem key={index} />
        ))}
      </div>
    )}

    {isError && (
      <Result
        status={isNetworkError ? "warning" : "error"}
        title={isNetworkError ? "Không thể kết nối" : "Đã có lỗi xảy ra"}
        subTitle={
          isNetworkError
            ? "Vui lòng kiểm tra kết nối mạng và thử lại."
            : errorMessage
        }
        extra={
          <Button type="primary" onClick={onRetry}>
            Thử lại
          </Button>
        }
        className="location-result-panel__result-state"
      />
    )}

    {!isLoading && !isError && locations.length === 0 && (
      <Empty
        description={
          <span>
            Không có phòng nào trong bán kính {formatRadius(radiusKm)}.
            <br />
            Thử mở rộng bán kính tìm kiếm hoặc chọn một vị trí khác trên bản đồ.
          </span>
        }
        className="location-result-panel__empty-state"
      />
    )}

    {!isLoading &&
      !isError &&
      locations.map((location) => {
        const image = location.thumbnailMedia?.url
          ? resolveMediaUrl(location.thumbnailMedia.url)
          : undefined;
        const isActive = hoveredLocationId === location.id;
        const distance = getItemDistance(location, center);
        const rating = location.averageRating ?? 0;

        return (
          <button
            key={location.id}
            type="button"
            className={`location-result-panel__item${isActive ? " location-result-panel__item--active" : ""}`}
            onClick={() => onOpenDetail(location)}
            onMouseEnter={() => onHover(location.id)}
            onMouseLeave={() => onHoverEnd()}
          >
            {image && <img src={image} alt="" />}
            <span className="location-result-panel__item-body">
              <strong>{location.name}</strong>
              <span>{location.address?.fullAddress}</span>

              <span className="location-result-panel__item-tags">
                {rating > 0 && (
                  <Tag
                    icon={<StarFilled />}
                    className="location-result-panel__item-rating"
                  >
                    {Number(rating).toFixed(1)}
                    {(location.reviewCount ?? 0) > 0 &&
                      ` (${location.reviewCount} đánh giá)`}
                  </Tag>
                )}
                {location.type?.name && (
                  <Tag className="location-result-panel__item-type">
                    {location.type.name}
                  </Tag>
                )}
                {distance && (
                  <Tag
                    icon={<EnvironmentOutlined />}
                    className="location-result-panel__item-distance"
                  >
                    {distance}
                  </Tag>
                )}
              </span>

              <span className="location-result-panel__item-footer">
                {formatLocationMapPrice(
                  location.price,
                  isPricedByHour(location.priceUnit) ? "giờ" : "đêm",
                )}
              </span>
            </span>
          </button>
        );
      })}
  </aside>
);
