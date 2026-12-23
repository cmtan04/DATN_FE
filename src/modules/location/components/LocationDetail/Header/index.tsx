import {
  EnvironmentOutlined,
  ShareAltOutlined,
  HeartFilled,
  HeartOutlined,
} from "@ant-design/icons";
import { App, Button, Rate, Space } from "antd";
import type { LocationDetail } from "../../../types";
import { useToggleLocationFavourite } from "../../../hooks/useToggleLocationFavourite";
import "./styles.scss";

export const LocationDetailHeader = ({
  location,
}: {
  location: LocationDetail;
}) => {
  const { message } = App.useApp();
  const { liked, isTogglingFavourite, handleToggleFavourite } =
    useToggleLocationFavourite(location.id, location.isFavourite);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: location.name,
          url: shareUrl,
        });
        message.success("Đã chia sẻ liên kết địa điểm!");
        return;
      }

      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        message.success("Đã sao chép liên kết địa điểm!");
        return;
      }

      message.info("Không thể sao chép liên kết trên trình duyệt này.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(shareUrl);
          message.success("Đã sao chép liên kết địa điểm!");
          return;
        } catch {
          // ignore
        }
      }
      message.error("Không thể chia sẻ liên kết địa điểm.");
    }
  };

  return (
    <header className="hotelHeader">
      <div className="hotelHeader__top">
        <h1>{location.name}</h1>
        <Space className="actions" size={8}>
          <Button
            type="text"
            aria-label={liked ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
            icon={
              liked ? <HeartFilled className="heartRed" /> : <HeartOutlined />
            }
            loading={isTogglingFavourite}
            disabled={isTogglingFavourite}
            onClick={handleToggleFavourite}
            className="hotelHeader__actionBtn"
          >
            {liked ? "Đã lưu" : "Lưu"}
          </Button>
          <Button
            type="text"
            aria-label="Chia sẻ địa điểm"
            icon={<ShareAltOutlined />}
            onClick={() => void handleShare()}
            className="hotelHeader__actionBtn"
          >
            Chia sẻ
          </Button>
        </Space>
      </div>

      <div className="meta">
        <div className="ratingBadge">
          <Rate disabled defaultValue={1} count={1} className="rateStar" />
          <span className="score tabular-nums">
            {Number(location.averageRating).toFixed(1)}
          </span>
          {(location.reviewCount ?? 0) > 0 && (
            <span className="tabular-nums">({location.reviewCount} đánh giá)</span>
          )}
        </div>
        <div className="divider" />
        <span className="locationText">
          <EnvironmentOutlined /> {location.address?.fullAddress}
        </span>
      </div>
    </header>
  );
};
