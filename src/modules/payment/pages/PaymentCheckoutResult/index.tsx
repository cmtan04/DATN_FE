import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import { Button, Card, Result } from "antd";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import type { PaymentCheckoutResultState } from "../../types";
import "./style.scss";

const toAbsolutePath = (path: string) =>
  path.startsWith("/") ? path : `/${path}`;

export const PaymentCheckoutResult = () => {
  const { token } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state as PaymentCheckoutResultState | null;

  const isSuccess = token === "success" || state?.status === "success";
  const isFailed = token === "failed" || state?.status === "failed";
  const isCancelled = token === "cancel" || state?.status === "cancelled";

  const locationsPath = toAbsolutePath(ROUTER_PATH.LOCATIONS);
  const userBookingsPath = toAbsolutePath(ROUTER_PATH.USER_BOOKINGS);

  const getResultDetails = () => {
    if (isSuccess) {
      return {
        status: "success" as const,
        icon: <CheckCircleOutlined />,
        title: "Thanh toán cọc thành công!",
        subTitle: state?.bookingCode
          ? `Mã đặt phòng ${state.bookingCode} của bạn đã được xác nhận. Chúng tôi đã gửi email xác nhận chi tiết đến bạn.`
          : "Đơn đặt phòng của bạn đã được xác nhận thành công.",
      };
    }

    if (isCancelled) {
      return {
        status: "warning" as const,
        icon: <ExclamationCircleOutlined />,
        title: "Thanh toán đã bị hủy",
        subTitle: "Giao dịch thanh toán cọc đã được hủy theo yêu cầu.",
      };
    }

    if (isFailed) {
      return {
        status: "error" as const,
        icon: <CloseCircleOutlined />,
        title: "Thanh toán thất bại",
        subTitle:
          state?.message ||
          "Không thể hoàn tất giao dịch thanh toán. Vui lòng thử lại sau.",
      };
    }

    return {
      status: "info" as const,
      title: "Thông tin giao dịch",
      subTitle: "Trạng thái giao dịch đặt phòng của bạn.",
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
            <Button
              key="bookings"
              type="primary"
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
    </main>
  );
};

export default PaymentCheckoutResult;

