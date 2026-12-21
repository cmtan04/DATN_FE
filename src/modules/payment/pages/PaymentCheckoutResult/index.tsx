import { useEffect, useState } from "react";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  LoadingOutlined,
  QrcodeOutlined,
} from "@ant-design/icons";
import { Button, Card, Result, Spin } from "antd";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { DigitalQrTicketModal } from "@modules/user/components/DigitalQrTicketModal";
import {
  BOOKING_STATUS,
  PAYMENT_STATUS_CODE,
  findBookingByExactCode,
} from "@shared/services/bookingHistory";
import type { PaymentCheckoutResultState } from "../../types";
import "./style.scss";

const toAbsolutePath = (path: string) =>
  path.startsWith("/") ? path : `/${path}`;

type VerificationState = "verifying" | "confirmed" | "failed" | "cancelled" | "unverified";

export const PaymentCheckoutResult = () => {
  const { token } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state as PaymentCheckoutResultState | null;
  const bookingCode =
    searchParams.get("bookingCode")?.trim() || state?.bookingCode?.trim() || "";

  const routeForcedStatus: VerificationState | null =
    token === "failed" || state?.status === "failed"
      ? "failed"
      : token === "cancel" || state?.status === "cancelled"
        ? "cancelled"
        : !bookingCode
          ? "unverified"
          : null;

  const [fetchedVerification, setFetchedVerification] = useState<{
    bookingCode: string;
    state: VerificationState;
  } | null>(null);
  const [isQrOpen, setIsQrOpen] = useState(false);

  useEffect(() => {
    if (routeForcedStatus !== null) return;

    const controller = new AbortController();

    findBookingByExactCode(bookingCode, controller.signal)
      .then((booking) => {
        if (controller.signal.aborted) return;
        let next: VerificationState = "unverified";
        if (
          booking &&
          (booking.status === BOOKING_STATUS.CONFIRMED ||
            booking.paymentStatus === PAYMENT_STATUS_CODE.PAID)
        ) {
          next = "confirmed";
        } else if (
          booking &&
          (booking.status === BOOKING_STATUS.CANCELLED ||
            booking.paymentStatus === PAYMENT_STATUS_CODE.CANCELLED)
        ) {
          next = "cancelled";
        } else if (
          booking &&
          (booking.paymentStatus === PAYMENT_STATUS_CODE.FAILED ||
            booking.paymentStatus === PAYMENT_STATUS_CODE.EXPIRED)
        ) {
          next = "failed";
        }
        setFetchedVerification({ bookingCode, state: next });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFetchedVerification({ bookingCode, state: "unverified" });
        }
      });

    return () => controller.abort();
  }, [bookingCode, routeForcedStatus]);

  const verification: VerificationState =
    routeForcedStatus ??
    (fetchedVerification?.bookingCode === bookingCode
      ? fetchedVerification.state
      : "verifying");

  const locationsPath = toAbsolutePath(ROUTER_PATH.LOCATIONS);
  const userBookingsPath = toAbsolutePath(ROUTER_PATH.USER_BOOKINGS);

  const getResultDetails = () => {
    if (verification === "verifying") {
      return {
        status: "info" as const,
        icon: <Spin indicator={<LoadingOutlined spin />} />,
        title: "Đang xác minh thanh toán...",
        subTitle: `Hệ thống đang kiểm tra trạng thái đơn ${bookingCode} từ máy chủ.`,
      };
    }

    if (verification === "confirmed") {
      return {
        status: "success" as const,
        icon: <CheckCircleOutlined />,
        title: "Thanh toán cọc thành công!",
        subTitle: `Mã đặt phòng ${bookingCode} đã được xác nhận từ hệ thống. Chúng tôi đã gửi email xác nhận chi tiết đến bạn.`,
      };
    }

    if (verification === "cancelled") {
      return {
        status: "warning" as const,
        icon: <ExclamationCircleOutlined />,
        title: "Thanh toán đã bị hủy",
        subTitle: "Giao dịch thanh toán cọc đã được hủy.",
      };
    }

    if (verification === "failed") {
      return {
        status: "error" as const,
        icon: <CloseCircleOutlined />,
        title: "Thanh toán thất bại hoặc đã hết hạn",
        subTitle:
          state?.message ||
          "Không thể hoàn tất giao dịch thanh toán. Vui lòng kiểm tra lịch sử đặt phòng.",
      };
    }

    return {
      status: "info" as const,
      icon: <ExclamationCircleOutlined />,
      title: "Chưa xác minh được thanh toán",
      subTitle: bookingCode
        ? `Đơn ${bookingCode} chưa được máy chủ xác nhận thanh toán. Vui lòng kiểm tra trạng thái trong lịch sử đặt phòng.`
        : "Thiếu mã đặt phòng để xác minh kết quả giao dịch. Vui lòng kiểm tra trong lịch sử đặt phòng.",
    };
  };

  const details = getResultDetails();

  return (
    <main className="payment-result">
      <Card className="payment-result__card">
        <Result
          status={details.status}
          icon={details.icon}
          title={details.title}
          subTitle={details.subTitle}
          extra={[
            ...(verification === "confirmed" && bookingCode
              ? [
                  <Button
                    key="qr-ticket"
                    type="primary"
                    icon={<QrcodeOutlined />}
                    onClick={() => setIsQrOpen(true)}
                  >
                    Xem vé QR
                  </Button>,
                ]
              : []),
            <Button
              key="bookings"
              type={verification === "confirmed" ? "default" : "primary"}
              onClick={() => navigate(userBookingsPath)}
            >
              Xem lịch sử đặt phòng
            </Button>,
            <Button key="home" onClick={() => navigate(locationsPath)}>
              Khám phá thêm phòng
            </Button>,
          ]}
        />
      </Card>
      <DigitalQrTicketModal
        open={isQrOpen}
        bookingCode={bookingCode || null}
        onClose={() => setIsQrOpen(false)}
      />
    </main>
  );
};

export default PaymentCheckoutResult;
