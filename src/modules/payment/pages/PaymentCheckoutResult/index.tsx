import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { Alert, Button, Card, Descriptions, Result, Spin } from "antd";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { getPaymentErrorMessage } from "../../utils/paymentErrors";
import { usePaymentCheckUpdate } from "../../hooks/usePaymentCheckUpdate";
import { BOOKING_STATUS, PAYMENT_STATUS } from "../../types";
import type { PaymentCheckUpdateResponse } from "../../types";
import "./style.scss";

const toAbsolutePath = (path: string) =>
  path.startsWith("/") ? path : `/${path}`;

const formatCurrency = (amount: number, currency: string) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: 0,
  }).format(amount);

const getResultCopy = (payment: PaymentCheckUpdateResponse) => {
  if (
    payment.paymentStatus === PAYMENT_STATUS.PAID &&
    payment.bookingStatus === BOOKING_STATUS.CONFIRMED
  ) {
    return {
      status: "success" as const,
      icon: <CheckCircleOutlined />,
      title: "Thanh toán thành công",
      subTitle: "Đơn đặt phòng của bạn đã được xác nhận.",
    };
  }

  if (payment.paymentStatus === PAYMENT_STATUS.UNPAID) {
    return {
      status: "info" as const,
      icon: <ClockCircleOutlined />,
      title: "Thanh toán đang chờ",
      subTitle: "Giao dịch chưa hoàn tất. Bạn có thể mở lại cổng thanh toán.",
    };
  }

  if (payment.paymentStatus === PAYMENT_STATUS.CANCELLED) {
    return {
      status: "warning" as const,
      icon: <CloseCircleOutlined />,
      title: "Thanh toán đã bị hủy",
      subTitle: "",
    };
  }

  if (payment.paymentStatus === PAYMENT_STATUS.EXPIRED) {
    return {
      status: "warning" as const,
      icon: <ExclamationCircleOutlined />,
      title: "Thanh toán đã hết hạn",
      subTitle: "Liên kết thanh toán không còn hiệu lực.",
    };
  }

  if (payment.paymentStatus === PAYMENT_STATUS.FAILED) {
    return {
      status: "error" as const,
      icon: <CloseCircleOutlined />,
      title: "Thanh toán thất bại",
      subTitle: "Không thể hoàn tất giao dịch thanh toán.",
    };
  }

  return {
    status: "info" as const,
    icon: <ClockCircleOutlined />,
    title: "Trạng thái thanh toán",
    subTitle: "Hệ thống đã ghi nhận trạng thái mới nhất của giao dịch.",
  };
};

export const PaymentCheckoutResult = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isCancelled = searchParams.get("cancel") === "true";
  const { data, error, isError, isFetching, refetch } = usePaymentCheckUpdate(
    token,
    isCancelled,
  );
  const locationsPath = toAbsolutePath(ROUTER_PATH.LOCATIONS);
  const userBookingsPath = toAbsolutePath(ROUTER_PATH.USER_BOOKINGS);

  const openCheckout = (checkoutUrl?: string | null) => {
    if (!checkoutUrl) return;

    window.open(checkoutUrl, "_blank");
  };

  if (!token) {
    return (
      <main className="payment-result">
        <Result
          status="404"
          title="Khong tim thay giao dich"
          subTitle="Duong dan thanh toan khong hop le."
          extra={
            <Button type="primary" onClick={() => navigate(locationsPath)}>
              Ve danh sach phong
            </Button>
          }
        />
      </main>
    );
  }

  if (isFetching && !data) {
    return (
      <main className="payment-result">
        <div className="payment-result__state">
          <Spin />
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="payment-result">
        <Result
          status="error"
          title="Khong the kiem tra thanh toan"
          subTitle={getPaymentErrorMessage(error)}
          extra={[
            <Button
              key="retry"
              icon={<ReloadOutlined />}
              type="primary"
              loading={isFetching}
              onClick={() => void refetch()}
            >
              Thu lai
            </Button>,
            <Button key="locations" onClick={() => navigate(locationsPath)}>
              Ve danh sach phong
            </Button>,
          ]}
        />
      </main>
    );
  }

  if (!data) {
    return (
      <main className="payment-result">
        <Result
          status="info"
          title="Chua co du lieu thanh toan"
          extra={
            <Button type="primary" onClick={() => navigate(locationsPath)}>
              Ve danh sach phong
            </Button>
          }
        />
      </main>
    );
  }

  const resultCopy = getResultCopy(data);
  const canResumeCheckout = Boolean(
    data.checkoutUrl && data.paymentStatus === PAYMENT_STATUS.UNPAID,
  );
  const isPaidConfirmed =
    data.paymentStatus === PAYMENT_STATUS.PAID &&
    data.bookingStatus === BOOKING_STATUS.CONFIRMED;

  return (
    <main className="payment-result">
      <Card className="payment-result__card">
        <Result
          status={resultCopy.status}
          icon={resultCopy.icon}
          title={resultCopy.title}
          subTitle={resultCopy.subTitle}
          extra={[
            <Button
              key="bookings"
              type="primary"
              onClick={() => navigate("/user/bookings")}
            >
              Xem lịch sử đặt phòng
            </Button>,
            <Button key="home" onClick={() => navigate("/locations")}>
              Khám phá thêm phòng
            </Button>,
          ].filter(Boolean)}
        />

        {canResumeCheckout && (
          <Alert
            showIcon
            type="info"
            message="Bạn có thể mở lại cổng thanh toán để hoàn tất giao dịch."
            action={
              <Button
                type="primary"
                size="small"
                onClick={() => openCheckout(data.checkoutUrl)}
                disabled={!data.checkoutUrl}
              >
                Mở cổng thanh toán
              </Button>
            }
            className="payment-result__alert"
          />
        )}

        {!data.checkoutUrl ? (
          <Alert
            showIcon
            type="warning"
            message="Giao dịch chưa có liên kết thanh toán để mở lại."
            className="payment-result__alert"
          />
        ) : null}
      </Card>
    </main>
  );
};
