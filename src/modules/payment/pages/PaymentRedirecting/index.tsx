import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Spin } from "antd";
import { LoadingOutlined } from "@ant-design/icons";
import { userApi } from "@modules/user/api/user.api";
import "./style.scss";

export const PaymentRedirecting = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as {
    checkoutUrl?: string;
    bookingId?: string | number;
    locationId?: string | number;
  } | null;

  const [seconds, setSeconds] = useState(3);
  const [isCancelling, setIsCancelling] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!state || !state.checkoutUrl || !state.bookingId) {
      navigate("/", { replace: true });
      return;
    }

    timerRef.current = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          window.location.href = state.checkoutUrl!;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [state, navigate]);

  const handleCancelBooking = async () => {
    // Clear/stop the redirect timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setIsCancelling(true);
    try {
      if (state?.bookingId) {
        await userApi.cancelBooking(state.bookingId);
      }
    } catch (error) {
      console.error("Lỗi khi hủy đặt phòng:", error);
    } finally {
      setIsCancelling(false);
      navigate("/payment/cancelled", {
        state: {
          locationId: state?.locationId,
        },
      });
    }
  };

  const handleDirectNavigate = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    window.location.href = state.checkoutUrl!;
  };

  if (!state || !state.checkoutUrl || !state.bookingId) {
    return null;
  }
  return (
    <div className="payment-redirecting">
      <div className="payment-redirecting__spinner">
        <Spin indicator={<LoadingOutlined style={{ fontSize: 48 }} spin />} />
      </div>
      <h1 className="payment-redirecting__title">
        Đang chuyển bạn sang trang thanh toán...
      </h1>
      <p className="payment-redirecting__countdown">
        Hệ thống sẽ tự động chuyển hướng sau {seconds} giây.
      </p>
      <div className="payment-redirecting__actions">
        <Button danger type="primary" onClick={handleCancelBooking}>
          Hủy đặt phòng
        </Button>
        <Button type="primary" onClick={handleDirectNavigate}>
          Chuyển sang trang thanh toán
        </Button>
      </div>
    </div>
  );
};
