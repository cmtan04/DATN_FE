import { Badge, Button, Empty, List, Popover, Space, Typography } from "antd";
import { BellOutlined } from "@ant-design/icons";
import { useMarkNotificationRead, useNotifications } from "@/modules/user/hooks/useNotifications";
import type { NotificationItem } from "@/modules/user/type";
import "./style.scss";

interface NavNotificationsProps {
  isAuthenticated: boolean;
}

export function NavNotifications({ isAuthenticated }: NavNotificationsProps) {
  const notificationsQuery = useNotifications(isAuthenticated);
  const markNotificationRead = useMarkNotificationRead();
  
  const notifications: NotificationItem[] = notificationsQuery.data ?? [];
  const unreadNotificationCount = notifications.filter((item) => !item.isRead).length;

  const handleNotificationClick = (notificationId: number) => {
    markNotificationRead.mutate(notificationId);
  };

  const notificationContent = (
    <div className="navbarNotifications">
      {notifications.length ? (
        <List
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item
              className={item.isRead ? undefined : "navbarNotificationUnread"}
              onClick={() => handleNotificationClick(item.id)}
            >
              <List.Item.Meta
                title={item.title}
                description={
                  <Space direction="vertical" size={2}>
                    <Typography.Text>{item.message}</Typography.Text>
                    <Typography.Text type="secondary">
                      {new Date(item.createdAt).toLocaleString("vi-VN")}
                    </Typography.Text>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      ) : (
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
      >
        <Badge count={unreadNotificationCount} size="small" offset={[-2, 2]}>
          <BellOutlined />
        </Badge>
      </Button>
    </Popover>
  );
}
