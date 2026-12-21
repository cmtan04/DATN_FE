import { useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Col,
  Descriptions,
  Modal,
  Row,
  Statistic,
  Typography,
} from "antd";
import { QRCodeSVG } from "qrcode.react";
import {
  ClockCircleOutlined,
  CloseCircleOutlined,
  CheckCircleOutlined,
  InfoCircleOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { ROUTER_PATH } from "@app/router/routes";
import { cancelBooking } from "../../api/payment.api";
import { usePaymentStream, usePaymentLeaveGuard } from "../../hooks";
import { isMockModeEnabled, triggerMockPaymentSuccess } from "@shared/services/mock";
import { PAYMENT_STATUS } from "../../types";
import type { PaymentQRCodeState, PaymentStreamEvent } from "../../types";
import "./style.scss";

const COUNTDOWN_DURATION_MS = 15 * 60 * 1000; // 15 minutes

const formatCurrency = (amount: number, currency: string) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: 0,
  }).format(amount);

const toAbsolutePath = (path: string) =>
  path.startsWith("/") ? path : `/${path}`;

export const PaymentQRCode = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();

  const state = location.state as PaymentQRCodeState | null;

  const [isExpired, setIsExpired] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const handleStatusChange = useCallback(
    (event: PaymentStreamEvent) => {
      const isPaidStatus =
        event.paymentStatus === PAYMENT_STATUS.PAID ||
        event.paymentStatus === 1;

      if (isPaidStatus) {
        setIsPaid(true);
        message.success("Thanh toán thành công!");

        const checkoutPath = toAbsolutePath(
          ROUTER_PATH.PAYMENT_CHECKOUT.replace(":token", "success"),
        );

        navigate(checkoutPath, {
          replace: true,
          state: {
            status: "success",
            bookingCode: state?.bookingCode,
            orderCode: state?.orderCode,
          },
        });
      }

      const isFailedOrCancelled =
        event.paymentStatus === PAYMENT_STATUS.FAILED ||
        event.paymentStatus === PAYMENT_STATUS.CANCELLED ||
        event.paymentStatus === 2 ||
        event.paymentStatus === 3;

      if (isFailedOrCancelled) {
        message.error("Thanh toán thất bại hoặc đã bị hủy.");
      }
    },
    [navigate, message, state?.bookingCode, state?.orderCode],
  );

  usePaymentStream({
    enabled: Boolean(state?.orderCode) && !isExpired && !isPaid,
    paymentId: state?.orderCode,
    onStatusChange: handleStatusChange,
  });

  const isGuardEnabled = Boolean(state?.bookingCode) && !isExpired && !isPaid;

  const {
    isModalOpen,
    isCancellingLeave,
    handleConfirmLeave,
    handleCancelLeave,
  } = usePaymentLeaveGuard({
    enabled: isGuardEnabled,
    bookingCode: state?.bookingCode,
    locationId: state?.locationId,
  });

  const [deadline] = useState(() => Date.now() + COUNTDOWN_DURATION_MS);

  const handleCountdownFinish = () => {
    setIsExpired(true);
  };

  const handleCancelBooking = async () => {
    if (!state?.bookingCode) return;

    setIsCancelling(true);

    try {
      await cancelBooking({
        bookingCode: state.bookingCode,
        reason: "Khách hàng hủy đặt phòng",
      });
      message.success("Đã hủy đặt phòng thành công.");
      navigate(toAbsolutePath(ROUTER_PATH.PAYMENT_CANCELLED), {
        replace: true,
        state: {
          locationId: state?.locationId,
        },
      });
    } catch (error: unknown) {
      console.error("Lỗi hủy đặt phòng:", error);
      message.error("Không thể hủy đặt phòng. Vui lòng thử lại.");
    } finally {
      setIsCancelling(false);
    }
  };

  const handleBackToLocations = () => {
    navigate(toAbsolutePath(ROUTER_PATH.LOCATIONS));
  };

  // No state — invalid access
  if (!state || !state.qrCode || !state.orderCode) {
    navigate("/", { replace: true });
    return null;
  }

  return (
    <main className="payment-qr">
      <Card className="payment-qr__card">
        {/* Header */}
        <div className="payment-qr__header">
          <h2 className="payment-qr__title">Thanh toán đơn đặt phòng</h2>
          <p className="payment-qr__subtitle">
            Sử dụng ứng dụng ngân hàng hoặc ví điện tử để quét mã QR hoặc nhập
            thông tin chuyển khoản.
          </p>
        </div>

        {/* Alert Notice */}
        <Alert
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          className="payment-qr__alert"
          message="Lưu ý khi thanh toán thủ công"
          description="Vui lòng nhập chính xác Số tiền và Nội dung chuyển khoản để hệ thống tự động xác nhận đơn đặt phòng của bạn!"
        />

        {/* 2-Column Horizontal Body */}
        <Row gutter={[32, 24]} className="payment-qr__body">
          {/* Left Column: QR Code & Countdown */}
          <Col xs={24} md={10} className="payment-qr__col-left">
            <div className="payment-qr__code-wrapper">
              {isExpired ? (
                <div className="payment-qr__expired-overlay">
                  <ClockCircleOutlined className="payment-qr__expired-icon" />
                  <p>Mã QR đã hết hạn</p>
                </div>
              ) : isPaid ? (
                <div className="payment-qr__success-overlay">
                  <CheckCircleOutlined className="payment-qr__success-icon" />
                  <p>Thanh toán thành công</p>
                </div>
              ) : (
                <QRCodeSVG
                  value={state.qrCode}
                  size={220}
                  level="M"
                  includeMargin
                />
              )}
            </div>

            {/* Countdown */}
            {!isExpired && !isPaid && (
              <div className="payment-qr__countdown">
                <Statistic.Countdown
                  title="Thời gian còn lại"
                  value={deadline}
                  onFinish={handleCountdownFinish}
                  format="mm:ss"
                  prefix={<ClockCircleOutlined />}
                />
              </div>
            )}
          </Col>

          {/* Right Column: Manual Transfer Info */}
          <Col xs={24} md={14} className="payment-qr__col-right">
            <h3 className="payment-qr__section-title">
              Thông tin chuyển khoản
            </h3>
            <Descriptions
              bordered
              column={1}
              size="small"
              className="payment-qr__info"
            >
              {state.bankName && (
                <Descriptions.Item label="Ngân hàng">
                  <strong>{state.bankName}</strong>
                </Descriptions.Item>
              )}
              <Descriptions.Item label="Số tài khoản">
                <Typography.Text
                  copyable={{
                    text: state.accountNumber,
                    tooltips: ["Sao chép số tài khoản", "Đã sao chép"],
                  }}
                >
                  <strong>{state.accountNumber}</strong>
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="Chủ tài khoản">
                <strong>{state.accountName}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Số tiền thanh toán">
                <strong style={{ color: "#ff4d4f", fontSize: "16px" }}>
                  {formatCurrency(state.amount, state.currency)}
                </strong>
              </Descriptions.Item>
              <Descriptions.Item label="Nội dung chuyển khoản">
                <Typography.Text
                  copyable={{
                    text:
                      state.description || `Deposit Booking ${state.bookingCode}`,
                    tooltips: ["Sao chép nội dung", "Đã sao chép"],
                  }}
                >
                  <strong>
                    {state.description || `Deposit Booking ${state.bookingCode}`}
                  </strong>
                </Typography.Text>
              </Descriptions.Item>
            </Descriptions>
          </Col>
        </Row>

        {/* Actions */}
        <div className="payment-qr__actions">
          {isExpired ? (
            <Button type="primary" onClick={handleBackToLocations}>
              Quay về danh sách phòng
            </Button>
          ) : (
            <>
              {isMockModeEnabled() && !isPaid && (
                <Button
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  onClick={() => triggerMockPaymentSuccess(state.bookingCode)}
                  style={{
                    backgroundColor: "#16a34a",
                    borderColor: "#16a34a",
                    marginRight: 10,
                  }}
                >
                  Giả lập thanh toán thành công (Mock)
                </Button>
              )}
              <Button
                danger
                type="primary"
                icon={<CloseCircleOutlined />}
                loading={isCancelling}
                disabled={isPaid}
                onClick={handleCancelBooking}
              >
                Hủy đặt phòng
              </Button>
            </>
          )}
        </div>
      </Card>

      {/* Confirmation Modal on Page Leave */}
      <Modal
        title={
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <WarningOutlined style={{ color: "#ff4d4f", fontSize: "20px" }} />
            <span>Xác nhận hủy thanh toán cọc</span>
          </div>
        }
        open={isModalOpen}
        onOk={handleConfirmLeave}
        onCancel={handleCancelLeave}
        okText="Hủy thanh toán & Rời đi"
        cancelText="Tiếp tục thanh toán"
        okButtonProps={{ danger: true, loading: isCancellingLeave }}
        cancelButtonProps={{ type: "primary" }}
        centered
        maskClosable={false}
      >
        <p style={{ margin: "16px 0", fontSize: "15px", color: "#595959" }}>
          Hành động này sẽ hủy quá trình thanh toán cọc đơn đặt phòng của bạn.
          Bạn có chắc chắn muốn rời đi?
        </p>
      </Modal>
    </main>
  );
};

