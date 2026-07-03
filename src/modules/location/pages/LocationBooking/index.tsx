import {
  ArrowLeftOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import { Button, DatePicker, Form, Input, Result, Spin, Flex } from "antd";
import dayjs from "dayjs";
import { useParams } from "react-router-dom";
import type { Booking } from "../../types";
import { BookingSummary } from "../../components/BookingSummary";
import { useBookingFlow } from "../../hooks/useBookingFlow";
import "./style.scss";

type LocationBookingFormValues = {
  note?: string;
};

export const LocationBooking = () => {
  const [form] = Form.useForm<LocationBookingFormValues>();
  const { id } = useParams();

  const {
    location,
    user,
    bookingParams,
    isUpdating,
    isLoading,
    isError,
    errorMessage,
    refetch,
    handleCancelBooking,
    handleConfirmAndPay,
    locationsPath,
    getUserFullName,
    getUserPhoneNumber,
  } = useBookingFlow(id);

  if (isLoading || (!bookingParams && !isError)) {
    return (
      <main className="location-booking">
        <div className="location-booking__state">
          <Spin />
        </div>
      </main>
    );
  }

  if (isError || !location) {
    return (
      <main className="location-booking">
        <Result
          status={isError ? "error" : "404"}
          title={
            isError ? "Không thể tải thông tin phòng" : "Không tìm thấy phòng"
          }
          subTitle={errorMessage}
          extra={[
            <Button key="retry" type="primary" onClick={() => void refetch()}>
              Thử lại
            </Button>,
            <Button key="back" href={locationsPath}>
              Quay lại danh sách
            </Button>,
          ]}
        />
      </main>
    );
  }

  if (!bookingParams) return null;

  return (
    <main className="location-booking">
      <div className="lb-topbar">
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={handleCancelBooking}
          className="lb-topbar-back"
        >
          Quay lại
        </Button>
        <div className="lb-topbar-security">
          <SafetyCertificateOutlined /> Thanh toán bảo mật
        </div>
      </div>

      <div className="location-booking__layout">
        <section className="location-booking__content">
          <div className="lb-form-section">
            <h2>Thông tin đặt phòng</h2>
            <p className="subtitle">
              Vui lòng kiểm tra thông tin trước khi thanh toán cọc
            </p>

            <div className="lb-form-card">
              <h3>Thời gian lưu trú</h3>
              <div className="lb-form-row">
                <div className="lb-field">
                  <label htmlFor="lb-dates">NGÀY NHẬN & TRẢ PHÒNG</label>
                  <DatePicker.RangePicker
                    id="lb-dates"
                    value={[
                      dayjs(bookingParams.startDate),
                      dayjs(bookingParams.endDate),
                    ]}
                    disabled
                    format="DD/MM/YYYY"
                    style={{ width: "100%" }}
                  />
                </div>
                <div className="lb-field">
                  <label htmlFor="lb-rooms">SỐ PHÒNG</label>
                  <Input
                    id="lb-rooms"
                    value={`${bookingParams?.roomNumber || 1} phòng`}
                    disabled
                  />
                </div>
              </div>
            </div>

            <div className="lb-form-card">
              <h3>Thông tin khách hàng</h3>
              <div className="lb-form-row">
                <div className="lb-field" style={{ gridColumn: "1 / -1" }}>
                  <label htmlFor="lb-name">HỌ TÊN</label>
                  <Input
                    id="lb-name"
                    value={getUserFullName(user) || "Chưa cập nhật"}
                    disabled
                  />
                </div>
                <div className="lb-field" style={{ gridColumn: "1 / -1" }}>
                  <label htmlFor="lb-email">EMAIL</label>
                  <Input
                    id="lb-email"
                    value={user?.email || "Chưa cập nhật"}
                    disabled
                  />
                </div>
                <div className="lb-field" style={{ gridColumn: "1 / -1" }}>
                  <label htmlFor="lb-phone">SỐ ĐIỆN THOẠI</label>
                  <Input
                    id="lb-phone"
                    value={getUserPhoneNumber(user) || "Chưa cập nhật"}
                    disabled
                  />
                </div>
              </div>

              <Form<LocationBookingFormValues>
                form={form}
                layout="vertical"
                onFinish={handleConfirmAndPay}
                style={{ marginTop: 20 }}
              >
                <div className="lb-field">
                  <label htmlFor="note">YÊU CẦU ĐẶC BIỆT (TÙY CHỌN)</label>
                  <Form.Item name="note" style={{ marginBottom: 0 }}>
                    <Input.TextArea
                      id="note"
                      rows={4}
                      maxLength={2000}
                      showCount
                      placeholder="Phòng tầng cao, giường đôi, dị ứng thực phẩm..."
                    />
                  </Form.Item>
                </div>
              </Form>
            </div>

            <Flex justify="flex-end">
              <Button
                type="primary"
                size="large"
                loading={isUpdating}
                onClick={() => form.submit()}
                style={{ minWidth: 200 }}
              >
                Xác nhận & Thanh toán cọc
              </Button>
            </Flex>
          </div>
        </section>

        <aside className="location-booking__summary">
          <BookingSummary
            location={location}
            booking={bookingParams as Booking}
          />
        </aside>
      </div>
    </main>
  );
};

export default LocationBooking;
