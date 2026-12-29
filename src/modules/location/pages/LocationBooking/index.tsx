import {
  ArrowLeftOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import { Button, Descriptions, Form, Input, Result, Spin, Flex } from "antd";
import dayjs from "dayjs";
import { useParams } from "react-router-dom";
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
              Vui lòng kiểm tra kỹ các thông tin dưới đây trước khi thanh toán
              cọc
            </p>
            <Descriptions
              column={1}
              bordered
              size="middle"
              className="lb-descriptions"
            >
              {bookingParams.bookingCode && (
                <Descriptions.Item label="Mã đặt phòng">
                  <strong style={{ color: "#1677ff" }}>
                    {bookingParams.bookingCode}
                  </strong>
                </Descriptions.Item>
              )}
              {bookingParams.holdExpiresAt && (
                <Descriptions.Item label="Hạn giữ chỗ">
                  <strong>
                    {dayjs(bookingParams.holdExpiresAt).format("HH:mm DD/MM/YYYY")}
                  </strong>
                </Descriptions.Item>
              )}
              <Descriptions.Item label="Hình thức thuê">
                {bookingParams.bookingType === "HOURLY"
                  ? "Thuê theo giờ"
                  : "Thuê theo đêm"}
              </Descriptions.Item>
              {bookingParams.bookingType === "HOURLY" ? (
                <>
                  <Descriptions.Item label="Thời gian bắt đầu">
                    {dayjs(bookingParams.startTime).format("HH:mm DD/MM/YYYY")}
                  </Descriptions.Item>
                  <Descriptions.Item label="Thời gian kết thúc">
                    {dayjs(bookingParams.endTime).format("HH:mm DD/MM/YYYY")}
                  </Descriptions.Item>
                </>
              ) : (
                <>
                  <Descriptions.Item label="Ngày nhận phòng">
                    {dayjs(bookingParams.startDate).format("DD/MM/YYYY")}
                  </Descriptions.Item>
                  <Descriptions.Item label="Ngày trả phòng">
                    {dayjs(bookingParams.endDate).format("DD/MM/YYYY")}
                  </Descriptions.Item>
                </>
              )}
              <Descriptions.Item label="Số lượng">
                {bookingParams?.roomNumber || 1} {location.type?.typeUnit}
              </Descriptions.Item>
              <Descriptions.Item label="Họ tên người đặt">
                {getUserFullName(user) || "Chưa cập nhật"}
              </Descriptions.Item>
              <Descriptions.Item label="Email xác nhận">
                {user?.email || "Chưa cập nhật"}
              </Descriptions.Item>
              <Descriptions.Item label="Số điện thoại liên hệ">
                {getUserPhoneNumber(user) || "Chưa cập nhật"}
              </Descriptions.Item>
            </Descriptions>

            <Form<LocationBookingFormValues>
              form={form}
              layout="vertical"
              onFinish={handleConfirmAndPay}
              style={{ marginTop: 24 }}
            >
              <div className="lb-field">
                <label htmlFor="note" style={{ marginBottom: "12px" }}>
                  YÊU CẦU ĐẶC BIỆT (TÙY CHỌN)
                </label>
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

            <Flex justify="flex-end" style={{ marginTop: "24px" }}>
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
            booking={bookingParams}
          />
        </aside>
      </div>
    </main>
  );
};

export default LocationBooking;
