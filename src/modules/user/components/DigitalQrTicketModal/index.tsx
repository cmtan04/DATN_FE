import { Modal, Tag, Typography, Descriptions, Space, Button } from "antd";
import { QRCodeSVG } from "qrcode.react";
import {
  CheckCircleOutlined,
  CopyOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";

const { Text, Title } = Typography;

export interface DigitalQrTicketData {
  bookingCode: string;
  locationName: string;
  locationAddress?: string;
  checkInDate?: string;
  checkOutDate?: string;
  guestCount?: number;
  status?: string;
  qrToken: string;
}

interface DigitalQrTicketModalProps {
  open: boolean;
  ticket: DigitalQrTicketData | null;
  onClose: () => void;
}

export const DigitalQrTicketModal = ({
  open,
  ticket,
  onClose,
}: DigitalQrTicketModalProps) => {
  const handleCopyCode = () => {
    if (!ticket) return;
    void navigator.clipboard?.writeText(ticket.bookingCode);
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="copy" icon={<CopyOutlined />} onClick={handleCopyCode}>
          Sao chép mã đơn
        </Button>,
        <Button
          key="close"
          type="primary"
          onClick={onClose}
          style={{ backgroundColor: "#18181b", borderColor: "#18181b" }}
        >
          Đóng vé
        </Button>,
      ]}
      title={
        <Space size={8}>
          <SafetyCertificateOutlined style={{ color: "#e11d48" }} />
          <span>Vé điện tử QR nhận phòng</span>
        </Space>
      }
      centered
      width={440}
    >
      {ticket && (
        <div style={{ textAlign: "center", paddingTop: 8 }}>
          <Tag
            icon={<CheckCircleOutlined />}
            color="success"
            style={{ marginBottom: 12, padding: "2px 10px", fontWeight: 600 }}
          >
            {ticket.status || "CONFIRMED"}
          </Tag>

          <Title level={5} style={{ margin: "0 0 4px", color: "#09090b" }}>
            {ticket.locationName}
          </Title>
          {ticket.locationAddress && (
            <Text style={{ color: "#52525b", display: "block", marginBottom: 16 }}>
              {ticket.locationAddress}
            </Text>
          )}

          <div
            style={{
              display: "inline-flex",
              padding: 20,
              borderRadius: 16,
              background: "#ffffff",
              border: "2px solid #18181b",
              marginBottom: 16,
            }}
          >
            <QRCodeSVG
              value={ticket.qrToken}
              size={200}
              level="H"
              bgColor="#ffffff"
              fgColor="#09090b"
            />
          </div>

          <Descriptions
            column={1}
            size="small"
            bordered
            style={{ textAlign: "left", marginTop: 8 }}
          >
            <Descriptions.Item label="Mã đặt phòng">
              <Text strong className="tabular-nums" style={{ color: "#e11d48" }}>
                {ticket.bookingCode}
              </Text>
            </Descriptions.Item>
            {ticket.checkInDate && (
              <Descriptions.Item label="Nhận phòng">
                <Text className="tabular-nums">{ticket.checkInDate}</Text>
              </Descriptions.Item>
            )}
            {ticket.checkOutDate && (
              <Descriptions.Item label="Trả phòng">
                <Text className="tabular-nums">{ticket.checkOutDate}</Text>
              </Descriptions.Item>
            )}
            {ticket.guestCount !== undefined && (
              <Descriptions.Item label="Số khách">
                {ticket.guestCount} khách
              </Descriptions.Item>
            )}
          </Descriptions>

          <Text
            style={{
              display: "block",
              marginTop: 12,
              fontSize: 12,
              color: "#475569",
            }}
          >
            Xuất trình mã QR này tại quầy lễ tân hoặc cho Chủ cơ sở quét để làm
            thủ tục Check-in.
          </Text>
        </div>
      )}
    </Modal>
  );
};
