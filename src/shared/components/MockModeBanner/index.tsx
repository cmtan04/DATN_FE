import { useState } from "react";
import { App as AntdApp, Button, Space, Tag, Tooltip } from "antd";
import {
  BellOutlined,
  CheckCircleOutlined,
  CloseOutlined,
  ExperimentOutlined,
  ReloadOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  demoLoginAsCustomer,
  isMockModeEnabled,
  pushMockNotification,
  resetPortalMockData,
  triggerMockPaymentSuccess,
} from "@shared/services/mock";

export const MockModeBanner = () => {
  const { message } = AntdApp.useApp();
  const [collapsed, setCollapsed] = useState(false);

  if (!isMockModeEnabled()) {
    return null;
  }

  if (collapsed) {
    return (
      <div
        style={{
          position: "fixed",
          bottom: 16,
          right: 16,
          zIndex: 1200,
        }}
      >
        <Tooltip title="Mở bảng điều khiển Mock Mode">
          <Button
            type="primary"
            icon={<ExperimentOutlined />}
            onClick={() => setCollapsed(false)}
            style={{ backgroundColor: "#0f766e", borderColor: "#0f766e" }}
          >
            Mock Mode
          </Button>
        </Tooltip>
      </div>
    );
  }

  const handleDemoLogin = () => {
    const user = demoLoginAsCustomer();
    message.success(`Đã đăng nhập demo: ${user.fullName}`);
    window.location.reload();
  };

  const handleTriggerPayment = () => {
    triggerMockPaymentSuccess();
    message.success("Đã bắn sự kiện thanh toán VietQR thành công (Mock SSE).");
  };

  const handlePushNotif = () => {
    pushMockNotification();
    message.info("Đã đẩy thông báo mới (Mock SSE).");
  };

  const handleReset = () => {
    resetPortalMockData();
    message.success("Đã khôi phục dữ liệu mẫu StayHub.");
    window.location.reload();
  };

  return (
    <div
      data-testid="mock-mode-banner"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 1100,
        background: "#0f172a",
        color: "#f8fafc",
        borderBottom: "1px solid #1e293b",
        padding: "6px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
        fontSize: 13,
      }}
    >
      <Space size={8} wrap>
        <Tag
          icon={<ExperimentOutlined />}
          color="#f97316"
          style={{ margin: 0, fontWeight: 600, border: "none" }}
        >
          MOCK MODE
        </Tag>
        <span style={{ color: "#cbd5e1" }}>
          Đang dùng dữ liệu mẫu offline (`VITE_USE_MOCK=true`, OTP demo:{" "}
          <strong style={{ color: "#fff" }}>123456</strong>).
        </span>
      </Space>

      <Space size={6} wrap>
        <Button
          size="small"
          icon={<UserOutlined />}
          onClick={handleDemoLogin}
          style={{ background: "#0f766e", color: "#fff", borderColor: "#0f766e" }}
        >
          Demo Customer
        </Button>
        <Button
          size="small"
          icon={<CheckCircleOutlined />}
          onClick={handleTriggerPayment}
          style={{ background: "#16a34a", color: "#fff", borderColor: "#16a34a" }}
        >
          Giả lập VietQR OK
        </Button>
        <Button size="small" icon={<BellOutlined />} onClick={handlePushNotif}>
          Bắn thông báo
        </Button>
        <Button size="small" icon={<ReloadOutlined />} onClick={handleReset}>
          Reset data
        </Button>
        <Button
          size="small"
          type="text"
          icon={<CloseOutlined style={{ color: "#94a3b8" }} />}
          onClick={() => setCollapsed(true)}
          aria-label="Thu gọn thanh Mock Mode"
        />
      </Space>
    </div>
  );
};
