import {
  HeartFilled,
  HeartOutlined,
  StarFilled,
  TeamOutlined,
} from "@ant-design/icons";
import { Button, Card, Tag, Tooltip, Typography } from "antd";
import type { LocationListItem } from "@shared/types/location";
import { isPricedByHour } from "@shared/utils/price";
import { resolveMediaUrl } from "@shared/utils/media";
import { useToggleLocationFavourite } from "@/modules/location/hooks/useToggleLocationFavourite";
import "./styles.scss";

export interface LocationCardProps {
  location: LocationListItem;
  onClick?: (id: string | number) => void;
  onViewDetail?: (id: string | number) => void;
}
const { Text } = Typography;

const DEFAULT_ADDRESS = "Chưa cập nhật địa chỉ";
const DEFAULT_TYPE = "Chưa phân loại";

export const LocationCard = ({
  location,
  onClick,
  onViewDetail,
}: LocationCardProps) => {
  const { liked, isTogglingFavourite, handleToggleFavourite } =
    useToggleLocationFavourite(location.id, location.isFavourite);

  const isUnavailable =
    location.isActive === false || location.isLocked === true;
  const title = location.name;
  const address = location.address?.fullAddress ?? DEFAULT_ADDRESS;
  const areaLabel = `${location.area} m²`;
  const typeLabel = location.type?.name ?? DEFAULT_TYPE;
  const imageUrl = location.thumbnailMedia?.url
    ? resolveMediaUrl(location.thumbnailMedia.url)
    : undefined;
  const rating = location.averageRating ?? 0;
  const reviewCount = location.reviewCount ?? 0;
  const ratingLabel =
    rating > 0
      ? `${Number(rating).toFixed(1)}${reviewCount > 0 ? ` (${reviewCount} đánh giá)` : ""}`
      : "Chưa có đánh giá";
  const maxGuestCount = Number(location.maxGuestCount);
  const shouldShowMaxGuestCount =
    Number.isFinite(maxGuestCount) && maxGuestCount > 0;

  const handleViewDetail = () => {
    if (onClick) {
      onClick(location.id);
      return;
    }

    onViewDetail?.(location.id);
  };

  return (
    <Card
      hoverable
      className={`location-card${isUnavailable ? " location-card--unavailable" : ""}`}
      cover={
        <div className="location-card__media">
          {imageUrl ? (
            <img src={imageUrl} alt={title} loading="lazy" />
          ) : (
            <div className="location-card__media-fallback" />
          )}
          <Button
            className="location-card__favorite"
            type="default"
            shape="circle"
            aria-label={liked ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
            icon={
              liked ? (
                <HeartFilled className="location-card__favorite-icon" />
              ) : (
                <HeartOutlined />
              )
            }
            loading={isTogglingFavourite}
            disabled={isTogglingFavourite}
            onClick={handleToggleFavourite}
          />
          {isUnavailable && (
            <Tag color="error" className="location-card__status">
              Hiện không khả dụng
            </Tag>
          )}
          <Tag className="location-card__type">{typeLabel}</Tag>
        </div>
      }
      onClick={handleViewDetail}
    >
      <div className="location-card__body">
        <div className="location-card__main">
          <div className="location-card__copy">
            <Tooltip title={title}>
              <Typography.Title level={3} className="location-card__title">
                {title}
              </Typography.Title>
            </Tooltip>
            <Tooltip title={address}>
              <Typography.Paragraph className="location-card__address">
                {address}
              </Typography.Paragraph>
            </Tooltip>
          </div>

          <div className="location-card__meta">
            <Tag icon={rating > 0 ? <StarFilled /> : undefined}>
              {ratingLabel}
            </Tag>
            <Tag>{areaLabel}</Tag>
            {shouldShowMaxGuestCount && (
              <Tag icon={<TeamOutlined />}>Tối đa {maxGuestCount} khách</Tag>
            )}
          </div>
        </div>

        <div className="location-card__footer">
          <div className="widgetPrice">
            <Text className="per" type="secondary">
              Giá mỗi {isPricedByHour(location.priceUnit) ? "giờ" : "đêm"} đã bao
              gồm thuế
            </Text>
          </div>
          <div className="widgetPrice">
            <Text className="main" strong>
              {location.price.toLocaleString()}
            </Text>
            <Text className="per" type="secondary">
              <span> </span>
              vnd
            </Text>
          </div>
        </div>
      </div>
    </Card>
  );
};
