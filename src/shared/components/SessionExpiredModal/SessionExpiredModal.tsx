import { ClockCircleOutlined, LoginOutlined, UserOutlined } from "@ant-design/icons";
import { Button, Modal, Space, Typography } from "antd";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@/app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import "./sessionExpiredModal.scss";

export interface SessionExpiredModalProps {
  /**
   * Tuỳ chọn callback khi bấm tiếp tục ở chế độ khách
   */
  onContinueAsGuest?: () => void;
}

const PROTECTED_PREFIXES = [
  "/user",
  "/profile",
  "/checkout",
  "/payment",
  "/chat",
];

const isProtectedRoute = (pathname: string): boolean => {
  if (pathname.includes("/booking")) return true;
  return PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
};

export const SessionExpiredModal = ({
  onContinueAsGuest,
}: SessionExpiredModalProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isSessionExpiredOpen, closeSessionExpiredModal } = useAuth();

  const handleSignIn = () => {
    closeSessionExpiredModal();
    navigate(ROUTER_PATH.SIGNIN, {
      state: { from: location },
    });
  };

  const handleGuest = () => {
    closeSessionExpiredModal();
    onContinueAsGuest?.();

    if (isProtectedRoute(location.pathname)) {
      navigate(ROUTER_PATH.HOME, { replace: true });
    }
  };

  return (
    <Modal
      open={isSessionExpiredOpen}
      footer={null}
      centered
      closable={false}
      maskClosable={false}
      keyboard={false}
      className="session-expired-modal"
      width={460}
    >
      <div className="session-expired-modal__container">
        <div className="session-expired-modal__icon-wrapper">
          <ClockCircleOutlined className="session-expired-modal__icon" />
        </div>

        <Typography.Title level={4} className="session-expired-modal__title">
          Phiên đăng nhập đã hết hạn
        </Typography.Title>

        <Typography.Paragraph className="session-expired-modal__description">
          Phiên làm việc của bạn đã hết hạn để bảo mật thông tin. Vui lòng đăng
          nhập lại để tiếp tục sử dụng đầy đủ các tính năng hoặc chọn tiếp tục ở
          chế độ khách.
        </Typography.Paragraph>

        <Space
          direction="vertical"
          size={12}
          className="session-expired-modal__actions"
        >
          <Button
            type="primary"
            size="large"
            block
            icon={<LoginOutlined />}
            onClick={handleSignIn}
            className="session-expired-modal__btn-primary"
          >
            Đăng nhập lại
          </Button>

          <Button
            type="default"
            size="large"
            block
            icon={<UserOutlined />}
            onClick={handleGuest}
            className="session-expired-modal__btn-guest"
          >
            Tiếp tục ở chế độ khách
          </Button>
        </Space>
      </div>
    </Modal>
  );
};
