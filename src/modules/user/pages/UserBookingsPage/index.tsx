import { useState } from "react";
import { Card, Flex, Pagination, Skeleton } from "antd";
import { useUserBookings } from "../../hooks/useUserBookings";
import { ArrivalClaimModal } from "../../components/ArrivalClaimModal";
import { BookingCard } from "../../components/BookingCard";
import { BookingDetailModal } from "../../components/BookingDetailModal";
import { BookingCancelModal } from "../../components/BookingCancelModal";
import { RefundAccountModal } from "../../components/RefundAccountModal";
import { BookingsHeader } from "../../components/BookingsHeader";
import { BookingsToolbar } from "../../components/BookingsToolbar";
import { BookingsEmpty } from "../../components/BookingsEmpty";
import { ReviewModal } from "@/modules/location";
import type { UserBookingItem } from "../../type";
import "./style.scss";

export function UserBookingsPage() {
  const [reviewTarget, setReviewTarget] = useState<UserBookingItem | null>(
    null,
  );
  const [reviewedBookingIds, setReviewedBookingIds] = useState<number[]>([]);
  const {
    page,
    limit,
    statusParam,
    searchQ,
    bookings,
    totalBookings,
    summary,
    isLoading,
    isCancelling,
    detailBooking,
    cancelTarget,
    refundAccountTarget,
    isUpdatingRefundAccount,
    arrivalClaimTarget,
    isClaimingArrival,
    contextHolder,
    handleFilterChange,
    handlePageChange,
    handleSearchChange,
    handleRebook,
    handleResumePayment,
    openDetail,
    closeDetail,
    openCancel,
    closeCancel,
    handleConfirmCancel,
    openRefundAccount,
    closeRefundAccount,
    handleConfirmRefundAccount,
    openArrivalClaim,
    closeArrivalClaim,
    handleConfirmArrivalClaim,
  } = useUserBookings();

  const renderLoadingSkeleton = () => (
    <Flex vertical gap={16} className="bookings-page__skeleton-list">
      {Array.from({ length: 3 }).map((_, idx) => (
        <Card
          key={idx}
          className="bookings-page__skeleton-card"
          bordered={false}
        >
          <Flex
            gap={20}
            align="flex-start"
            className="bookings-page__skeleton-inner"
          >
            <Skeleton.Image active className="bookings-page__skeleton-img" />
            <Flex vertical flex={1} gap={12} style={{ minWidth: 0 }}>
              <Skeleton
                active
                paragraph={{ rows: 2, width: ["80%", "60%"] }}
                title={{ width: "40%" }}
              />
              <Skeleton.Button active size="small" style={{ width: 140 }} />
            </Flex>
            <Flex
              vertical
              align="flex-end"
              gap={8}
              className="bookings-page__skeleton-actions"
            >
              <Skeleton.Button active size="default" style={{ width: 120 }} />
              <Skeleton.Button active size="small" style={{ width: 80 }} />
            </Flex>
          </Flex>
        </Card>
      ))}
    </Flex>
  );

  const renderContent = () => {
    if (isLoading) {
      return renderLoadingSkeleton();
    }

    if (bookings.length === 0) {
      return (
        <BookingsEmpty
          isFiltering={statusParam !== "all" || Boolean(searchQ.trim())}
        />
      );
    }

    return (
      <Flex vertical gap={16} className="bookings-page__list">
        {bookings.map((booking) => (
          <BookingCard
            key={booking.id}
            booking={booking}
            isReviewed={reviewedBookingIds.includes(booking.id)}
            onViewDetail={openDetail}
            onCancel={openCancel}
            onRebook={handleRebook}
            onReview={setReviewTarget}
            onResumePayment={handleResumePayment}
            onUpdateRefundAccount={openRefundAccount}
            onClaimArrival={openArrivalClaim}
          />
        ))}

        {/* Pagination */}
        {totalBookings > limit && (
          <div className="bookings-page__pagination">
            <Pagination
              current={page}
              pageSize={limit}
              total={totalBookings}
              onChange={handlePageChange}
              showSizeChanger={false}
            />
          </div>
        )}
      </Flex>
    );
  };

  return (
    <main className="bookings-page">
      {contextHolder}

      {/* Header with Hero Banner & Stats */}
      <BookingsHeader totalBookings={totalBookings} summary={summary} />

      <div className="bookings-page__content">
        {/* Filter and Search Toolbar */}
        <BookingsToolbar
          currentStatus={statusParam}
          searchQuery={searchQ}
          summary={summary}
          onFilterChange={handleFilterChange}
          onSearchChange={handleSearchChange}
        />

        {/* Main Content Area */}
        {renderContent()}
      </div>

      {/* Booking Detail Modal */}
      <BookingDetailModal
        booking={detailBooking}
        isReviewed={
          detailBooking ? reviewedBookingIds.includes(detailBooking.id) : false
        }
        onClose={closeDetail}
        onCancel={openCancel}
        onRebook={handleRebook}
        onReview={setReviewTarget}
        onResumePayment={handleResumePayment}
        onUpdateRefundAccount={openRefundAccount}
        onClaimArrival={openArrivalClaim}
      />

      {/* Booking Cancel Modal */}
      <BookingCancelModal
        booking={cancelTarget}
        isLoading={isCancelling}
        onClose={closeCancel}
        onConfirm={handleConfirmCancel}
      />

      {/* Refund Account Modal */}
      <RefundAccountModal
        booking={refundAccountTarget}
        isLoading={isUpdatingRefundAccount}
        onClose={closeRefundAccount}
        onConfirm={handleConfirmRefundAccount}
      />

      {/* Arrival Claim Modal */}
      <ArrivalClaimModal
        booking={arrivalClaimTarget}
        isLoading={isClaimingArrival}
        onClose={closeArrivalClaim}
        onConfirm={handleConfirmArrivalClaim}
      />

      {/* Location Review Modal */}
      {reviewTarget && (
        <ReviewModal
          open={Boolean(reviewTarget)}
          bookingId={reviewTarget.id}
          locationId={reviewTarget.location.id}
          locationName={reviewTarget.location.name}
          onClose={() => setReviewTarget(null)}
          onSuccess={(reviewedId) =>
            setReviewedBookingIds((prev) =>
              prev.includes(reviewedId) ? prev : [...prev, reviewedId],
            )
          }
        />
      )}
    </main>
  );
}
