import { useEffect, useRef } from "react";
import { Col, Row, Button } from "antd";
import { LocationCard } from "@/shared/components/LocationCard";
import { useUserFavoritesList } from "../../hooks/useUserFavoritesList";
import "./style.scss";

export const UserFavoritesPage = () => {
  const {
    favorites,
    total,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    refetch,
    openLocationDetail,
  } = useUserFavoritesList();

  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          void fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    const currentLoadMoreRef = loadMoreRef.current;
    if (currentLoadMoreRef) {
      observer.observe(currentLoadMoreRef);
    }

    return () => {
      if (currentLoadMoreRef) {
        observer.unobserve(currentLoadMoreRef);
      }
      observer.disconnect();
    };
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const renderContent = () => {
    if (isError) {
      return (
        <div className="favorites-page__error" style={{ textAlign: 'center', padding: '40px 0' }}>
          <p style={{ marginBottom: '16px', color: '#ff4d4f' }}>Đã xảy ra lỗi khi tải danh sách yêu thích.</p>
          <Button onClick={() => void refetch()} type="primary">
            Try again
          </Button>
        </div>
      );
    }

    if (isLoading) {
      return (
        <Row gutter={[24, 24]}>
          {Array.from({ length: 4 }, (_, index) => (
            <Col xs={24} sm={12} md={8} xl={6} key={index}>
              <div className="favorites-page__card-skeleton" />
            </Col>
          ))}
        </Row>
      );
    }

    if (favorites.length === 0) {
      return (
        <div className="favorites-page__empty">
          <p>Chưa có địa điểm yêu thích nào. Hãy khám phá và thả tim các địa điểm bạn thích!</p>
        </div>
      );
    }

    return (
      <>
        <Row gutter={[24, 24]}>
          {favorites.map((locationItem) => (
            <Col xs={24} sm={12} md={8} xl={6} key={locationItem.id}>
              <LocationCard
                location={locationItem}
                onClick={openLocationDetail}
              />
            </Col>
          ))}
        </Row>

        <div ref={loadMoreRef} className="favorites-page__load-more">
          {isFetchingNextPage && <span>Đang tải thêm kết quả...</span>}
        </div>
      </>
    );
  };

  return (
    <main className="favorites-page">
      <div className="favorites-page__container">
        <h1 className="favorites-page__title">Địa điểm yêu thích</h1>
        <div className="favorites-page__content">{renderContent()}</div>
      </div>
    </main>
  );
};
