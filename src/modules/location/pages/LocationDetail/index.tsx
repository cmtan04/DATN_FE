import { useEffect, useRef } from "react";
import { useIsFetching, useQueryClient, type QueryFilters } from "@tanstack/react-query";
import {
  ClockCircleOutlined,
  QrcodeOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import { Breadcrumb, Button, Result, Spin, Typography } from "antd";
import { Link, useLocation, useParams } from "react-router-dom";
import { LocationBookingSummary } from "../../components/LocationBookingSummary";
import { LocationDetailGallery } from "../../components/LocationDetail/LocationDetailGallery";
import { LocationOwnerCard } from "../../components/LocationDetail/LocationOwnerCard";
import { SimilarLocationsSection } from "../../components/LocationDetail/SimilarLocationsSection";
import { useLocationDetail } from "../../hooks/useLocationDetail";
import type { LocationDetail as LocationDetailData } from "../../types";
import "./style.scss";
import { LocationDetailMap } from "../../components/LocationDetail/LocationDetailMap";
import { LocationAmenitiesCard } from "../../components/LocationDetail/LocationAmenitiesCard";
import { LocationDetailTags } from "../../components/LocationDetail/Tags";
import { LocationDetailHeader } from "../../components/LocationDetail/Header";
import { LocationAvailabilityCalendar } from "../../components/LocationDetail/LocationAvailabilityCalendar";
import { LocationQuestionsSection } from "../../components/LocationDetail/LocationQuestionsSection";
import { LocationReviewsSection } from "../../components/LocationDetail/LocationReviewsSection";

const { Paragraph } = Typography;

const ANCHOR_ITEMS = [
  { href: "#overview", label: "Tổng quan" },
  { href: "#amenities", label: "Tiện nghi" },
  { href: "#availability", label: "Lịch phòng trống" },
  { href: "#reviews", label: "Đánh giá" },
  { href: "#questions", label: "Hỏi đáp" },
  { href: "#map", label: "Vị trí" },
] as const;

/**
 * What still loads above a section and will push it down: the reviews, and for
 * the map the questions too. Only first tries: failed ones go on for seconds.
 */
const loadingAbove = (hash: string, locationId: number): QueryFilters => ({
  queryKey: ["locations"],
  predicate: ({ queryKey: [, part, id], state }) =>
    id === locationId &&
    state.fetchFailureCount === 0 &&
    (part === "reviews" || (part === "questions" && hash === "#map")),
});

interface LocationDetailViewProps {
  detail: ReturnType<typeof useLocationDetail> & {
    location: LocationDetailData;
  };
}

const LocationDetailView = ({ detail }: LocationDetailViewProps) => {
  const { location } = detail;
  const { hash, key } = useLocation();

  const queryClient = useQueryClient();
  const fetching = useIsFetching(loadingAbove(hash, location.id));
  const scrolledKey = useRef<string | null>(null);

  // The router does not follow the hash by itself. Wait for
  // what loads above the section only: any other slow or broken request must not
  // keep the reader waiting. The key changes on every visit, so opening the same
  // notification again scrolls again.
  useEffect(() => {
    if (!hash || scrolledKey.current === key) return;
    if (queryClient.isFetching(loadingAbove(hash, location.id))) return;
    scrolledKey.current = key;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key, fetching, queryClient, location.id]);

  return (
    <main className="location-detail">
      <div className="location-detail__breadcrumb">
        <Breadcrumb
          items={[
            { title: <Link to="/">Trang chủ</Link> },
            { title: <Link to="/locations">Khám phá</Link> },
            { title: location.name },
          ]}
        />
      </div>

      {/* Tier 1: Title, rating, address, save & share ABOVE gallery */}
      <LocationDetailHeader location={location} />

      {/* Tier 2: Bento gallery */}
      <LocationDetailGallery
        galleryItems={location.media}
        locationName={location.name}
      />

      {/* Tier 3: Sticky anchor navigation */}
      <nav className="location-detail__anchors" aria-label="Mục lục chi tiết phòng">
        {ANCHOR_ITEMS.map((item) => (
          <a key={item.href} href={item.href} className="location-detail__anchor">
            {item.label}
          </a>
        ))}
      </nav>

      {/* Tier 4: 2-column content + standalone sticky booking card */}
      <div className="location-detail__body">
        <div className="location-detail__sections">
          <section id="overview" className="location-detail__section">
            <LocationDetailTags
              typeName={location.type?.name}
              area={location.area}
              maxGuestCount={location.maxGuestCount}
              quantity={location.quantity}
            />

            <div className="location-detail__highlights">
              <div className="location-detail__highlight-item">
                <QrcodeOutlined className="location-detail__highlight-icon" />
                <div>
                  <strong>Nhận phòng bằng vé QR ký số</strong>
                  <span>Check-in nhanh gọn, không cần chờ đợi tại quầy</span>
                </div>
              </div>
              <div className="location-detail__highlight-item">
                <ClockCircleOutlined className="location-detail__highlight-icon" />
                <div>
                  <strong>Lịch trống cập nhật trực tiếp</strong>
                  <span>Chọn trực tiếp nhiều ngày hoặc khung giờ liên tiếp ở lịch bên dưới</span>
                </div>
              </div>
              <div className="location-detail__highlight-item">
                <SafetyCertificateOutlined className="location-detail__highlight-icon" />
                <div>
                  <strong>Giữ chỗ an toàn 10 phút</strong>
                  <span>Hệ thống khóa tạm chống đặt trùng trong khi thanh toán VietQR</span>
                </div>
              </div>
            </div>

            <LocationOwnerCard
              isOwner={detail.isOwner}
              owner={location.owner}
            />

            {location.description && (
              <div className="location-detail__description-block">
                <h2>Giới thiệu không gian</h2>
                <Paragraph
                  className="location-detail__paragraph"
                  ellipsis={{ rows: 4, expandable: true, symbol: "Xem thêm" }}
                >
                  {location.description}
                </Paragraph>
              </div>
            )}
          </section>

          <section id="amenities" className="location-detail__section">
            <h2>Tiện nghi &amp; Dịch vụ</h2>
            <LocationAmenitiesCard services={location.services ?? []} />
          </section>

          <section id="availability" className="location-detail__section">
            <LocationAvailabilityCalendar key={location.id} location={location} />
          </section>

          <section id="reviews" className="location-detail__section">
            <LocationReviewsSection location={location} />
          </section>

          <section id="questions" className="location-detail__section">
            <LocationQuestionsSection
              locationId={location.id}
              isOwner={detail.isOwner}
            />
          </section>

          <section id="map" className="location-detail__section">
            <LocationDetailMap location={location} />
          </section>
        </div>

        <aside className="location-detail__sticky-aside">
          <LocationBookingSummary
            isOwner={detail.isOwner}
            location={location}
          />
        </aside>
      </div>

      {/* Tier 5: Similar locations */}
      <SimilarLocationsSection
        locations={detail.relatedLocations}
        onOpenLocation={detail.handleOpenRelatedLocation}
      />
    </main>
  );
};

export const LocationDetail = () => {
  const { id } = useParams();
  const detail = useLocationDetail(id);
  const {
    location,
    errorMessage,
    handleBackToList,
    isError,
    isNotFound,
    isLoading,
    refetch,
  } = detail;

  if (!id || isNotFound) {
    return (
      <main className="location-detail">
        <Result
          status="404"
          title="Địa điểm hiện không khả dụng"
          subTitle="Địa điểm không tồn tại, đã tạm ngừng hoạt động hoặc đã bị khóa."
          extra={
            <Button type="primary" onClick={handleBackToList}>
              Quay lại danh sách
            </Button>
          }
        />
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="location-detail">
        <div className="location-detail__state">
          <Spin />
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="location-detail">
        <Result
          status="error"
          title="Không thể tải chi tiết phòng"
          subTitle={errorMessage}
          extra={[
            <Button key="retry" type="primary" onClick={() => void refetch()}>
              Thử lại
            </Button>,
            <Button key="back" onClick={handleBackToList}>
              Quay lại danh sách
            </Button>,
          ]}
        />
      </main>
    );
  }

  if (!location) {
    return (
      <main className="location-detail">
        <Result
          status="info"
          title="Chưa có dữ liệu chi tiết phòng"
          extra={
            <Button type="primary" onClick={handleBackToList}>
              Quay lại danh sách
            </Button>
          }
        />
      </main>
    );
  }

  return <LocationDetailView detail={{ ...detail, location }} />;
};
