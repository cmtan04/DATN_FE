import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Descriptions, Modal, Space, Spin, Tag, Typography } from "antd";
import { QRCodeSVG } from "qrcode.react";
import {
  CheckCircleOutlined,
  CopyOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import {
  BOOKING_STATUS,
  fetchBookingTicket,
  type BookingTicketResponse,
} from "@shared/services/bookingHistory";
import { formatDate, formatDateTime } from "../../utils/booking.utils";

const { Text, Title } = Typography;

/** The API does not say why a number is missing, so only a future opening time is shown. */
const getContactFallback = (contactOpensAt?: string): string =>
  contactOpensAt && Date.parse(contactOpensAt) > Date.now()
    ? `Số điện thoại mở lúc ${formatDateTime(contactOpensAt).trim()}`
    : "Hiện chưa có số liên hệ";

interface DigitalQrTicketModalProps {
  open: boolean;
  bookingCode: string | null;
  onClose: () => void;
}

const getTicketStatusMeta = (status: number) => {
  if (status === BOOKING_STATUS.CHECKED_IN) {
    return { label: "Đã nhận phòng", color: "cyan" as const };
  }
  return { label: "Đã xác nhận", color: "success" as const };
};

export const DigitalQrTicketModal = ({
  open,
  bookingCode,
  onClose,
}: DigitalQrTicketModalProps) => {
  const [ticket, setTicket] = useState<BookingTicketResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const handleRetry = useCallback(() => {
    setAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!open || !bookingCode) return;

    const controller = new AbortController();
    let active = true;

    const load = async () => {
      setLoading(true);
      setErrorMsg(null);
      setTicket(null);
      try {
        const data = await fetchBookingTicket(bookingCode, controller.signal);
        if (!active) return;
        setTicket(data);
      } catch (err) {
        if (!active || controller.signal.aborted) return;
        const msg =
          (err as { response?: { data?: { message?: string | string[] } } })
            ?.response?.data?.message;
        setErrorMsg(
          Array.isArray(msg)
            ? msg.join("; ")
            : typeof msg === "string" && msg.trim()
              ? msg
              : "Không thể tải vé điện tử QR. Vui lòng thử lại.",
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [open, bookingCode, attempt]);

  const handleCopyCode = () => {
    const code = ticket?.bookingCode || bookingCode;
    if (!code) return;
    void navigator.clipboard?.writeText(code);
  };

  const isHourly = ticket?.bookingType === "HOURLY";
  const checkInText = ticket
    ? isHourly
      ? formatDateTime(ticket.startTime ?? ticket.startDate ?? "")
      : formatDate(ticket.startDate ?? "")
    : "";
  const checkOutText = ticket
    ? isHourly
      ? formatDateTime(ticket.endTime ?? ticket.endDate ?? "")
      : formatDate(ticket.endDate ?? "")
    : "";
  const statusMeta = ticket ? getTicketStatusMeta(ticket.status) : null;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={[
        <Button
          key="copy"
          icon={<CopyOutlined />}
          disabled={!ticket && !bookingCode}
          onClick={handleCopyCode}
        >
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
      destroyOnHidden
    >
      {loading ? (
        <div style={{ textAlign: "center", padding: "36px 0" }}>
          <Spin size="large" />
          <Text type="secondary" style={{ display: "block", marginTop: 12 }}>
            Đang tải vé điện tử ký số...
          </Text>
        </div>
      ) : errorMsg ? (
        <div style={{ padding: "16px 0" }}>
          <Alert type="error" showIcon message={errorMsg} />
          <div style={{ textAlign: "center", marginTop: 16 }}>
            <Button icon={<ReloadOutlined />} onClick={handleRetry}>
              Thử lại
            </Button>
          </div>
        </div>
      ) : ticket ? (
        <div style={{ textAlign: "center", paddingTop: 8 }}>
          {statusMeta ? (
            <Tag
              icon={<CheckCircleOutlined />}
              color={statusMeta.color}
              style={{ marginBottom: 12, padding: "2px 10px", fontWeight: 600 }}
            >
              {statusMeta.label}
            </Tag>
          ) : null}

          <Title level={5} style={{ margin: "0 0 4px", color: "#09090b" }}>
            {ticket.location.name}
          </Title>
          {ticket.location.address ? (
            <Text style={{ color: "#52525b", display: "block", marginBottom: 16 }}>
              {ticket.location.address}
            </Text>
          ) : null}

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
              value={ticket.qrTicketToken}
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
            <Descriptions.Item label="Khách đặt phòng">
              {ticket.guest.fullName}
            </Descriptions.Item>
            {ticket.owner ? (
              <Descriptions.Item label="Chủ phòng">
                {ticket.owner.fullName || "Chưa cập nhật"}
              </Descriptions.Item>
            ) : null}
            {ticket.owner ? (
              <Descriptions.Item label="Liên hệ">
                {ticket.owner.phoneNumber ? (
                  <a href={`tel:${ticket.owner.phoneNumber}`} className="tabular-nums">
                    {ticket.owner.phoneNumber}
                  </a>
                ) : (
                  <Text className="tabular-nums">
                    {getContactFallback(ticket.contactOpensAt)}
                  </Text>
                )}
              </Descriptions.Item>
            ) : null}
            {checkInText ? (
              <Descriptions.Item label="Nhận phòng">
                <Text className="tabular-nums">{checkInText}</Text>
              </Descriptions.Item>
            ) : null}
            {checkOutText ? (
              <Descriptions.Item label="Trả phòng">
                <Text className="tabular-nums">{checkOutText}</Text>
              </Descriptions.Item>
            ) : null}
            <Descriptions.Item label="Số phòng">
              <Text className="tabular-nums">{ticket.roomNumber} phòng</Text>
            </Descriptions.Item>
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
      ) : null}
    </Modal>
  );
};
