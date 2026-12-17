import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App as AntdApp } from "antd";
import axios from "axios";
import { userApi } from "@modules/user/api/user.api";
import { ChangePasswordForm } from "./index";

vi.mock("@shared/components/FormPassword/formPassword", async () => {
  const actual = await vi.importActual<typeof import("antd")>("antd");
  return {
    FormPassword: ({
      label,
      name,
      placeholder,
      formItemProps,
    }: {
      label: string;
      name: string;
      placeholder?: string;
      formItemProps?: Record<string, unknown>;
    }) => (
      <actual.Form.Item label={label} name={name} {...formItemProps}>
        <actual.Input.Password placeholder={placeholder} />
      </actual.Form.Item>
    ),
  };
});

const renderChangePassword = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <ChangePasswordForm />
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("ChangePasswordForm (UC-01.3)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("blocks weak new password before calling userApi.changePassword", async () => {
    const user = userEvent.setup();
    const changeSpy = vi.spyOn(userApi, "changePassword");

    renderChangePassword();

    await user.type(screen.getByLabelText("Mật khẩu hiện tại"), "OldPass1");
    await user.type(screen.getByLabelText("Mật khẩu mới", { exact: true }), "123456");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu mới"), "123456");
    await user.click(screen.getByRole("button", { name: /Cập nhật mật khẩu/i }));

    expect(
      await screen.findByText(/ít nhất 1 chữ cái và 1 chữ số/i),
    ).toBeInTheDocument();
    expect(changeSpy).not.toHaveBeenCalled();
  });

  it("submits currentPassword, newPassword, confirmPassword and resets form on success", async () => {
    const user = userEvent.setup();
    const changeSpy = vi
      .spyOn(userApi, "changePassword")
      .mockResolvedValue({ message: "Password changed successfully" });

    renderChangePassword();

    const currentInput = screen.getByLabelText("Mật khẩu hiện tại") as HTMLInputElement;
    const newInput = screen.getByLabelText("Mật khẩu mới", { exact: true }) as HTMLInputElement;
    const confirmInput = screen.getByLabelText("Xác nhận mật khẩu mới") as HTMLInputElement;

    await user.type(currentInput, "OldPass1");
    await user.type(newInput, "NewPass2");
    await user.type(confirmInput, "NewPass2");
    await user.click(screen.getByRole("button", { name: /Cập nhật mật khẩu/i }));

    await waitFor(() => {
      expect(changeSpy).toHaveBeenCalledWith({
        currentPassword: "OldPass1",
        newPassword: "NewPass2",
        confirmPassword: "NewPass2",
      });
      expect(
        (screen.getByLabelText("Mật khẩu hiện tại") as HTMLInputElement).value,
      ).toBe("");
      expect(
        (
          screen.getByLabelText("Mật khẩu mới", {
            exact: true,
          }) as HTMLInputElement
        ).value,
      ).toBe("");
    });
  });

  it("displays extracted backend error message instead of raw Axios error", async () => {
    const user = userEvent.setup();
    const badReq = new axios.AxiosError(
      "Request failed with status code 400",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        data: { message: "Mật khẩu hiện tại không đúng" },
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config: {} as never,
      },
    );
    vi.spyOn(userApi, "changePassword").mockRejectedValue(badReq);

    renderChangePassword();

    await user.type(screen.getByLabelText("Mật khẩu hiện tại"), "Wrong123");
    await user.type(screen.getByLabelText("Mật khẩu mới", { exact: true }), "NewPass2");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu mới"), "NewPass2");
    await user.click(screen.getByRole("button", { name: /Cập nhật mật khẩu/i }));

    expect(
      await screen.findByText("Mật khẩu hiện tại không đúng"),
    ).toBeInTheDocument();
  });
});
