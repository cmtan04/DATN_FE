import { Button, Form } from "antd";
import { LockOutlined } from "@ant-design/icons";
import { FormPassword } from "@shared/components/FormPassword/formPassword";
import { useUpdateCurrentUser } from "../../hooks/useUpdateCurrentUser";

export function ChangePasswordForm() {
  const [pwForm] = Form.useForm();
  const { changePassword } = useUpdateCurrentUser();

  const handleSavePw = () => {
    pwForm.validateFields().then((values) => {
      const { password, newPassword } = values;
      changePassword({ currentPassword: password, newPassword }).then(() => {
        pwForm.resetFields();
      });
    });
  };

  return (
    <>
      <div className="profile-panel__header">
        <h2>Đổi mật khẩu</h2>
        <p>Cập nhật mật khẩu để bảo vệ tài khoản của bạn</p>
      </div>
      <div className="profile-panel__body">
        <Form form={pwForm} layout="vertical" style={{ maxWidth: 400 }}>
          <FormPassword
            label="Mật khẩu"
            name="password"
            size="large"
            vertical
            placeholder="Nhập mật khẩu"
            formItemProps={{
              rules: [
                { required: true, message: "Vui lòng nhập mật khẩu." },
                { min: 6, message: "Mật khẩu cần tối thiểu 6 ký tự." },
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
              rules: [
                { required: true, message: "Vui lòng nhập mật khẩu." },
                { min: 6, message: "Mật khẩu cần tối thiểu 6 ký tự." },
              ],
            }}
          />

          <FormPassword
            label="Xác nhận mật khẩu mới"
            name="confirmPassword"
            size="large"
            vertical
            placeholder="Nhập lại mật khẩu"
            formItemProps={{
              dependencies: ["newPassword"],
              rules: [
                {
                  required: true,
                  message: "Vui lòng xác nhận mật khẩu.",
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
        <Button type="primary" icon={<LockOutlined />} onClick={handleSavePw}>
          Cập nhật mật khẩu
        </Button>
      </div>
    </>
  );
}
