import { useEffect, useState } from "react";
import {
  Alert,
  App as AntdApp,
  Button,
  Checkbox,
  Divider,
  Form,
  Input,
  Modal,
  Result,
  Segmented,
  Space,
  Typography,
} from "antd";
import {
  ArrowLeftOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  ShopOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useAuth } from "@shared/hooks/useAuth";
import {
  useAuthModalStore,
  type AuthModalMode,
} from "@shared/stores/authModal.store";
import { isMockModeEnabled } from "@shared/services/mock";
import {
  OTP_REGEX,
  PASSWORD_REGEX,
  PHONE_REGEX,
  isValidHttpUrl,
  trimNormalize,
} from "@shared/utils/auth-validation";
import { OwnerUpgradeSection } from "@modules/user/components/OwnerUpgradeSection";
import { authApi } from "../../api/auth.api";
import { getAuthErrorMessage } from "../../api/auth.errors";
import { useBlockedSignIn } from "../../hooks/useBlockedSignIn";
import { BlockedAccount } from "../BlockedAccount";

const { Text, Title } = Typography;

interface AuthModalContentProps {
  mode: AuthModalMode;
  prefilledEmail?: string;
  onSwitchMode: (mode: AuthModalMode, email?: string) => void;
  onClose: () => void;
}

