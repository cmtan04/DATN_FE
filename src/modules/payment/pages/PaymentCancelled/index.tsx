import { Button, Result } from "antd";
import { useLocation, useNavigate } from "react-router-dom";
import "./style.scss";

export const PaymentCancelled = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as {
    locationId?: string | number;
  } | null;

  const handleBackToRoom = () => {
    if (state?.locationId) {
      navigate(`/locations/${state.locationId}`);
    } else {
      navigate("/locations");
    }
  };

  const handleBackToHome = () => {
    navigate("/");
  };

  return (
    <div className="payment-cancelled">
      <Result
        status="warning"
        title="Bạn đã hủy giao dịch đặt phòng"
        subTitle="Đơn đặt phòng của bạn đã được hủy thành công."
        extra={[
          <Button key="back-room" type="primary" onClick={handleBackToRoom}>
            Quay về phòng
          </Button>,
          <Button key="back-home" onClick={handleBackToHome}>
            Về trang chủ
          </Button>,
        ]}
      />
    </div>
  );
};
