import { useEffect } from "react";
import { App as AntdApp, Form, Input, Modal, Rate, Select, Typography } from "antd";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import dayjs from "dayjs";
import { createLocationReview } from "../../api/location.api";
import { LOCATION_QUERY_KEYS } from "../../constants/queryKeys";

const { Text } = Typography;

export interface ReviewableBookingOption {
  id: number;
  bookingCode: string;
  createdAt?: string;
}

interface ReviewModalProps {
  open: boolean;
  locationId: number;
  locationName?: string;
  bookingId?: number | null;
  completedBookings?: ReviewableBookingOption[];
  onClose: () => void;
  onSuccess?: (bookingId: number) => void;
}

interface ReviewFormValues {
  bookingId: number;
  rating: number;
  comment?: string;
}

export const ReviewModal = ({
  open,
  locationId,
  locationName,
  bookingId,
  completedBookings,
  onClose,
  onSuccess,
}: ReviewModalProps) => {
  const { message } = AntdApp.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<ReviewFormValues>();

  const defaultBookingId =
    bookingId ?? completedBookings?.[0]?.id ?? undefined;

  useEffect(() => {
    if (open) {
      form.setFieldsValue({
        bookingId: defaultBookingId,
        rating: 5,
        comment: "",
      });
    }
  }, [open, defaultBookingId, form]);

  const mutation = useMutation({
    mutationFn: createLocationReview,
    onSuccess: async (_data, variables) => {
      message.success("Gửi đánh giá địa điểm thành công");
      // Cards elsewhere show the average rating; they load when opened.
      void queryClient.invalidateQueries({
        predicate: ({ queryKey: [root] }) =>
          ["locations", "home", "map"].includes(String(root)),
        refetchType: "none",
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["locations", "reviews", locationId],
        }),
        queryClient.invalidateQueries({
          queryKey: LOCATION_QUERY_KEYS.detail(locationId),
        }),
      ]);
      onSuccess?.(variables.bookingId);
      onClose();
    },
    onError: (error: unknown, variables) => {
      if (isAxiosError(error)) {
        if (error.response?.status === 409) {
          message.warning("Đơn đặt phòng này đã được đánh giá trước đó.");
          onSuccess?.(variables.bookingId);
          onClose();
          return;
        }
        const errMsg = error.response?.data?.message;
        if (errMsg) {
          message.error(Array.isArray(errMsg) ? errMsg[0] : errMsg);
          return;
        }
      }
      message.error("Không thể gửi đánh giá. Vui lòng thử lại.");
    },
  });

  const handleOk = async () => {
    const values = await form.validateFields();
    await mutation.mutateAsync({
      bookingId: Number(values.bookingId),
      rating: values.rating,
      comment: values.comment?.trim() || undefined,
    });
  };

  return (
    <Modal
      open={open}
      title="Đánh giá địa điểm"
      okText="Gửi đánh giá"
      cancelText="Hủy"
      confirmLoading={mutation.isPending}
      onOk={() => void handleOk()}
      onCancel={onClose}
      destroyOnClose
    >
      {locationName && (
        <Text strong style={{ display: "block", marginBottom: 16 }}>
          {locationName}
        </Text>
      )}

      <Form form={form} layout="vertical">
        {!bookingId && completedBookings && completedBookings.length > 0 && (
          <Form.Item
            name="bookingId"
            label="Đơn đặt phòng đã hoàn thành"
            rules={[{ required: true, message: "Vui lòng chọn đơn đặt phòng" }]}
          >
            <Select
              options={completedBookings.map((b) => ({
                value: b.id,
                label: `${b.bookingCode}${b.createdAt ? ` (${dayjs(b.createdAt).format("DD/MM/YYYY")})` : ""}`,
              }))}
            />
          </Form.Item>
        )}

        {bookingId && (
          <Form.Item name="bookingId" hidden>
            <Input />
          </Form.Item>
        )}

        <Form.Item
          name="rating"
          label="Mức độ hài lòng"
          rules={[{ required: true, message: "Vui lòng chọn số sao" }]}
        >
          <Rate />
        </Form.Item>

        <Form.Item
          name="comment"
          label="Nhận xét"
          rules={[
            {
              required: true,
              whitespace: true,
              message: "Vui lòng nhập nhận xét của bạn",
            },
            { max: 2000, message: "Nhận xét tối đa 2000 ký tự" },
          ]}
        >
          <Input.TextArea
            rows={4}
            maxLength={2000}
            showCount
            placeholder="Chia sẻ trải nghiệm của bạn về địa điểm này..."
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
