import { Form, Input, Modal, Typography } from "antd";
import type { UserBookingItem } from "../../type";
import { formatDateTime } from "../../utils/booking.utils";

interface ArrivalClaimModalProps {
  readonly booking: UserBookingItem | null;
  readonly isLoading: boolean;
  readonly onClose: () => void;
  readonly onConfirm: (note: string) => void;
}

export function ArrivalClaimModal({
  booking,
  isLoading,
  onClose,
  onConfirm,
}: ArrivalClaimModalProps) {
  const [form] = Form.useForm<{ note: string }>();

  return (
    <Modal
      open={Boolean(booking)}
      title="Báo tôi đã đến"
      okText="Gửi phản hồi"
      cancelText="Đóng"
      confirmLoading={isLoading}
      onOk={() => form.submit()}
      onCancel={onClose}
      destroyOnHidden
    >
      <Typography.Paragraph>
        Chủ phòng báo bạn không đến nhận phòng. Quản trị viên sẽ xem xét phản hồi
        của bạn trước khi kết luận.
        {booking?.guestDeadline && (
          <>
            {" "}
            Hạn phản hồi:{" "}
            <strong className="tabular-nums">
              {formatDateTime(booking.guestDeadline).trim()}
            </strong>
            .
          </>
        )}
      </Typography.Paragraph>
      <Form
        form={form}
        layout="vertical"
        preserve={false}
        disabled={isLoading}
        onFinish={({ note }) => onConfirm(note)}
      >
        <Form.Item
          name="note"
          label="Mô tả việc bạn đã đến"
          rules={[
            {
              required: true,
              whitespace: true,
              message: "Vui lòng mô tả ngắn gọn",
            },
          ]}
        >
          <Input.TextArea
            rows={4}
            maxLength={500}
            showCount
            placeholder="Ví dụ: Tôi đến lúc 14:00 và gặp nhân viên lễ tân."
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
