import { useState } from "react";
import { Alert, App, Badge, Button, Empty, Popover, Space, Typography } from "antd";
import { BellOutlined } from "@ant-design/icons";
import { useMarkNotificationRead, useNotifications } from "@/modules/user/hooks/useNotifications";
import type { NotificationItem } from "@/modules/user/type";
import "./style.scss";

const typeLabels = new Map<string, string>([
  ["BOOKING_CREATED", "Đặt phòng"],
  ["PAYMENT_SUCCEEDED", "Thanh toán"],
  ["HOLD_EXPIRED", "Hết hạn giữ chỗ"],
  ["BOOKING_CANCELLED", "Hủy đặt phòng"],
  ["REFUND_REQUESTED", "Yêu cầu hoàn tiền"],
  ["REVIEW_REPLIED", "Phản hồi đánh giá"],
  ["REFUND_DECIDED", "Kết quả hoàn tiền"],
  ["REFUND_BANK_INFO_REQUIRED", "Cập nhật tài khoản nhận tiền"],
  ["BOOKING_NO_SHOW", "Khách không đến"],
  ["NO_SHOW_DECIDED", "Kết quả xem xét"],
  ["BOOKING_CHECKED_IN", "Nhận phòng"],
  ["BOOKING_COMPLETED", "Hoàn thành"],
  ["QUESTION_ANSWERED", "Trả lời câu hỏi"],
  ["QUESTION_CREATED", "Câu hỏi mới"],
  ["REVIEW_CREATED", "Đánh giá mới"],
  ["OWNER_PAYOUT", "Chi trả"],
  ["BANK_ACCOUNT_CHANGED", "Tài khoản nhận tiền"],
  ["OWNER_APPLICATION_SUBMITTED", "Hồ sơ Chủ cơ sở"],
  ["OWNER_APPLICATION_DECIDED", "Kết quả hồ sơ"],
]);

interface NavNotificationsProps {
  isAuthenticated: boolean;
  userId?: number;
}

export function NavNotifications({ isAuthenticated, userId }: NavNotificationsProps) {
  const notificationsQuery = useNotifications(isAuthenticated, userId);
  const markNotificationRead = useMarkNotificationRead(userId);
  const { message } = App.useApp();
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);

  const { items = [], unreadCount = 0 } = notificationsQuery.data ?? {};

  const handleNotificationClick = (item: NotificationItem) => {
    if (item.isRead) {
      return;
    }

    markNotificationRead.mutate(item.id, {
      onError: () => {
        void message.error("Không thể đánh dấu thông báo đã đọc. Vui lòng thử lại.");
      },
    });
  };

  const handleLoadOlder = async () => {
    setIsLoadingOlder(true);
    const loaded = await notificationsQuery.loadOlder();
    setIsLoadingOlder(false);
    if (!loaded) {
      void message.error("Không thể tải thông báo cũ hơn. Vui lòng thử lại.");
    }
  };

  const notificationContent = (
    <div className="navbarNotifications">
      {notificationsQuery.isLoading && (
        <p role="status" className="navbarNotificationsStatus">
          Đang tải thông báo…
        </p>
      )}
      {notificationsQuery.isError && (
        <Alert
          type="error"
          title="Không thể tải thông báo."
          action={
            <Button size="small" onClick={() => void notificationsQuery.refetch()}>
              Thử lại
            </Button>
          }
        />
      )}
      {items.length > 0 && (
        <ul className="navbarNotificationList" aria-label="Danh sách thông báo">
          {items.map((item) => {
            const label = typeLabels.get(item.type) ?? "Chung";
            const details = (
              <Space orientation="vertical" size={2}>
                <Typography.Text strong={!item.isRead}>{item.title}</Typography.Text>
                <Typography.Text>{item.message}</Typography.Text>
                <Typography.Text type="secondary">
                  {label} · {new Date(item.createdAt).toLocaleString("vi-VN")}
                </Typography.Text>
              </Space>
            );

            return (
              <li
                key={item.id}
                className={item.isRead ? undefined : "navbarNotificationUnread"}
              >
                {item.isRead ? (
                  <div className="navbarNotificationItem">{details}</div>
                ) : (
                  <button
                    type="button"
                    className="navbarNotificationItem navbarNotificationButton"
                    disabled={markNotificationRead.isPending}
                    onClick={() => handleNotificationClick(item)}
                  >
                    {details}
                    <span className="navbarNotificationSrOnly">Chưa đọc</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {(notificationsQuery.hasOlder || isLoadingOlder) && (
        <Button
          block
          type="link"
          loading={isLoadingOlder}
          onClick={() => void handleLoadOlder()}
        >
          Xem thông báo cũ hơn
        </Button>
      )}
      {!notificationsQuery.isLoading &&
        !notificationsQuery.isError &&
        items.length === 0 && (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Chưa có thông báo."
          />
        )}
    </div>
  );

  return (
    <Popover
      content={notificationContent}
      title="Thông báo"
      trigger="click"
      placement="bottomRight"
    >
      <Button
        type="text"
        shape="circle"
        className="notificationButton"
        aria-label="Thông báo"
        aria-description={`${unreadCount} thông báo chưa đọc`}
      >
        <Badge
          count={unreadCount}
          overflowCount={unreadCount}
          size="small"
          offset={[-2, 2]}
        >
          <BellOutlined />
        </Badge>
      </Button>
    </Popover>
  );
}
