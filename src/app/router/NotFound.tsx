import { Button, Result, Typography } from "antd";
import { useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "./routes";

export const NotFound = () => {
  const navigate = useNavigate();

  return (
    <Result
      status="404"
      title={
        <Typography.Title level={1} style={{ fontSize: 24, margin: 0 }}>
          Không tìm thấy trang
        </Typography.Title>
      }
      subTitle="Đường dẫn không đúng hoặc trang không còn nữa."
      extra={
        <Button type="primary" onClick={() => navigate(ROUTER_PATH.HOME)}>
          Về trang chủ
        </Button>
      }
    />
  );
};
