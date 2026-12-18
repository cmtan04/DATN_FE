import { Breadcrumb, Button, Col, Result, Row, Space, Spin } from "antd";
import { Link, useParams } from "react-router-dom";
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
import { LocationReviewsSection } from "../../components/LocationDetail/LocationReviewsSection";

interface LocationDetailViewProps {
  detail: ReturnType<typeof useLocationDetail> & {
    location: LocationDetailData;
  };
}

const LocationDetailView = ({ detail }: LocationDetailViewProps) => {
  const { location } = detail;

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
      <LocationDetailGallery
        galleryItems={location.media}
        locationName={location.name}
      />

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={15}>
          <div className="body">
            <div className="main">
              <LocationDetailTags
                typeName={location.type?.name}
                area={location.area}
                maxGuestCount={location.maxGuestCount}
                quantity={location.quantity}
              />
              <LocationDetailHeader location={location} />
              <LocationDetailMap location={location} />
              <div className="contentSection">
                <h2>Tiện nghi & Dịch vụ</h2>
                <LocationAmenitiesCard services={location.services ?? []} />
              </div>
              <LocationAvailabilityCalendar location={location} />
              <LocationReviewsSection location={location} />
            </div>
          </div>
        </Col>

        <Col xs={24} lg={9}>
          <Space orientation="vertical" size={20} style={{ width: "100%" }}>
            <LocationBookingSummary
              isOwner={detail.isOwner}
              location={location}
            />
            <LocationOwnerCard
              isOwner={detail.isOwner}
              owner={location.owner}
            />
          </Space>
        </Col>
      </Row>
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
