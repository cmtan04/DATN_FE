import { useEffect } from "react";
import { Modal, Form, Input, Select, Button, Row, Col, Alert } from "antd";
import { ExclamationCircleOutlined } from "@ant-design/icons";
import type { UserBookingItem } from "../../type";
import { CANCELLATION_REASONS } from "../../constants";
import {
  calculateDeposit,
  formatCurrency,
} from "../../utils/booking.utils";
import type { CancelBookingFormValues } from "../../hooks/useUserBookings";
import "./styles.scss";

interface BookingCancelModalProps {
  booking: UserBookingItem | null;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: (values: CancelBookingFormValues) => void;
}

export function BookingCancelModal({
  booking,
  isLoading,
  onClose,
  onConfirm,
}: BookingCancelModalProps) {
  const [form] = Form.useForm<CancelBookingFormValues>();
  const reasonValue = Form.useWatch("reason", form);

  useEffect(() => {
    if (booking) {
      form.resetFields();
    }
  }, [booking, form]);

  if (!booking) return null;

  const deposit = calculateDeposit(booking.totalAmount);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      onConfirm(values);
    } catch {
      // Form validation failed
    }
  };

  return (
    <Modal
      open={!!booking}
      onCancel={onClose}
      className="booking-cancel-modal"
      title="Xác nhận hủy đặt phòng"
      width={560}
      footer={[
        <Button key="cancel" onClick={onClose} disabled={isLoading}>
          Giữ lại
        </Button>,
        <Button
          key="submit"
          danger
          type="primary"
          loading={isLoading}
          onClick={handleSubmit}
        >
          Xác nhận hủy phòng
        </Button>,
      ]}
    >
      <div className="booking-cancel-modal__content">
        {/* Booking summary and refund info */}
        <div className="booking-cancel-modal__summary-card">
          <h4 className="summary-title">{booking.location.name}</h4>
          <p className="summary-subtitle">
            Mã đặt phòng: <strong>{booking.bookingCode}</strong>
          </p>
          <div className="summary-refund">
            <span>Số tiền cọc dự kiến hoàn:</span>
            <strong>{formatCurrency(deposit)}</strong>
          </div>
        </div>

        <Alert
          message="Chính sách hoàn cọc"
          description="Tiền cọc sẽ được hoàn lại vào tài khoản ngân hàng của bạn trong vòng 3–5 ngày làm việc sau khi yêu cầu được xác nhận."
          type="warning"
          showIcon
          icon={<ExclamationCircleOutlined />}
        />

        <Form
          form={form}
          layout="vertical"
          initialValues={{ reason: CANCELLATION_REASONS[0].value }}
        >
          <Form.Item
            name="reason"
            label="Lý do hủy đặt phòng"
            rules={[{ required: true, message: "Vui lòng chọn lý do hủy" }]}
          >
            <Select
              options={CANCELLATION_REASONS}
              placeholder="Chọn lý do hủy"
            />
          </Form.Item>

          {reasonValue === "other" && (
            <Form.Item
              name="customReason"
              label="Chi tiết lý do khác"
              rules={[
                { required: true, message: "Vui lòng nhập chi tiết lý do" },
              ]}
            >
              <Input.TextArea
                rows={2}
                placeholder="Nhập lý do chi tiết của bạn..."
                maxLength={200}
                showCount
              />
            </Form.Item>
          )}

          <div className="booking-cancel-modal__bank-group">
            <p className="bank-group-title">Thông tin tài khoản nhận hoàn cọc</p>

            <Form.Item
              name="bankName"
              label="Tên ngân hàng"
              rules={[
                { required: true, message: "Vui lòng nhập tên ngân hàng" },
              ]}
            >
              <Input placeholder="Ví dụ: Vietcombank, Techcombank, MB Bank..." />
            </Form.Item>

            <Row gutter={12}>
              <Col span={12}>
                <Form.Item
                  name="accountNumber"
                  label="Số tài khoản"
                  rules={[
                    {
                      required: true,
                      message: "Vui lòng nhập số tài khoản",
                    },
                  ]}
                >
                  <Input placeholder="Nhập số tài khoản" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="accountHolder"
                  label="Tên chủ tài khoản"
                  rules={[
                    {
                      required: true,
                      message: "Vui lòng nhập tên chủ tài khoản",
                    },
                  ]}
                >
                  <Input placeholder="NGUYEN VAN A" style={{ textTransform: "uppercase" }} />
                </Form.Item>
              </Col>
            </Row>
          </div>
        </Form>
      </div>
    </Modal>
  );
}
