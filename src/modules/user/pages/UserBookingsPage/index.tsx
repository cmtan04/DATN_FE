import { useState, useEffect } from "react";
import { Button, Input, message, Spin, Pagination } from "antd";
import {
  SearchOutlined,
  HistoryOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useUserBookings } from "../../hooks/useUserBookings";
import { userApi } from "../../api/user.api";
import dayjs from "dayjs";
import "./style.scss";
import type { Booking, BookingStatus } from "../../type";
import { filters } from "../../constants";
import { BookingCard } from "../../components/BookingCard";
import { BookingModifyModal } from "../../components/BookingModifyModal";
import { BookingDetailModal } from "../../components/BookingDetailModal";

export function UserBookingsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [msgApi, ctxHolder] = message.useMessage();

  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = 6;
  const statusParam = searchParams.get("status") || "all";
  const searchParam = searchParams.get("search") || "";

  const {
    data: serverData,
    isLoading,
    refetch,
  } = useUserBookings({
    page,
    limit,
    status: statusParam,
    search: searchParam,
  });

  const displayed = (serverData?.data ?? []) as Booking[];
  const totalBookings = serverData?.meta.total ?? 0;

  const [searchQ, setSearchQ] = useState(searchParam);
  const [modifyTarget, setModifyTarget] = useState<Booking | null>(null);
  const [modifyDates, setModifyDates] = useState<
    [dayjs.Dayjs | null, dayjs.Dayjs | null] | null
  >(null);
  const [modifyGuests, setModifyGuests] = useState(2);
  const [detailTarget, setDetailTarget] = useState<Booking | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        if (searchQ) prev.set("search", searchQ);
        else prev.delete("search");
        if (searchQ !== searchParam) prev.set("page", "1");
        return prev;
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQ, setSearchParams, searchParam]);

  const handleFilterChange = (key: string) => {
    setSearchParams((prev) => {
      if (key !== "all") prev.set("status", key);
      else prev.delete("status");
      prev.set("page", "1");
      return prev;
    });
  };

  const handlePageChange = (newPage: number) => {
    setSearchParams((prev) => {
      prev.set("page", newPage.toString());
      return prev;
    });
  };

  const cancelMutation = useMutation({
    mutationFn: (bookingCode: string | number) =>
      userApi.cancelBooking(String(bookingCode)),
    onSuccess: () => {
      msgApi.success(
        "Đã hủy đặt phòng thành công. Hoàn tiền trong 3–5 ngày làm việc.",
      );
      void refetch();
    },
    onError: (err: unknown) => {
      const errMsg = err instanceof Error ? err.message : String(err);
      msgApi.error("Không thể hủy đặt phòng: " + errMsg);
    },
  });

  const handleCancel = (id: string) => {
    cancelMutation.mutate(id);
  };

  const openModify = (b: Booking) => {
    setModifyTarget(b);
    setModifyDates([dayjs(b.checkIn), dayjs(b.checkOut)]);
    setModifyGuests(b.guests);
  };

  const handleModifySave = () => {
    if (!modifyTarget) return;
    setModifyTarget(null);
    msgApi.warning("Tính năng thay đổi lịch đặt phòng đang được bảo trì!");
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            padding: "80px 0",
          }}
        >
          <Spin size="large" />
        </div>
      );
    }

    if (displayed.length === 0) {
      return (
        <div className="bookings-empty">
          <div className="empty-icon">
            <HistoryOutlined />
          </div>
          <h2>Không có phòng nào</h2>
          <p>Hãy khám phá và đặt phòng khách sạn đầu tiên của bạn</p>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate("/search")}
          >
            Tìm khách sạn ngay
          </Button>
        </div>
      );
    }

    return displayed.map((booking) => (
      <BookingCard
        key={booking.id}
        booking={booking}
        onViewDetail={setDetailTarget}
        onModify={openModify}
        onCancel={handleCancel}
        onRebook={(hotelId) => navigate(`/hotel/${hotelId}`)}
      />
    ));
  };

  return (
    <div className="bookings-page">
      {ctxHolder}

      {/* Header */}
      <div className="bookings-header">
        <div className="bookings-header__inner">
          <div className="bookings-header__title">
            <h1>Lịch sử đặt phòng</h1>
            <p>Quản lý và theo dõi tất cả các chuyến đi của bạn</p>
          </div>
          <div className="bookings-header__stats">
            <div className="bookings-header__stat">
              <span className="stat-num">{totalBookings}</span>
              <span className="stat-txt">Tổng đặt phòng (theo bộ lọc)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="bookings-content">
        {/* Toolbar */}
        <div className="bookings-toolbar">
          <span className="bookings-toolbar__label">Trạng thái:</span>
          <div className="filter-tags">
            {filters.map((f) => (
              <button
                key={f.key}
                className={`filter-tag ${statusParam === f.key ? "active" : ""}`}
                onClick={() => handleFilterChange(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="bookings-toolbar__search">
            <Input
              prefix={<SearchOutlined style={{ color: "#d4a849" }} />}
              placeholder="Tìm khách sạn, mã đặt phòng..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              allowClear
            />
          </div>
        </div>

        {/* Booking list */}
        {renderContent()}

        {/* Pagination */}
        {totalBookings > 0 && !isLoading && (
          <div
            className="bookings-pagination"
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: 32,
              paddingBottom: 32,
            }}
          >
            <Pagination
              current={page}
              pageSize={limit}
              total={totalBookings}
              onChange={handlePageChange}
              showSizeChanger={false}
            />
          </div>
        )}
      </div>

      <BookingModifyModal
        booking={modifyTarget}
        modifyDates={modifyDates}
        modifyGuests={modifyGuests}
        setModifyDates={setModifyDates}
        setModifyGuests={setModifyGuests}
        onSave={handleModifySave}
        onCancel={() => setModifyTarget(null)}
      />

      <BookingDetailModal
        booking={detailTarget}
        onClose={() => setDetailTarget(null)}
        onModify={openModify}
      />
    </div>
  );
}
