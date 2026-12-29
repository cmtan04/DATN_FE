import { useMemo, useState } from "react";
import {
  App as AntdApp,
  Avatar,
  Button,
  Empty,
  Flex,
  Pagination,
  Progress,
  Rate,
  Skeleton,
  Tag,
  Typography,
} from "antd";
import { EditOutlined, FlagOutlined, StarFilled, UserOutlined } from "@ant-design/icons";
import { ReportReviewModal } from "../../ReportReviewModal";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import type { LocationDetail } from "../../../types";
import { getLocationReviews } from "../../../api/location.api";
import { LOCATION_QUERY_KEYS } from "../../../constants/queryKeys";
import { useAuth } from "@shared/hooks/useAuth";
import { resolveMediaUrl } from "@shared/utils/media";
import { userApi } from "@/modules/user/api/user.api";
import { BookingStatus } from "@/modules/user/type";
import { ReviewModal, type ReviewableBookingOption } from "../../ReviewModal";
import "./style.scss";

const { Text, Paragraph } = Typography;

interface LocationReviewsSectionProps {
  location: LocationDetail;
}

const PAGE_SIZE = 5;

export const LocationReviewsSection = ({
  location,
}: LocationReviewsSectionProps) => {
  const { isAuthenticated } = useAuth();
  const { message } = AntdApp.useApp();
  const [page, setPage] = useState(1);
  const [ratingFilter, setRatingFilter] = useState<number | undefined>(undefined);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reportReviewId, setReportReviewId] = useState<number | null>(null);
  const [reviewedBookingIds, setReviewedBookingIds] = useState<number[]>([]);

  const { data, isLoading } = useQuery({
    queryKey: LOCATION_QUERY_KEYS.reviews(
      location.id,
      page,
      PAGE_SIZE,
      ratingFilter,
    ),
    queryFn: () =>
      getLocationReviews(location.id, {
        page,
        limit: PAGE_SIZE,
        ...(ratingFilter ? { rating: ratingFilter } : {}),
      }),
  });

  const { data: completedBookingsData } = useQuery({
    queryKey: ["user-bookings", "completed-for-review", location.id],
    queryFn: () =>
      userApi.getUserBookings({
        status: BookingStatus.COMPLETED,
        page: 1,
        limit: 50,
      }),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const eligibleBookings: ReviewableBookingOption[] = useMemo(() => {
    const items = completedBookingsData?.data ?? [];
    const reviewedInCurrentPage = new Set(
      (data?.items ?? []).map((r) => r.bookingId),
    );
    return items
      .filter(
        (b) =>
          b.location?.id === location.id &&
          !reviewedBookingIds.includes(b.id) &&
          !reviewedInCurrentPage.has(b.id),
      )
      .map((b) => ({
        id: b.id,
        bookingCode: b.bookingCode,
        createdAt: b.createdAt,
      }));
  }, [completedBookingsData, data?.items, location.id, reviewedBookingIds]);

  const averageRating = data?.averageRating ?? location.averageRating ?? 0;
  const total = data?.total ?? 0;
  const reviews = data?.items ?? [];
  const breakdown = data?.ratingBreakdown;
  const breakdownTotal = breakdown
    ? Object.values(breakdown).reduce((sum, n) => sum + Number(n || 0), 0)
    : total;

  return (
    <div className="contentSection reviewsSection">
      <Flex
        justify="space-between"
        align="center"
        wrap="wrap"
        gap={12}
        className="reviewsHeader"
      >
        <div>
          <h2 style={{ margin: 0 }}>Đánh giá từ khách hàng</h2>
          <Flex align="center" gap={8} style={{ marginTop: 6 }}>
            <StarFilled style={{ color: "#faad14", fontSize: 18 }} />
            <Text strong style={{ fontSize: 18 }}>
              {Number(averageRating).toFixed(1)}
            </Text>
            <Rate
              disabled
              allowHalf
              value={Number(averageRating)}
              style={{ fontSize: 14 }}
            />
            <Text type="secondary">({total} đánh giá)</Text>
          </Flex>
        </div>

        {eligibleBookings.length > 0 && (
          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() => setIsReviewModalOpen(true)}
          >
            Viết đánh giá
          </Button>
        )}
      </Flex>

      <Flex vertical gap={10} style={{ marginTop: 12, marginBottom: 16 }}>
        {breakdown ? (
          <Flex vertical gap={4} style={{ maxWidth: 340 }}>
            {[5, 4, 3, 2, 1].map((star) => {
              const count = Number(breakdown[String(star)] ?? 0);
              const pct = breakdownTotal > 0 ? Math.round((count / breakdownTotal) * 100) : 0;
              return (
                <Flex key={star} align="center" gap={8}>
                  <Text className="tabular-nums" style={{ width: 32, fontSize: 12 }}>
                    {star}★
                  </Text>
                  <Progress
                    percent={pct}
                    showInfo={false}
                    size="small"
                    style={{ flex: 1, margin: 0 }}
                  />
                  <Text
                    type="secondary"
                    className="tabular-nums"
                    style={{ width: 28, fontSize: 12, textAlign: "right" }}
                  >
                    {count}
                  </Text>
                </Flex>
              );
            })}
          </Flex>
        ) : null}

        <Flex wrap="wrap" gap={6}>
          <Tag.CheckableTag
            checked={ratingFilter === undefined}
            onChange={() => {
              setRatingFilter(undefined);
              setPage(1);
            }}
          >
            Tất cả
          </Tag.CheckableTag>
          {[5, 4, 3, 2, 1].map((star) => (
            <Tag.CheckableTag
              key={star}
              checked={ratingFilter === star}
              onChange={(checked) => {
                setRatingFilter(checked ? star : undefined);
                setPage(1);
              }}
            >
              {star} sao
            </Tag.CheckableTag>
          ))}
        </Flex>
      </Flex>

      {isLoading ? (
        <Skeleton active paragraph={{ rows: 3 }} style={{ marginTop: 16 }} />
      ) : reviews.length === 0 ? (
        <Empty
          description="Chưa có đánh giá nào cho địa điểm này"
          style={{ marginTop: 24 }}
        />
      ) : (
        <Flex vertical gap={16} className="reviewsList">
          {reviews.map((review) => (
            <div key={review.id} className="reviewCard">
              <Flex justify="space-between" align="flex-start" gap={12}>
                <Flex align="center" gap={12}>
                  <Avatar
                    size={40}
                    src={
                      review.userAvatarUrl
                        ? resolveMediaUrl(review.userAvatarUrl)
                        : undefined
                    }
                    icon={<UserOutlined />}
                  />
                  <div>
                    <Text strong style={{ display: "block" }}>
                      {review.userFullName || "Khách hàng"}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {dayjs(review.createdAt).format("DD/MM/YYYY")}
                    </Text>
                  </div>
                </Flex>
                <Flex align="center" gap={8}>
                  <Rate disabled value={review.rating} style={{ fontSize: 14 }} />
                  <Button
                    type="text"
                    size="small"
                    icon={<FlagOutlined />}
                    onClick={() => {
                      if (!isAuthenticated) {
                        message.info("Vui lòng đăng nhập để báo cáo đánh giá.");
                        return;
                      }
                      setReportReviewId(review.id);
                    }}
                    style={{ color: "#64748b" }}
                  >
                    Báo cáo
                  </Button>
                </Flex>
              </Flex>

              {review.comment && (
                <Paragraph className="reviewComment">
                  {review.comment}
                </Paragraph>
              )}

              {review.ownerReply && (
                <div className="ownerReplyBox">
                  <Text strong style={{ fontSize: 13, display: "block" }}>
                    Phản hồi của chủ cơ sở
                    {review.repliedAt
                      ? ` · ${dayjs(review.repliedAt).format("DD/MM/YYYY")}`
                      : ""}
                  </Text>
                  <Paragraph style={{ margin: "4px 0 0" }}>
                    {review.ownerReply}
                  </Paragraph>
                </div>
              )}
            </div>
          ))}

          {total > PAGE_SIZE && (
            <Flex justify="center" style={{ marginTop: 8 }}>
              <Pagination
                current={page}
                pageSize={PAGE_SIZE}
                total={total}
                onChange={(nextPage) => setPage(nextPage)}
                showSizeChanger={false}
              />
            </Flex>
          )}
        </Flex>
      )}

      <ReviewModal
        open={isReviewModalOpen}
        locationId={location.id}
        locationName={location.name}
        completedBookings={eligibleBookings}
        onClose={() => setIsReviewModalOpen(false)}
        onSuccess={(reviewedId) => {
          setReviewedBookingIds((prev) => [...prev, reviewedId]);
          setPage(1);
        }}
      />
      <ReportReviewModal
        open={reportReviewId !== null}
        reviewId={reportReviewId}
        onClose={() => setReportReviewId(null)}
      />
    </div>
  );
};
