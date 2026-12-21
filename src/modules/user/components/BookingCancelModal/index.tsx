import { useEffect } from "react";
import { Modal, Form, Input, Select, Button, Row, Col, Alert } from "antd";
import { ExclamationCircleOutlined } from "@ant-design/icons";
import type { UserBookingItem } from "../../type";
import { CANCELLATION_REASONS } from "../../constants";
import {
  computeRefundPreview,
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

  const preview = computeRefundPreview(booking);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      onConfirm(
        preview.requiresBankInfo
          ? values
          : {
              reason: values.reason,
              customReason: values.customReason,
            },
      );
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
        <div className="booking-cancel-modal__summary-card">
          <h4 className="summary-title">{booking.location.name}</h4>
          <p className="summary-subtitle">
            Mã đặt phòng: <strong>{booking.bookingCode}</strong>
          </p>
          {preview.isPaid ? (
            <>
              <div className="summary-refund">
                <span>Tiền cọc đã thanh toán:</span>
                <strong>{formatCurrency(preview.depositAmount)}</strong>
              </div>
              <div className="summary-refund">
                <span>Số tiền hoàn dự kiến ({preview.refundPercentage}%):</span>
                <strong>{formatCurrency(preview.refundAmount)}</strong>
              </div>
              {preview.cancellationFee > 0 && (
                <div className="summary-refund">
                  <span>Phí hủy phòng:</span>
                  <strong>{formatCurrency(preview.cancellationFee)}</strong>
                </div>
              )}
            </>
          ) : (
            <div className="summary-refund">
              <span>Trạng thái thanh toán:</span>
              <strong>Chưa thanh toán (hủy không mất phí)</strong>
            </div>
          )}
        </div>

        <Alert
          title="Chính sách hoàn cọc"
          description={
            preview.isPaid
              ? "Trước 72 giờ nhận phòng: hoàn 100% tiền cọc. Từ 24 đến dưới 72 giờ: hoàn 50%. Dưới 24 giờ: không hoàn cọc (0%). Số tiền hoàn chính thức do máy chủ xác nhận."
              : "Đơn chưa thanh toán cọc sẽ được hủy và giải phóng phòng ngay lập tức."
          }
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

          {preview.requiresBankInfo && (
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
          )}
        </Form>
      </div>
    </Modal>
  );
}
