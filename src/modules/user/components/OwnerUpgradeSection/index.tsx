import { useState, type ChangeEvent } from "react";
import { Alert, App as AntdApp, Button, Form, Input, Space, Tag } from "antd";
import { UploadOutlined, ShopOutlined } from "@ant-design/icons";
import { uploadImageWithSignature } from "@/shared/services/upload.service";
import { extractApiErrorMessage } from "@/shared/utils/api-error";
import { isValidHttpUrl, trimNormalize } from "@/shared/utils/auth-validation";
import {
  OWNER_REQUEST_STATUS,
  USER_ROLE,
  type User,
} from "@/shared/types/user.types";
import { useSubmitOwnerRequest } from "../../hooks/useSubmitOwnerRequest";

interface OwnerUpgradeSectionProps {
  user: User | null;
}

interface OwnerUpgradeFormValues {
  businessName: string;
  businessAddress: string;
  identityDocUrl?: string;
  description?: string;
}

export function OwnerUpgradeSection({ user }: OwnerUpgradeSectionProps) {
  const [form] = Form.useForm<OwnerUpgradeFormValues>();
  const { message } = AntdApp.useApp();
  const submitMutation = useSubmitOwnerRequest();

  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [sectionError, setSectionError] = useState("");

  if (!user) {
    return null;
  }

  const isOwner = user.userRole === USER_ROLE.OWNER;
  const status = user.ownerRequestStatus ?? OWNER_REQUEST_STATUS.NONE;

  const handleUploadIdentityDoc = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setSectionError("");
    setIsUploadingDoc(true);
    try {
      const url = await uploadImageWithSignature(file);
      form.setFieldsValue({ identityDocUrl: url });
      message.success("Đã tải ảnh giấy tờ định danh.");
    } catch (error) {
      const msg = extractApiErrorMessage(
        error,
        "Tải ảnh giấy tờ thất bại. Vui lòng thử lại.",
      );
      setSectionError(msg);
      message.error(msg);
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleSubmit = async (values: OwnerUpgradeFormValues) => {
    setSectionError("");
    try {
      await submitMutation.mutateAsync({
        businessName: values.businessName.trim(),
        businessAddress: values.businessAddress.trim(),
        identityDocUrl: values.identityDocUrl?.trim() || undefined,
        description: values.description?.trim() || undefined,
      });
      form.resetFields();
      message.success(
        "Đã gửi hồ sơ đăng ký Chủ nhà. Vui lòng chờ quản trị viên xét duyệt.",
      );
    } catch (error) {
      const msg = extractApiErrorMessage(
        error,
        "Không thể gửi hồ sơ nâng cấp Chủ nhà.",
      );
      setSectionError(msg);
      message.error(msg);
    }
  };

  return (
    <section id="owner-upgrade">
      <div style={{ marginBottom: 16 }}>
        <Space align="center" size={8} wrap>
          <ShopOutlined style={{ color: "#e11d48" }} />
          <span style={{ fontWeight: 600, color: "#09090b" }}>
            Tài khoản: {user.email}
          </span>
          {isOwner ? (
            <Tag color="green" style={{ margin: 0 }}>Đã là Chủ nhà</Tag>
          ) : status === OWNER_REQUEST_STATUS.PENDING ? (
            <Tag color="gold" style={{ margin: 0 }}>Đang chờ duyệt</Tag>
          ) : status === OWNER_REQUEST_STATUS.REJECTED ? (
            <Tag color="red" style={{ margin: 0 }}>Bị từ chối</Tag>
          ) : null}
        </Space>
        <p style={{ margin: "6px 0 0", fontSize: 13, color: "#52525b" }}>
          Mở quyền đăng cho thuê địa điểm trực tiếp từ tài khoản đã đăng nhập của bạn.
        </p>
      </div>

      {isOwner ? (
        <Alert
          type="success"
          showIcon
          title="Tài khoản của bạn đã có quyền Chủ nhà. Bạn có thể quản lý địa điểm trên cổng quản trị."
        />
      ) : status === OWNER_REQUEST_STATUS.PENDING ? (
        <Alert
          type="info"
          showIcon
          title="Hồ sơ nâng cấp Chủ nhà của bạn đang chờ quản trị viên phê duyệt."
        />
      ) : (
        <Space orientation="vertical" size={14} style={{ width: "100%" }}>
          {status === OWNER_REQUEST_STATUS.REJECTED ? (
            <Alert
              type="warning"
              showIcon
              title="Hồ sơ đăng ký trước đó đã bị từ chối. Bạn có thể cập nhật lại thông tin và nộp lại."
            />
          ) : null}

          {sectionError ? (
            <Alert type="error" showIcon title={sectionError} />
          ) : null}

          <Form form={form} layout="vertical" onFinish={handleSubmit}>
            <Form.Item
              label="Tên cơ sở kinh doanh"
              name="businessName"
              validateFirst
              rules={[
                {
                  required: true,
                  message: "Vui lòng nhập tên cơ sở kinh doanh.",
                },
                {
                  whitespace: true,
                  message: "Tên cơ sở không được chỉ chứa khoảng trắng.",
                },
                { max: 255, message: "Tên cơ sở tối đa 255 ký tự." },
              ]}
            >
              <Input size="large" placeholder="Ví dụ: Villa Biển Xanh" />
            </Form.Item>

            <Form.Item
              label="Địa chỉ kinh doanh"
              name="businessAddress"
              validateFirst
              rules={[
                {
                  required: true,
                  message: "Vui lòng nhập địa chỉ kinh doanh.",
                },
                {
                  whitespace: true,
                  message: "Địa chỉ kinh doanh không được chỉ chứa khoảng trắng.",
                },
                { max: 500, message: "Địa chỉ tối đa 500 ký tự." },
              ]}
            >
              <Input
                size="large"
                placeholder="Số nhà, đường, quận/huyện, tỉnh/thành"
              />
            </Form.Item>

            <Form.Item
              label="URL giấy tờ định danh (tùy chọn)"
              name="identityDocUrl"
              normalize={trimNormalize}
              validateFirst
              rules={[
                { max: 500, message: "URL giấy tờ tối đa 500 ký tự." },
                {
                  validator: (_, value: string | undefined) => {
                    if (!value || isValidHttpUrl(value)) {
                      return Promise.resolve();
                    }
                    return Promise.reject(
                      new Error("URL phải bắt đầu bằng http:// hoặc https://"),
                    );
                  },
                },
              ]}
            >
              <Input placeholder="https://..." />
            </Form.Item>

            <div style={{ marginBottom: 16 }}>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  cursor: isUploadingDoc ? "not-allowed" : "pointer",
                  color: "#e11d48",
                  fontWeight: 500,
                  fontSize: 13,
                }}
              >
                <UploadOutlined />
                <span>
                  {isUploadingDoc
                    ? "Đang tải ảnh giấy tờ..."
                    : "Tải ảnh giấy tờ định danh (JPEG/PNG/WEBP, <= 5MB)"}
                </span>
                <input
                  type="file"
                  aria-label="Tải ảnh giấy tờ định danh"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={isUploadingDoc}
                  onChange={handleUploadIdentityDoc}
                  style={{ display: "none" }}
                />
              </label>
            </div>

            <Form.Item
              label="Mô tả (tùy chọn)"
              name="description"
              rules={[{ max: 2000, message: "Mô tả tối đa 2000 ký tự." }]}
            >
              <Input.TextArea
                rows={3}
                placeholder="Giới thiệu ngắn về mô hình lưu trú của bạn"
              />
            </Form.Item>

            <Button
              type="primary"
              size="large"
              block
              htmlType="submit"
              loading={submitMutation.isPending}
              disabled={submitMutation.isPending || isUploadingDoc}
            >
              Gửi hồ sơ nâng cấp Chủ nhà
            </Button>
          </Form>
        </Space>
      )}
    </section>
  );
}
