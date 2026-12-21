import { useState, useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Col,
  Descriptions,
  Modal,
  Result,
  Row,
  Spin,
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
import { isAxiosError } from "axios";
import { ROUTER_PATH } from "@app/router/routes";
import {
  BOOKING_STATUS,
  PAYMENT_STATUS_CODE,
  cancelBookingTransaction,
  findBookingByExactCode,
  type BookingHistoryItem,
} from "@shared/services/bookingHistory";
import { extractApiErrorMessage } from "@shared/utils/api-error";
import { getAccessToken } from "@shared/services/auth.storage";
import { isMockModeEnabled, triggerMockPaymentSuccess } from "@shared/services/mock";
import { createCheckout } from "../../api/payment.api";
import { usePaymentStream, usePaymentLeaveGuard } from "../../hooks";
import { PAYMENT_STATUS } from "../../types";
import type {
  CheckoutPaymentResponse,
  PaymentQRCodeState,
  PaymentStreamEvent,
} from "../../types";
import "./style.scss";

const formatCurrency = (amount: number, currency = "VND") =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: 0,
  }).format(amount);

const toAbsolutePath = (path: string) =>
  path.startsWith("/") ? path : `/${path}`;

type TerminalReason = "failed" | "cancelled" | "expired" | null;

const isClosedBooking = (booking: BookingHistoryItem) =>
  booking.status === BOOKING_STATUS.CANCELLED ||
  booking.status === BOOKING_STATUS.COMPLETED ||
  booking.paymentStatus === PAYMENT_STATUS_CODE.FAILED ||
  booking.paymentStatus === PAYMENT_STATUS_CODE.CANCELLED ||
  booking.paymentStatus === PAYMENT_STATUS_CODE.EXPIRED;

