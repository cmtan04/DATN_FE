import { Alert, Form, Modal } from "antd";
import { useBanks } from "../../hooks/useBanks";
import type { RefundAccountFormValues } from "../../hooks/useUserBookings";
import type { UserBookingItem } from "../../type";
import { RefundAccountFields } from "../RefundAccountFields";

interface RefundAccountModalProps {
  readonly booking: UserBookingItem | null;
  readonly isLoading: boolean;
  readonly onClose: () => void;
  readonly onConfirm: (values: RefundAccountFormValues) => void;
}

export function RefundAccountModal({
  booking,
  isLoading,
  onClose,
  onConfirm,
}: RefundAccountModalProps) {
  const [form] = Form.useForm<RefundAccountFormValues>();
  const banks = useBanks(Boolean(booking));

  return (
    <Modal
      open={Boolean(booking)}
      title="Tài khoản nhận tiền hoàn"
      okText="Gửi tài khoản"
      cancelText="Đóng"
      confirmLoading={isLoading}
      okButtonProps={{ disabled: !banks.data?.length }}
      onOk={() => form.submit()}
      onCancel={onClose}
      destroyOnHidden
    >
      {booking?.refundBankUpdateReason && (
        <Alert
          type="warning"
          showIcon
          title={booking.refundBankUpdateReason}
          style={{ marginBottom: 16 }}
        />
      )}
      <Form
        form={form}
        layout="vertical"
        preserve={false}
        disabled={isLoading}
        onFinish={onConfirm}
      >
        <RefundAccountFields banks={banks} />
      </Form>
    </Modal>
  );
}
