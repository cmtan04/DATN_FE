import { useEffect, useState, type ChangeEvent } from "react";
import { Alert, App as AntdApp, Button, Divider, Form, Input, Space, Tag, Typography } from "antd";
import { SafetyCertificateOutlined, UploadOutlined, ShopOutlined } from "@ant-design/icons";
import { authApi } from "@modules/auth/api/auth.api";
import { uploadImageWithSignature } from "@/shared/services/upload.service";
import { extractApiErrorMessage } from "@/shared/utils/api-error";
import {
  OTP_REGEX,
  isValidHttpUrl,
  trimNormalize,
} from "@/shared/utils/auth-validation";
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

  const [otpCode, setOtpCode] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [sectionError, setSectionError] = useState("");

  useEffect(() => {
    if (countdown <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [countdown]);

  if (!user) {
    return null;
  }

  const isOwner = user.userRole === USER_ROLE.OWNER;
  const status = user.ownerRequestStatus ?? OWNER_REQUEST_STATUS.NONE;

  const handleSendOtp = async () => {
    if (countdown > 0 || !user.email) {
      return;
    }

    setSectionError("");
    setIsSendingOtp(true);
    try {
      await authApi.getOtp({ email: user.email, purpose: "OWN" });
      setCountdown(60);
      setVerificationToken("");
      message.success(`Mã OTP xác nhận nâng cấp đã gửi về ${user.email}.`);
    } catch (error) {
      const msg = extractApiErrorMessage(
        error,
        "Không thể gửi mã OTP. Vui lòng thử lại.",
      );
      setSectionError(msg);
      message.error(msg);
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    const trimmedOtp = otpCode.trim();
    if (!OTP_REGEX.test(trimmedOtp)) {
      setSectionError("Vui lòng nhập đủ 6 chữ số OTP.");
      return;
    }

    setSectionError("");
    setIsVerifyingOtp(true);
    try {
      const res = await authApi.verifyOtp({
        email: user.email,
        otp: trimmedOtp,
        purpose: "OWN",
      });
      if (!res.resetToken) {
        throw new Error("Không nhận được mã xác nhận OTP.");
      }
      setVerificationToken(res.resetToken);
      message.success("Xác thực Email OTP thành công.");
    } catch (error) {
      const msg = extractApiErrorMessage(
        error,
        "Mã OTP không hợp lệ hoặc đã hết hạn.",
      );
      setSectionError(msg);
      message.error(msg);
    } finally {
      setIsVerifyingOtp(false);
    }
  };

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
    if (!verificationToken) {
      const msg = "Vui lòng xác thực Email OTP trước khi gửi hồ sơ.";
      setSectionError(msg);
      message.error(msg);
      return;
    }

    setSectionError("");
    try {
      await submitMutation.mutateAsync({
        businessName: values.businessName.trim(),
        businessAddress: values.businessAddress.trim(),
        identityDocUrl: values.identityDocUrl?.trim() || undefined,
        description: values.description?.trim() || undefined,
        verificationToken,
      });
      setOtpCode("");
      setVerificationToken("");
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
    <section
      id="owner-upgrade"
      style={{ marginTop: 28, paddingTop: 20, borderTop: "1px solid #f0f0f0" }}
    >
      <div className="profile-panel__header" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <Space align="center" size={8}>
          <ShopOutlined />
          <h2 style={{ margin: 0 }}>Đăng ký trở thành Chủ nhà</h2>
          {isOwner ? (
            <Tag color="green">Đã là Chủ nhà</Tag>
          ) : status === OWNER_REQUEST_STATUS.PENDING ? (
            <Tag color="gold">Đang chờ duyệt</Tag>
          ) : status === OWNER_REQUEST_STATUS.REJECTED ? (
            <Tag color="red">Bị từ chối</Tag>
          ) : null}
        </Space>
        <p>Mở quyền đăng cho thuê địa điểm trực tiếp từ tài khoản của bạn</p>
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
        <Space orientation="vertical" size={16} style={{ width: "100%" }}>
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

          <div
            style={{
              padding: 16,
              background: "#fafafa",
              borderRadius: 8,
              border: "1px solid #e5e7eb",
            }}
          >
            <Typography.Text strong>
              Bước 1: Xác thực Email OTP ({user.email})
            </Typography.Text>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                marginTop: 10,
                alignItems: "center",
              }}
            >
              <Button
                onClick={handleSendOtp}
                loading={isSendingOtp}
                disabled={countdown > 0 || isSendingOtp || Boolean(verificationToken)}
              >
                {countdown > 0 ? `Gửi lại OTP (${countdown}s)` : "Gửi mã OTP"}
              </Button>
              <Input
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Nhập 6 số OTP"
                style={{ width: 160 }}
                disabled={Boolean(verificationToken)}
              />
              <Button
                type="primary"
                icon={<SafetyCertificateOutlined />}
                loading={isVerifyingOtp}
                disabled={Boolean(verificationToken) || otpCode.trim().length !== 6}
                onClick={handleVerifyOtp}
              >
                {verificationToken ? "Đã xác thực OTP" : "Xác thực OTP"}
              </Button>
            </div>
          </div>

          <Divider style={{ margin: "4px 0" }} />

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
              <Input placeholder="Ví dụ: Villa Biển Xanh" />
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
              <Input placeholder="Số nhà, đường, quận/huyện, tỉnh/thành" />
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
                  color: "#1677ff",
                  fontSize: 14,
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
              rules={[
                { max: 2000, message: "Mô tả tối đa 2000 ký tự." },
              ]}
            >
              <Input.TextArea
                rows={3}
                placeholder="Giới thiệu ngắn về mô hình lưu trú của bạn"
              />
            </Form.Item>

            <Button
              type="primary"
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