export const PaymentQRCode = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { message, modal } = AntdApp.useApp();

  const state = location.state as Partial<PaymentQRCodeState> & {
    note?: string;
  } | null;
  const bookingCode =
    searchParams.get("bookingCode")?.trim() || state?.bookingCode?.trim() || "";

  const [checkout, setCheckout] = useState<CheckoutPaymentResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(bookingCode));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);
  const [terminalReason, setTerminalReason] = useState<TerminalReason>(null);
  const [isPaid, setIsPaid] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [reloadSeq, setReloadSeq] = useState(0);

  // Prevent stale in-flight poll responses from re-opening a closed/expired QR
  const isClosedRef = useRef(false);

  const closeAs = useCallback((reason: TerminalReason, notice?: string) => {
    isClosedRef.current = true;
    setTerminalReason(reason);
    setCheckout(null);
    if (notice) message.warning(notice);
  }, [message]);

  const redirectToSuccess = useCallback(
    (code: string, orderCode?: number) => {
      isClosedRef.current = true;
      setIsPaid(true);
      setCheckout(null);
      message.success("Thanh toán thành công!");
      const checkoutPath = toAbsolutePath(
        ROUTER_PATH.PAYMENT_CHECKOUT.replace(":token", "success"),
      );
      navigate(`${checkoutPath}?bookingCode=${encodeURIComponent(code)}`, {
        replace: true,
        state: {
          status: "success",
          bookingCode: code,
          orderCode,
        },
      });
    },
    [message, navigate],
  );

  const orderCodeRef = useRef<number | undefined>(undefined);
  useEffect(() => {
    orderCodeRef.current = checkout?.orderCode;
  }, [checkout?.orderCode]);

  const reconcileBooking = useCallback(
    async (signal?: AbortSignal) => {
      if (!bookingCode || isClosedRef.current || !getAccessToken()) return;
      try {
        const booking = await findBookingByExactCode(bookingCode, signal);
        if (signal?.aborted || isClosedRef.current || !booking) return;

        if (
          booking.status === BOOKING_STATUS.CONFIRMED ||
          booking.paymentStatus === PAYMENT_STATUS_CODE.PAID
        ) {
          redirectToSuccess(bookingCode, orderCodeRef.current);
          return;
        }
        if (booking.paymentStatus === PAYMENT_STATUS_CODE.FAILED) {
          closeAs("failed", "Thanh toán thất bại.");
          return;
        }
        if (booking.paymentStatus === PAYMENT_STATUS_CODE.EXPIRED) {
          closeAs("expired", "Đã hết thời gian giữ chỗ thanh toán.");
          return;
        }
        if (
          booking.status === BOOKING_STATUS.CANCELLED ||
          booking.paymentStatus === PAYMENT_STATUS_CODE.CANCELLED
        ) {
          closeAs("cancelled", "Đơn đặt phòng đã bị hủy.");
        }
      } catch {
        // Ignore transient poll errors; next cycle or user retry handles it.
      }
    },
    [bookingCode, closeAs, redirectToSuccess],
  );

  // Initial load / reload recovery using bookingCode
  useEffect(() => {
    if (!bookingCode) return;

    const controller = new AbortController();
    isClosedRef.current = false;

    const run = async () => {
      setLoading(true);
      setErrorMessage(null);
      setIsConflict(false);
      setTerminalReason(null);
      try {
        const booking = await findBookingByExactCode(bookingCode, controller.signal);
        if (controller.signal.aborted) return;

        if (booking) {
          if (
            booking.status === BOOKING_STATUS.CONFIRMED ||
            booking.paymentStatus === PAYMENT_STATUS_CODE.PAID
          ) {
            redirectToSuccess(bookingCode);
            return;
          }
          if (isClosedBooking(booking)) {
            const reason: TerminalReason =
              booking.paymentStatus === PAYMENT_STATUS_CODE.FAILED
                ? "failed"
                : booking.paymentStatus === PAYMENT_STATUS_CODE.EXPIRED
                  ? "expired"
                  : "cancelled";
            closeAs(reason);
            return;
          }
        }

        const data = await createCheckout({
          bookingCode,
          note: state?.note,
        });
        if (controller.signal.aborted || isClosedRef.current) return;

        const deadlineMs = data.holdExpiresAt ? Date.parse(data.holdExpiresAt) : NaN;
        if (Number.isFinite(deadlineMs) && deadlineMs <= Date.now()) {
          closeAs("expired", "Đơn đặt phòng đã hết thời gian giữ chỗ 10 phút.");
          return;
        }

        setCheckout(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        if (isAxiosError(err)) {
          const status = err.response?.status;
          const msg = extractApiErrorMessage(
            err,
            "Không thể khởi tạo mã QR thanh toán.",
          );
          if (status === 409) {
            setIsConflict(true);
            setErrorMessage(
              "Đang xử lý yêu cầu thanh toán trước đó. Vui lòng thử lại sau giây lát.",
            );
            return;
          }
          if (status === 400 && /hết thời gian|hết hạn|expired/i.test(msg)) {
            closeAs("expired", msg);
            return;
          }
          setErrorMessage(msg);
          return;
        }
        setErrorMessage("Không thể khởi tạo mã QR thanh toán. Vui lòng thử lại.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void run();
    return () => controller.abort();
  }, [bookingCode, closeAs, redirectToSuccess, reloadSeq, state?.note]);

  const handleStatusChange = useCallback(
    (event: PaymentStreamEvent) => {
      if (isClosedRef.current) return;

      const isPaidStatus =
        event.paymentStatus === PAYMENT_STATUS.PAID ||
        event.paymentStatus === PAYMENT_STATUS_CODE.PAID;
      if (isPaidStatus) {
        redirectToSuccess(bookingCode, checkout?.orderCode);
        return;
      }

      if (
        event.paymentStatus === PAYMENT_STATUS.FAILED ||
        event.paymentStatus === PAYMENT_STATUS_CODE.FAILED
      ) {
        closeAs("failed", "Thanh toán thất bại.");
        return;
      }

      if (
        event.paymentStatus === PAYMENT_STATUS.EXPIRED ||
        event.paymentStatus === PAYMENT_STATUS_CODE.EXPIRED
      ) {
        closeAs("expired", "Đã hết thời gian giữ chỗ thanh toán.");
        return;
      }

      if (
        event.paymentStatus === PAYMENT_STATUS.CANCELLED ||
        event.paymentStatus === PAYMENT_STATUS_CODE.CANCELLED ||
        event.bookingStatus === BOOKING_STATUS.CANCELLED
      ) {
        closeAs("cancelled", "Đơn đặt phòng đã bị hủy.");
      }
    },
    [bookingCode, checkout?.orderCode, closeAs, redirectToSuccess],
  );

  const isActiveQr = Boolean(checkout?.paymentId) && !terminalReason && !isPaid;

  usePaymentStream({
    enabled: isActiveQr,
    paymentId: checkout?.paymentId,
    onStatusChange: handleStatusChange,
    onOpen: () => {
      void reconcileBooking();
    },
  });

  // Fallback polling every 5 seconds while QR is active
  useEffect(() => {
    if (!isActiveQr) return;
    const timer = window.setInterval(() => {
      if (!getAccessToken() || isClosedRef.current) {
        window.clearInterval(timer);
        return;
      }
      void reconcileBooking();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isActiveQr, reconcileBooking]);

  const {
    isModalOpen,
    handleConfirmLeave,
    handleCancelLeave,
  } = usePaymentLeaveGuard({
    enabled: isActiveQr,
    bookingCode,
    locationId: state?.locationId,
  });

  const holdDeadlineMs = checkout?.holdExpiresAt
    ? Date.parse(checkout.holdExpiresAt)
    : null;
  const hasValidDeadline =
    holdDeadlineMs !== null && Number.isFinite(holdDeadlineMs);

  const handleCountdownFinish = () => {
    void reconcileBooking().finally(() => {
      if (!isClosedRef.current) {
        closeAs("expired", "Đã hết thời gian giữ chỗ 10 phút.");
      }
    });
  };

  const handleCancelBooking = () => {
    if (!bookingCode) return;
    modal.confirm({
      title: "Hủy đơn đặt phòng?",
      content: "Phòng đang giữ chỗ sẽ được giải phóng ngay sau khi hủy.",
      okText: "Xác nhận hủy",
      cancelText: "Quay lại",
      okButtonProps: { danger: true },
      onOk: async () => {
        setIsCancelling(true);
        try {
          await cancelBookingTransaction({
            bookingCode,
            reason: "Khách hàng hủy đặt phòng tại màn hình thanh toán",
          });
          isClosedRef.current = true;
          setTerminalReason("cancelled");
          setCheckout(null);
          message.success("Đã hủy đặt phòng thành công.");
          navigate(toAbsolutePath(ROUTER_PATH.PAYMENT_CANCELLED), {
            replace: true,
            state: { locationId: state?.locationId },
          });
        } catch (err) {
          if (isAxiosError(err) && err.response?.status === 502) {
            const reloaded = await findBookingByExactCode(bookingCode).catch(() => null);
            if (reloaded?.status === BOOKING_STATUS.CANCELLED) {
              isClosedRef.current = true;
              setTerminalReason("cancelled");
              setCheckout(null);
              message.warning(
                "Đơn đã được hủy. Liên kết thanh toán đang được đóng lại tự động.",
              );
              navigate(toAbsolutePath(ROUTER_PATH.PAYMENT_CANCELLED), {
                replace: true,
                state: { locationId: state?.locationId },
              });
              return;
            }
            if (
              reloaded &&
              (reloaded.status === BOOKING_STATUS.CONFIRMED ||
                reloaded.paymentStatus === PAYMENT_STATUS_CODE.PAID)
            ) {
              redirectToSuccess(bookingCode, orderCodeRef.current);
              return;
            }
          }
          message.error(
            extractApiErrorMessage(err, "Không thể hủy đặt phòng. Vui lòng thử lại."),
          );
        } finally {
          setIsCancelling(false);
        }
      },
    });
  };

  const handleBackToLocations = () => {
    navigate(toAbsolutePath(ROUTER_PATH.LOCATIONS));
  };

  if (!bookingCode) {
    return (
      <main className="payment-qr">
        <Card className="payment-qr__card">
          <Result
            status="warning"
            title="Thiếu mã đặt phòng"
            subTitle="Vui lòng chọn lại đơn đặt phòng từ lịch sử để tiếp tục thanh toán."
            extra={[
              <Button
                key="bookings"
                type="primary"
                onClick={() => navigate(toAbsolutePath(ROUTER_PATH.USER_BOOKINGS))}
              >
                Xem lịch sử đặt phòng
              </Button>,
              <Button key="locations" onClick={handleBackToLocations}>
                Khám phá phòng
              </Button>,
            ]}
          />
        </Card>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="payment-qr">
        <Card className="payment-qr__card">
          <div style={{ textAlign: "center", padding: "48px 0" }}>
            <Spin size="large" />
            <p style={{ marginTop: 16 }}>Đang tải thông tin thanh toán VietQR...</p>
          </div>
        </Card>
      </main>
    );
  }

  if (terminalReason) {
    const labelMap: Record<Exclude<TerminalReason, null>, { title: string; subTitle: string }> = {
      expired: {
        title: "Hết thời gian thanh toán giữ chỗ",
        subTitle: "Đơn đặt phòng đã hết thời gian giữ chỗ 10 phút. Vui lòng đặt lại.",
      },
      failed: {
        title: "Thanh toán thất bại",
        subTitle: "Giao dịch không thành công. Thông tin QR và chuyển khoản đã được ẩn.",
      },
      cancelled: {
        title: "Đơn đặt phòng đã bị hủy",
        subTitle: "Đơn đặt phòng này đã đóng và không thể tiếp tục thanh toán.",
      },
    };
    const info = labelMap[terminalReason];
    return (
      <main className="payment-qr">
        <Card className="payment-qr__card">
          <Result
            status={terminalReason === "cancelled" ? "warning" : "error"}
            title={info.title}
            subTitle={info.subTitle}
            extra={[
              <Button key="locations" type="primary" onClick={handleBackToLocations}>
                Quay lại danh sách phòng
              </Button>,
              <Button
                key="bookings"
                onClick={() => navigate(toAbsolutePath(ROUTER_PATH.USER_BOOKINGS))}
              >
                Xem lịch sử đặt phòng
              </Button>,
            ]}
          />
        </Card>
      </main>
    );
  }

  if (errorMessage || !checkout) {
    return (
      <main className="payment-qr">
        <Card className="payment-qr__card">
          <Result
            status={isConflict ? "info" : "error"}
            title={
              isConflict
                ? "Đang xử lý yêu cầu thanh toán"
                : "Không thể tải mã QR thanh toán"
            }
            subTitle={errorMessage || "Vui lòng thử lại sau."}
            extra={[
              <Button
                key="retry"
                type="primary"
                onClick={() => setReloadSeq((n) => n + 1)}
              >
                Thử lại
              </Button>,
              <Button
                key="bookings"
                onClick={() => navigate(toAbsolutePath(ROUTER_PATH.USER_BOOKINGS))}
              >
                Xem lịch sử đặt phòng
              </Button>,
            ]}
          />
        </Card>
      </main>
    );
  }

  const displayDeposit = checkout.depositAmount ?? checkout.ammount;

  return (
    <main className="payment-qr">
      <Card className="payment-qr__card">
        <div className="payment-qr__header">
          <h2 className="payment-qr__title">Thanh toán đơn đặt phòng</h2>
          <p className="payment-qr__subtitle">
            Sử dụng ứng dụng ngân hàng hoặc ví điện tử để quét mã QR hoặc nhập
            thông tin chuyển khoản.
          </p>
        </div>

        <Alert
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          title="Vui lòng giữ đúng số tiền và nội dung chuyển khoản để hệ thống tự động xác nhận."
          className="payment-qr__notice"
        />

        {isMockModeEnabled() && (
          <Alert
            type="success"
            showIcon
            title="Mock Mode: Thanh toán VietQR giả lập"
            description="Nhấn nút bên dưới để mô phỏng PayOS webhook xác nhận thanh toán thành công qua SSE."
            action={
              <Button
                type="primary"
                size="small"
                icon={<CheckCircleOutlined />}
                onClick={() =>
                  triggerMockPaymentSuccess(bookingCode)
                }
              >
                Giả lập thanh toán thành công
              </Button>
            }
            className="payment-qr__notice"
          />
        )}

        <div className="payment-qr__countdown-wrapper">
          {hasValidDeadline && (
            <Statistic.Timer
              type="countdown"
              title={
                <span className="payment-qr__countdown-label">
                  <ClockCircleOutlined /> Thời gian giữ chỗ còn lại
                </span>
              }
              value={holdDeadlineMs}
              format="mm:ss"
              onFinish={handleCountdownFinish}
              valueStyle={{
                color: "#e11d48",
                fontWeight: 700,
                fontSize: "1.5rem",
              }}
            />
          )}
        </div>

        <Row gutter={[24, 24]} className="payment-qr__content">
          <Col xs={24} md={10} className="payment-qr__qr-col">
            <div className="payment-qr__qr-box">
              <QRCodeSVG
                value={checkout.qrCode}
                size={210}
                level="M"
                includeMargin
              />
            </div>
            <Typography.Text type="secondary" className="payment-qr__qr-hint">
              Quét bằng app ngân hàng hỗ trợ VietQR
            </Typography.Text>
          </Col>

          <Col xs={24} md={14} className="payment-qr__info-col">
            <Descriptions
              column={1}
              bordered
              size="small"
              className="payment-qr__descriptions"
            >
              <Descriptions.Item label="Mã đặt phòng">
                <strong>{bookingCode}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Mã đơn thanh toán">
                <strong>{checkout.orderCode}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Tiền cọc cần thanh toán">
                <strong className="payment-qr__amount">
                  {formatCurrency(displayDeposit, "VND")}
                </strong>
              </Descriptions.Item>
              {checkout.bankName && (
                <Descriptions.Item label="Ngân hàng">
                  {checkout.bankName}
                </Descriptions.Item>
              )}
              <Descriptions.Item label="Số tài khoản">
                <Typography.Text copyable={{ text: checkout.accountNumber }}>
                  <strong>{checkout.accountNumber}</strong>
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="Chủ tài khoản">
                {checkout.accountName}
              </Descriptions.Item>
              {checkout.description && (
                <Descriptions.Item label="Nội dung CK">
                  <Typography.Text copyable={{ text: checkout.description }}>
                    <strong>{checkout.description}</strong>
                  </Typography.Text>
                </Descriptions.Item>
              )}
            </Descriptions>
          </Col>
        </Row>

        <div className="payment-qr__actions">
          <Button
            danger
            icon={<CloseCircleOutlined />}
            loading={isCancelling}
            onClick={handleCancelBooking}
          >
            Hủy đơn đặt phòng
          </Button>
          <Button onClick={handleBackToLocations}>
            Khám phá phòng khác
          </Button>
        </div>
      </Card>

      <Modal
        open={isModalOpen}
        title={
          <span>
            <WarningOutlined style={{ color: "#faad14", marginRight: 8 }} />
            Rời khỏi trang thanh toán?
          </span>
        }
        onCancel={handleCancelLeave}
        footer={[
          <Button key="stay" type="primary" onClick={handleCancelLeave}>
            Ở lại thanh toán
          </Button>,
          <Button key="leave" onClick={handleConfirmLeave}>
            Rời trang (giữ đơn)
          </Button>,
        ]}
      >
        <p>
          Phòng của bạn vẫn được giữ chỗ cho đến khi hết hạn. Bạn có thể quay lại
          tiếp tục thanh toán trong mục <strong>Đơn đặt phòng của tôi</strong>.
        </p>
      </Modal>
    </main>
  );
};

export default PaymentQRCode;