const AuthModalContent = ({
  mode,
  prefilledEmail,
  onSwitchMode,
  onClose,
}: AuthModalContentProps) => {
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm();
  const {
    submit: handleSignIn,
    error: signInError,
    isSigningIn,
    blockedProps,
  } = useBlockedSignIn({ form, onSignedIn: onClose });
  const [errorText, setErrorText] = useState("");
  const [loading, setLoading] = useState(false);
  const [signUpStep, setSignUpStep] = useState<"info" | "otp">("info");
  const [pendingEmail, setPendingEmail] = useState(prefilledEmail ?? "");
  const [forgotStep, setForgotStep] = useState<"email" | "otp" | "reset">("email");
  const [resetToken, setResetToken] = useState("");
  const [ownerSubmitted, setOwnerSubmitted] = useState(false);
  const [ownerOtpSent, setOwnerOtpSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleResendOtp = async (purpose: "REG" | "RESET" | "OWN") => {
    const email = (
      purpose === "OWN"
        ? String(form.getFieldValue("email") || "")
        : pendingEmail
    ).trim();
    if (!email) {
      setErrorText("Vui lòng nhập email trước khi gửi mã OTP.");
      return;
    }
    setErrorText("");
    setLoading(true);
    try {
      await authApi.getOtp({ email, purpose });
      setResendCooldown(60);
      if (purpose === "OWN") {
        setOwnerOtpSent(true);
        message.success("Đã gửi mã OTP xác minh chủ cơ sở.");
      } else {
        message.success(`Đã gửi lại mã OTP tới ${email}.`);
      }
    } catch (err) {
      setErrorText(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignUpInfo = async (values: {
    fullName: string;
    email: string;
    phoneNumber: string;
    password: string;
  }) => {
    setErrorText("");
    setLoading(true);
    try {
      const email = values.email.trim();
      await authApi.signUp({
        fullName: values.fullName.trim(),
        email,
        phoneNumber: values.phoneNumber.trim(),
        password: values.password,
      });
      setPendingEmail(email);
      setResendCooldown(60);
      setSignUpStep("otp");
      message.success("Đã gửi mã OTP xác thực tới email của bạn.");
    } catch (err) {
      setErrorText(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySignUpOtp = async (values: { otp: string }) => {
    setErrorText("");
    setLoading(true);
    try {
      await authApi.verifyEmail({
        email: pendingEmail,
        otp: values.otp.trim(),
      });
      message.success("Xác thực email thành công! Mời bạn đăng nhập.");
      onSwitchMode("signin", pendingEmail);
    } catch (err) {
      setErrorText(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOwnerOtp = async () => {
    await handleResendOtp("OWN");
  };

  const handleOwnerRegister = async (values: {
    fullName: string;
    email: string;
    phoneNumber: string;
    password: string;
    businessName: string;
    businessAddress: string;
    identityDocUrl?: string;
    description?: string;
    otp: string;
  }) => {
    setErrorText("");
    setLoading(true);
    try {
      const email = values.email.trim();
      const otpRes = await authApi.verifyOtp({
        email,
        otp: values.otp.trim(),
        purpose: "OWN",
      });
      const verifiedToken =
        (otpRes as { verificationToken?: string; resetToken?: string })
          .verificationToken ||
        (otpRes as { resetToken?: string }).resetToken;
      if (!verifiedToken) {
        throw new Error("Không nhận được mã xác nhận OTP.");
      }
      await authApi.ownerRegister({
        fullName: values.fullName.trim(),
        email,
        phoneNumber: values.phoneNumber.trim(),
        password: values.password,
        businessName: values.businessName.trim(),
        businessAddress: values.businessAddress.trim(),
        identityDocUrl: values.identityDocUrl?.trim() || undefined,
        description: values.description?.trim() || undefined,
        verificationToken: verifiedToken,
      });
      setOwnerSubmitted(true);
      message.success("Đã gửi hồ sơ đăng ký Chủ cơ sở chờ duyệt!");
    } catch (err) {
      setErrorText(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotEmail = async (values: { email: string }) => {
    setErrorText("");
    setLoading(true);
    try {
      const email = values.email.trim();
      await authApi.getOtp({ email, purpose: "RESET" });
      setPendingEmail(email);
      setResendCooldown(60);
      setForgotStep("otp");
      message.success("Đã gửi mã OTP đặt lại mật khẩu.");
    } catch (err) {
      setErrorText(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotOtp = async (values: { otp: string }) => {
    setErrorText("");
    setLoading(true);
    try {
      const res = await authApi.verifyOtp({
        email: pendingEmail,
        otp: values.otp.trim(),
        purpose: "RESET",
      });
      const nextResetToken = (res as { resetToken?: string }).resetToken;
      if (!nextResetToken) {
        throw new Error("Không nhận được mã đặt lại mật khẩu.");
      }
      setResetToken(nextResetToken);
      setForgotStep("reset");
    } catch (err) {
      setErrorText(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotReset = async (values: { newPassword: string }) => {
    setErrorText("");
    setLoading(true);
    try {
      await authApi.resetPassword({
        resetToken,
        password: values.newPassword,
      });
      message.success("Đặt lại mật khẩu thành công! Mời bạn đăng nhập.");
      onSwitchMode("signin", pendingEmail);
    } catch (err) {
      setErrorText(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const isAuthTabMode = mode === "signin" || mode === "signup";
  const titleText =
    mode === "signin"
      ? "Chào mừng trở lại"
      : mode === "signup"
        ? "Tạo tài khoản StayHub"
        : mode === "owner-register"
          ? "Trở thành chủ nhà"
          : "Khôi phục mật khẩu";

  return (
    <>
      {!blockedProps && (
        <div style={{ marginBottom: 16 }}>
          {!isAuthTabMode && (
            <Button
              type="text"
              size="small"
              icon={<ArrowLeftOutlined />}
              onClick={() => onSwitchMode("signin")}
              style={{ paddingLeft: 0, marginBottom: 6 }}
            >
              Quay lại đăng nhập
            </Button>
          )}
          <Title level={4} style={{ margin: 0, fontWeight: 700, color: "#09090b" }}>
            {titleText}
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            {mode === "owner-register"
              ? "Gửi hồ sơ cơ sở lưu trú để Admin xét duyệt và mở quyền quản trị CMS."
              : "Đặt phòng linh hoạt theo giờ hoặc theo đêm với vé QR ký số."}
          </Text>
        </div>
      )}

      {isAuthTabMode && !blockedProps && (
        <Segmented
          block
          value={mode}
          onChange={(val) => onSwitchMode(val as "signin" | "signup")}
          options={[
            { label: "Đăng nhập", value: "signin" },
            { label: "Đăng ký", value: "signup" },
          ]}
          style={{ marginBottom: 16 }}
        />
      )}

      {isMockModeEnabled() && (
        <Alert
          type="info"
          showIcon
          title="Mock Mode: OTP demo 123456 · customer@stayhub.vn"
          style={{ marginBottom: 14, fontSize: 12 }}
        />
      )}

      {(errorText || signInError) && (
        <Alert
          type="error"
          showIcon
          title={errorText || signInError}
          style={{ marginBottom: 14 }}
        />
      )}

      {blockedProps && <BlockedAccount {...blockedProps} />}

      {mode === "signin" && !blockedProps && (
        <Form
          form={form}
          layout="vertical"
          onFinish={(v) => void handleSignIn(v)}
          initialValues={{ email: prefilledEmail ?? "", rememberMe: true }}
        >
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, message: "Vui lòng nhập email" }]}
          >
            <Input size="large" prefix={<MailOutlined />} placeholder="you@example.com" />
          </Form.Item>
          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[{ required: true, message: "Vui lòng nhập mật khẩu" }]}
          >
            <Input.Password size="large" prefix={<LockOutlined />} placeholder="Nhập mật khẩu" />
          </Form.Item>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
            <Form.Item name="rememberMe" valuePropName="checked" noStyle>
              <Checkbox>Ghi nhớ đăng nhập</Checkbox>
            </Form.Item>
            <Button
              type="link"
              size="small"
              style={{ padding: 0 }}
              onClick={() => onSwitchMode("forgot-password")}
            >
              Quên mật khẩu?
            </Button>
          </div>
          <Button type="primary" htmlType="submit" size="large" block loading={isSigningIn}>
            Đăng nhập
          </Button>
          <Divider style={{ margin: "16px 0" }}>hoặc</Divider>
          <Button
            block
            icon={<ShopOutlined />}
            onClick={() => onSwitchMode("owner-register")}
          >
            Trở thành chủ nhà
          </Button>
        </Form>
      )}

      {mode === "signup" && signUpStep === "info" && (
        <Form form={form} layout="vertical" onFinish={(v) => void handleSignUpInfo(v)}>
          <Form.Item
            name="fullName"
            label="Họ và tên"
            rules={[
              { required: true, message: "Nhập họ tên" },
              { whitespace: true, message: "Họ tên không được chỉ chứa khoảng trắng." },
              { max: 255, message: "Họ tên tối đa 255 ký tự." },
            ]}
          >
            <Input size="large" prefix={<UserOutlined />} placeholder="Nguyễn Minh Anh" />
          </Form.Item>
          <Form.Item name="email" label="Email" normalize={trimNormalize} rules={[{ required: true, message: "Nhập email" }, { type: "email", message: "Email không hợp lệ." }]}>
            <Input size="large" prefix={<MailOutlined />} placeholder="you@example.com" />
          </Form.Item>
          <Form.Item
            name="phoneNumber"
            label="Số điện thoại"
            normalize={trimNormalize}
            rules={[
              { required: true, message: "Nhập số điện thoại" },
              { pattern: PHONE_REGEX, message: "Số điện thoại Việt Nam không hợp lệ." },
            ]}
          >
            <Input size="large" prefix={<PhoneOutlined />} placeholder="0912345678" />
          </Form.Item>
          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[
              { required: true, message: "Nhập mật khẩu" },
              { min: 6, message: "Tối thiểu 6 ký tự" },
              { max: 255, message: "Tối đa 255 ký tự" },
              { pattern: PASSWORD_REGEX, message: "Mật khẩu cần gồm cả chữ và số." },
            ]}
          >
            <Input.Password size="large" prefix={<LockOutlined />} placeholder="Tối thiểu 6 ký tự, gồm chữ và số" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Xác nhận mật khẩu"
            dependencies={["password"]}
            rules={[
              { required: true, message: "Vui lòng xác nhận mật khẩu" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("password") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error("Mật khẩu xác nhận không khớp."));
                },
              }),
            ]}
          >
            <Input.Password size="large" prefix={<LockOutlined />} placeholder="Nhập lại mật khẩu" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            Tiếp tục &amp; nhận mã OTP
          </Button>
        </Form>
      )}

      {mode === "signup" && signUpStep === "otp" && (
        <Form form={form} layout="vertical" onFinish={(v) => void handleVerifySignUpOtp(v)}>
          <Text style={{ display: "block", marginBottom: 12 }}>
            Nhập mã OTP 6 chữ số đã gửi tới <strong>{pendingEmail}</strong>.
          </Text>
          <Form.Item
            name="otp"
            label="Mã OTP"
            rules={[
              { required: true, message: "Nhập OTP 6 số" },
              { pattern: OTP_REGEX, message: "OTP phải gồm đúng 6 chữ số." },
            ]}
          >
            <Input.OTP length={6} size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            Xác thực email
          </Button>
          <Space style={{ width: "100%", justifyContent: "space-between", marginTop: 12 }}>
            <Button
              type="link"
              size="small"
              style={{ padding: 0 }}
              onClick={() => {
                setErrorText("");
                setResendCooldown(0);
                setSignUpStep("info");
              }}
            >
              Đổi email
            </Button>
            <Button
              type="link"
              size="small"
              style={{ padding: 0 }}
              disabled={resendCooldown > 0 || loading}
              onClick={() => void handleResendOtp("REG")}
            >
              {resendCooldown > 0 ? `Gửi lại sau ${resendCooldown}s` : "Gửi lại OTP"}
            </Button>
          </Space>
        </Form>
      )}

      {mode === "owner-register" &&
        (ownerSubmitted ? (
          <Result
            status="success"
            title="Đã gửi hồ sơ đăng ký Chủ cơ sở"
            subTitle="Hồ sơ của bạn đang chờ Quản trị viên xét duyệt. Bạn sẽ nhận được thông báo qua email."
            extra={
              <Button type="primary" onClick={onClose}>
                Đóng
              </Button>
            }
          />
        ) : (
          <Form form={form} layout="vertical" onFinish={(v) => void handleOwnerRegister(v)}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Form.Item
                name="fullName"
                label="Họ và tên"
                rules={[
                  { required: true, message: "Nhập họ tên" },
                  { whitespace: true, message: "Họ tên không được chỉ chứa khoảng trắng." },
                  { max: 255, message: "Họ tên tối đa 255 ký tự." },
                ]}
              >
                <Input placeholder="Trần Quốc Bảo" />
              </Form.Item>
              <Form.Item
                name="phoneNumber"
                label="Số điện thoại"
                normalize={trimNormalize}
                rules={[
                  { required: true, message: "Nhập SĐT" },
                  { pattern: PHONE_REGEX, message: "SĐT Việt Nam không hợp lệ." },
                ]}
              >
                <Input placeholder="0987654321" />
              </Form.Item>
            </div>
            <Form.Item name="email" label="Email" normalize={trimNormalize} rules={[{ required: true, message: "Nhập email" }, { type: "email", message: "Email không hợp lệ." }]}>
              <Input
                placeholder="owner@example.com"
                suffix={
                  <Button
                    type="link"
                    size="small"
                    loading={loading}
                    disabled={resendCooldown > 0 || loading}
                    onClick={() => void handleSendOwnerOtp()}
                  >
                    {resendCooldown > 0
                      ? `Gửi lại (${resendCooldown}s)`
                      : ownerOtpSent
                        ? "Gửi lại OTP"
                        : "Gửi OTP"}
                  </Button>
                }
              />
            </Form.Item>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Form.Item
                name="password"
                label="Mật khẩu"
                rules={[
                  { required: true, message: "Nhập mật khẩu" },
                  { min: 6, message: "Tối thiểu 6 ký tự" },
                  { max: 255, message: "Tối đa 255 ký tự" },
                  { pattern: PASSWORD_REGEX, message: "Cần gồm cả chữ và số." },
                ]}
              >
                <Input.Password placeholder="Mật khẩu" />
              </Form.Item>
              <Form.Item
                name="confirmPassword"
                label="Xác nhận mật khẩu"
                dependencies={["password"]}
                rules={[
                  { required: true, message: "Xác nhận mật khẩu" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("password") === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error("Mật khẩu không khớp."));
                    },
                  }),
                ]}
              >
                <Input.Password placeholder="Nhập lại mật khẩu" />
              </Form.Item>
            </div>
            <Form.Item
              name="otp"
              label="Mã OTP email"
              rules={[
                { required: true, message: "Nhập OTP 6 số" },
                { pattern: OTP_REGEX, message: "OTP phải gồm đúng 6 chữ số." },
              ]}
            >
              <Input maxLength={6} placeholder="123456" />
            </Form.Item>
            <Form.Item
              name="businessName"
              label="Tên cơ sở kinh doanh"
              rules={[
                { required: true, message: "Nhập tên cơ sở" },
                { whitespace: true, message: "Tên cơ sở không được chỉ chứa khoảng trắng." },
              ]}
            >
              <Input placeholder="The Coastal Boutique Stay" />
            </Form.Item>
            <Form.Item
              name="businessAddress"
              label="Địa chỉ cơ sở"
              rules={[
                { required: true, message: "Nhập địa chỉ" },
                { whitespace: true, message: "Địa chỉ không được chỉ chứa khoảng trắng." },
              ]}
            >
              <Input placeholder="28 Quảng An, Tây Hồ, Hà Nội" />
            </Form.Item>
            <Form.Item
              name="identityDocUrl"
              label="URL giấy tờ định danh (tùy chọn)"
              normalize={trimNormalize}
              rules={[
                {
                  validator: (_, value?: string) => {
                    if (!value || isValidHttpUrl(value)) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error("URL phải bắt đầu bằng http:// hoặc https://"));
                  },
                },
              ]}
            >
              <Input placeholder="https://example.com/cccd.jpg" />
            </Form.Item>
            <Form.Item name="description" label="Mô tả cơ sở (tùy chọn)">
              <Input.TextArea rows={2} placeholder="Giới thiệu ngắn về cơ sở lưu trú..." />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" block loading={loading}>
              Gửi hồ sơ chờ duyệt
            </Button>
          </Form>
        ))}

      {mode === "forgot-password" && forgotStep === "email" && (
        <Form form={form} layout="vertical" onFinish={(v) => void handleForgotEmail(v)}>
          <Form.Item name="email" label="Email đã đăng ký" normalize={trimNormalize} rules={[{ required: true, message: "Nhập email" }, { type: "email", message: "Email không hợp lệ." }]}>
            <Input size="large" prefix={<MailOutlined />} placeholder="you@example.com" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            Gửi mã OTP
          </Button>
        </Form>
      )}
      {mode === "forgot-password" && forgotStep === "otp" && (
        <Form form={form} layout="vertical" onFinish={(v) => void handleForgotOtp(v)}>
          <Text style={{ display: "block", marginBottom: 12 }}>
            Nhập mã OTP 6 chữ số đã gửi tới <strong>{pendingEmail}</strong>.
          </Text>
          <Form.Item
            name="otp"
            label="Mã OTP"
            rules={[
              { required: true, message: "Nhập OTP 6 số" },
              { pattern: OTP_REGEX, message: "OTP phải gồm đúng 6 chữ số." },
            ]}
          >
            <Input.OTP length={6} size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            Xác thực OTP
          </Button>
          <Space style={{ width: "100%", justifyContent: "space-between", marginTop: 12 }}>
            <Button
              type="link"
              size="small"
              style={{ padding: 0 }}
              onClick={() => {
                setErrorText("");
                setResendCooldown(0);
                setForgotStep("email");
              }}
            >
              Đổi email
            </Button>
            <Button
              type="link"
              size="small"
              style={{ padding: 0 }}
              disabled={resendCooldown > 0 || loading}
              onClick={() => void handleResendOtp("RESET")}
            >
              {resendCooldown > 0 ? `Gửi lại sau ${resendCooldown}s` : "Gửi lại OTP"}
            </Button>
          </Space>
        </Form>
      )}
      {mode === "forgot-password" && forgotStep === "reset" && (
        <Form form={form} layout="vertical" onFinish={(v) => void handleForgotReset(v)}>
          <Form.Item
            name="newPassword"
            label="Mật khẩu mới"
            rules={[
              { required: true, message: "Nhập mật khẩu mới" },
              { min: 6, message: "Tối thiểu 6 ký tự" },
              { max: 255, message: "Tối đa 255 ký tự" },
              { pattern: PASSWORD_REGEX, message: "Mật khẩu cần gồm cả chữ và số." },
            ]}
          >
            <Input.Password size="large" prefix={<LockOutlined />} placeholder="Nhập mật khẩu mới" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Xác nhận mật khẩu mới"
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: "Vui lòng xác nhận mật khẩu mới" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("newPassword") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error("Mật khẩu xác nhận không khớp."));
                },
              }),
            ]}
          >
            <Input.Password size="large" prefix={<LockOutlined />} placeholder="Nhập lại mật khẩu mới" />
          </Form.Item>
          <Space style={{ width: "100%", justifyContent: "flex-end" }}>
            <Button type="primary" htmlType="submit" size="large" loading={loading}>
              Đặt lại mật khẩu
            </Button>
          </Space>
        </Form>
      )}
    </>
  );
};

export const AuthModal = () => {
  const { user } = useAuth();
  const { mode, prefilledEmail, openAuthModal, closeAuthModal } =
    useAuthModalStore();

  const modalTitle =
    mode === "owner-upgrade"
      ? "Đăng ký trở thành Chủ nhà"
      : mode === "owner-register"
        ? "Đăng ký đối tác Chủ cơ sở"
        : mode === "signup"
          ? "Đăng ký"
          : mode === "forgot-password"
            ? "Khôi phục mật khẩu"
            : "Đăng nhập";

  return (
    <Modal
      open={mode !== null}
      title={modalTitle}
      onCancel={closeAuthModal}
      footer={null}
      centered
      destroyOnHidden
      width={mode === "owner-upgrade" ? 640 : mode === "owner-register" ? 560 : 460}
      styles={{
        body: { padding: 0 },
      }}
    >
      <div style={{ maxHeight: "75vh", overflowY: "auto", padding: "12px 24px 24px" }}>
        {mode === "owner-upgrade" ? (
          <OwnerUpgradeSection user={user} />
        ) : (
          mode && (
            <AuthModalContent
              key={`${mode}-${prefilledEmail ?? ""}`}
              mode={mode}
              prefilledEmail={prefilledEmail}
              onSwitchMode={openAuthModal}
              onClose={closeAuthModal}
            />
          )
        )}
      </div>
    </Modal>
  );
};
