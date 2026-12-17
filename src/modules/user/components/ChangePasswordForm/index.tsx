import { useState } from "react";
import { Button, Form } from "antd";
import { LockOutlined } from "@ant-design/icons";
import { FormPassword } from "@shared/components/FormPassword/formPassword";
import { PASSWORD_REGEX } from "@/shared/utils/auth-validation";
import { useUpdateCurrentUser } from "../../hooks/useUpdateCurrentUser";

interface ChangePasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export function ChangePasswordForm() {
  const [pwForm] = Form.useForm<ChangePasswordFormValues>();
  const [isSaving, setIsSaving] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const { changePassword } = useUpdateCurrentUser();

  const handleSavePw = async () => {
    try {
      const values = await pwForm.validateFields();
      setIsSaving(true);
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      pwForm.resetFields();
      setFormKey((prev) => prev + 1);
    } catch {
      // Form validation or mutation error hook already surfaces feedback cleanly.
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="profile-panel__header">
        <h2>Đổi mật khẩu</h2>
        <p>Cập nhật mật khẩu để bảo vệ tài khoản của bạn</p>
      </div>
      <div className="profile-panel__body">
        <Form
          key={formKey}
          form={pwForm}
          layout="vertical"
          style={{ maxWidth: 400 }}
          initialValues={{
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
          }}
        >
          <FormPassword
            label="Mật khẩu hiện tại"
            name="currentPassword"
            size="large"
            vertical
            placeholder="Nhập mật khẩu hiện tại"
            formItemProps={{
              validateFirst: true,
              rules: [
                {
                  required: true,
                  message: "Vui lòng nhập mật khẩu hiện tại.",
                },
                { max: 255, message: "Mật khẩu tối đa 255 ký tự." },
              ],
            }}
          />

          <FormPassword
            label="Mật khẩu mới"
            name="newPassword"
            size="large"
            vertical
            placeholder="Nhập mật khẩu mới"
            formItemProps={{
              validateFirst: true,
              rules: [
                { required: true, message: "Vui lòng nhập mật khẩu mới." },
                { min: 6, message: "Mật khẩu cần tối thiểu 6 ký tự." },
                { max: 255, message: "Mật khẩu tối đa 255 ký tự." },
                {
                  pattern: PASSWORD_REGEX,
                  message:
                    "Mật khẩu phải chứa ít nhất 1 chữ cái và 1 chữ số.",
                },
              ],
            }}
          />

          <FormPassword
            label="Xác nhận mật khẩu mới"
            name="confirmPassword"
            size="large"
            vertical
            placeholder="Nhập lại mật khẩu mới"
            formItemProps={{
              dependencies: ["newPassword"],
              rules: [
                {
                  required: true,
                  message: "Vui lòng xác nhận mật khẩu mới.",
                },
                ({ getFieldValue }) => ({
                  validator(_, value: string | undefined) {
                    if (!value || getFieldValue("newPassword") === value) {
                      return Promise.resolve();
                    }

                    return Promise.reject(
                      new Error("Mật khẩu xác nhận không khớp."),
                    );
                  },
                }),
              ],
            }}
          />
        </Form>
      </div>
      <div className="profile-action-bar">
        <Button
          type="primary"
          icon={<LockOutlined />}
          loading={isSaving}
          disabled={isSaving}
          onClick={handleSavePw}
        >
          Cập nhật mật khẩu
        </Button>
      </div>
    </>
  );
}
