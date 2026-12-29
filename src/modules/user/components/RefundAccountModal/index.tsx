import { Alert, Form, Modal } from "antd";
import { useBanks } from "../../hooks/useBanks";
import type { RefundAccountFormValues } from "../../hooks/useUserBookings";
import type { UserBookingItem } from "../../type";
import { RefundAccountFields } from "../RefundAccountFields";

const FORM_ID = "refund-account-form";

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
      // Tied to the form so that Enter in a field sends it.
      okButtonProps={{
        htmlType: "submit",
        form: FORM_ID,
        disabled: !banks.data?.length,
      }}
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
        id={FORM_ID}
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
