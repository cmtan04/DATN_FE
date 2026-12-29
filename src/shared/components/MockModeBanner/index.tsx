import { useState } from "react";
import { App as AntdApp, Button, Space, Tag, Tooltip } from "antd";
import {
  BellOutlined,
  CheckCircleOutlined,
  CloseOutlined,
  ExperimentOutlined,
  QrcodeOutlined,
  ReloadOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import {
  demoLoginAsCustomer,
  isMockModeEnabled,
  pushMockNotification,
  resetPortalMockData,
  triggerMockPaymentSuccess,
} from "@shared/services/mock";
import type { PaymentQRCodeState } from "@modules/payment/types";

export const MockModeBanner = () => {
  const { message, notification } = AntdApp.useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(true);

  if (!isMockModeEnabled()) {
    return null;
  }

  const isOnQrPage = location.pathname.includes("/payment/qr-code");

  const handleDemoLogin = () => {
    const user = demoLoginAsCustomer();
    message.success(`Đã đăng nhập demo: ${user.profile.fullName}`);
    window.location.reload();
  };

  const handleDemoVietQr = () => {
    if (isOnQrPage) {
      triggerMockPaymentSuccess();
      message.success("Đã giả lập thanh toán VietQR thành công (Mock SSE).");
      return;
    }

    demoLoginAsCustomer();
    const state: PaymentQRCodeState = {
      qrCode:
        "00020101021238570010A000000727012700069704220113STAYHUBDEMO530370454062670005802VN6304MOCK",
      orderCode: 882026,
      bookingCode: "SHB-20261221-DEMO",
      amount: 267000,
      currency: "VND",
      locationId: 1,
      accountName: "CONG TY STAYHUB DEMO",
      accountNumber: "0988776655",
      bankName: "MB Bank (Mock)",
      description: "Coc dat phong SHB-20261221-DEMO",
    };
    navigate(ROUTER_PATH.PAYMENT_QR_CODE, { state });
  };

  const handlePushNotif = () => {
    const item = pushMockNotification();
    notification.info({
      title: item.title,
      description: item.message,
      placement: "topRight",
    });
  };

  const handleReset = () => {
    resetPortalMockData();
    message.success("Đã khôi phục dữ liệu mẫu.");
    window.location.reload();
  };

  if (collapsed) {
    return (
      <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 1200 }}>
        <Tooltip title="Mở công cụ Mock Demo">
          <Button
            type="primary"
            icon={<ExperimentOutlined />}
            onClick={() => setCollapsed(false)}
            style={{
              backgroundColor: "#18181b",
              borderColor: "#18181b",
              boxShadow: "0 8px 24px rgba(9, 9, 11, 0.25)",
            }}
          >
            Mock Demo
          </Button>
        </Tooltip>
      </div>
    );
  }

  return (
    <div
      data-testid="mock-mode-banner"
      style={{
        position: "fixed",
        bottom: 20,
        right: 20,
        zIndex: 1200,
        background: "#09090b",
        color: "#fafafa",
        border: "1px solid #27272a",
        borderRadius: 14,
        padding: "12px 14px",
        boxShadow: "0 16px 40px rgba(9, 9, 11, 0.35)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        maxWidth: 320,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Tag
          icon={<ExperimentOutlined />}
          color="#e11d48"
          style={{ margin: 0, fontWeight: 600, border: "none" }}
        >
          MOCK MODE · OTP 123456
        </Tag>
        <Button
          size="small"
          type="text"
          icon={<CloseOutlined style={{ color: "#a1a1aa" }} />}
          onClick={() => setCollapsed(true)}
          aria-label="Thu gọn thanh Mock Mode"
        />
      </div>

      <Space wrap size={6}>
        <Button
          size="small"
          icon={<UserOutlined />}
          onClick={handleDemoLogin}
          style={{ background: "#e11d48", color: "#fff", borderColor: "#e11d48" }}
        >
          Demo Customer
        </Button>
        <Button
          size="small"
          icon={isOnQrPage ? <CheckCircleOutlined /> : <QrcodeOutlined />}
          onClick={handleDemoVietQr}
          style={{ background: "#16a34a", color: "#fff", borderColor: "#16a34a" }}
        >
          {isOnQrPage ? "Giả lập VietQR OK" : "Demo VietQR"}
        </Button>
        <Button size="small" icon={<BellOutlined />} onClick={handlePushNotif}>
          Bắn thông báo
        </Button>
        <Button size="small" icon={<ReloadOutlined />} onClick={handleReset}>
          Reset data
        </Button>
      </Space>
    </div>
  );
};
