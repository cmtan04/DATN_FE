import { useState } from "react";
import { isAxiosError } from "axios";
import { App as AntdApp, Form, Input, Modal, Radio, Space } from "antd";
import { FlagOutlined } from "@ant-design/icons";
import { reportLocationReview } from "../../api/location.api";

const REPORT_REASONS = [
  { value: "Nội dung spam hoặc quảng cáo", label: "Nội dung spam hoặc quảng cáo" },
  { value: "Ngôn từ xúc phạm, phản cảm", label: "Ngôn từ xúc phạm, phản cảm" },
  { value: "Đánh giá giả mạo / sai sự thật", label: "Đánh giá giả mạo / sai sự thật" },
  { value: "OTHER", label: "Lý do khác" },
];

interface ReportReviewModalProps {
  open: boolean;
  reviewId: number | null;
  onClose: () => void;
  onSubmitted?: () => void;
}

export const ReportReviewModal = ({
  open,
  reviewId,
  onClose,
  onSubmitted,
}: ReportReviewModalProps) => {
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<{ reason: string; note?: string }>();
  const [submitting, setSubmitting] = useState(false);

  const handleOk = async () => {
    if (!reviewId) return;
    try {
      const values = await form.validateFields();
      const note = values.note?.trim();
      const reason =
        values.reason === "OTHER"
          ? note || "Lý do khác"
          : note
            ? `${values.reason} — ${note}`
            : values.reason;
      setSubmitting(true);
      await reportLocationReview(reviewId, reason.slice(0, 500));
      message.success("Đã gửi báo cáo đánh giá vi phạm tới Quản trị viên.");
      form.resetFields();
      onSubmitted?.();
      onClose();
    } catch (error) {
      if (error && typeof error === "object" && "errorFields" in error) {
        return;
      }
      if (isAxiosError(error)) {
        const apiMsg = (
          error.response?.data as { message?: string | string[] } | undefined
        )?.message;
        const text = Array.isArray(apiMsg) ? apiMsg.join("; ") : apiMsg;
        if (error.response?.status === 409) {
          message.warning(text || "Bạn đã báo cáo đánh giá này trước đó.");
          return;
        }
        if (text) {
          message.error(text);
          return;
        }
      }
      message.error("Không thể gửi báo cáo. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
      onOk={handleOk}
      confirmLoading={submitting}
      okText="Gửi báo cáo"
      cancelText="Hủy"
      okButtonProps={{ danger: true }}
      title={
        <Space size={8}>
          <FlagOutlined style={{ color: "#dc2626" }} />
          <span>Báo cáo đánh giá vi phạm</span>
        </Space>
      }
      centered
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ reason: REPORT_REASONS[0].value }}
        style={{ marginTop: 12 }}
      >
        <Form.Item
          name="reason"
          label="Lý do báo cáo"
          rules={[{ required: true, message: "Vui lòng chọn lý do" }]}
        >
          <Radio.Group style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {REPORT_REASONS.map((item) => (
              <Radio key={item.value} value={item.value}>
                {item.label}
              </Radio>
            ))}
          </Radio.Group>
        </Form.Item>
        <Form.Item name="note" label="Ghi chú thêm (tuỳ chọn)">
          <Input.TextArea
            rows={3}
            maxLength={300}
            showCount
            placeholder="Mô tả ngắn gọn nội dung vi phạm..."
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
