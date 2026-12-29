import { App as AntdApp } from "antd";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AUTH_TOKEN_REFRESHED_EVENT } from "@shared/services/axiosClient";
import { useAuthModalStore } from "@shared/stores/authModal.store";
import { LocationQuestionsSection } from "./index";

const getMock = vi.fn();
const createMock = vi.fn();
let auth: { user: { id: number } | null; isAuthenticated: boolean; isBootstrapping: boolean };

vi.mock("../../../api/location.api", () => ({
  getLocationQuestions: (...args: unknown[]) => getMock(...args),
  createLocationQuestion: (...args: unknown[]) => createMock(...args),
}));

vi.mock("@shared/hooks/useAuth", () => ({ useAuth: () => auth }));

const question = (overrides = {}) => ({
  id: 1,
  content: "Phòng có bếp không?",
  answer: "Có, bếp đủ dụng cụ.",
  answeredAt: "2026-12-21T08:00:00.000Z",
  createdAt: "2026-12-20T08:00:00.000Z",
  isMine: false,
  asker: { fullName: "Trần B", avatarUrl: null },
  ...overrides,
});

const page = (data: unknown[], total = data.length) => ({
  data,
  meta: { page: 1, limit: 5, total, totalPages: Math.ceil(total / 5) },
});

const setup = (isOwner = false) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const ui = () => (
    <QueryClientProvider client={client}>
      <AntdApp>
        <LocationQuestionsSection locationId={10} isOwner={isOwner} />
      </AntdApp>
    </QueryClientProvider>
  );
  const view = render(ui());
  return { rerender: () => view.rerender(ui()) };
};

const typeQuestion = (value: string) =>
  fireEvent.change(screen.getByLabelText("Câu hỏi của bạn"), { target: { value } });

describe("LocationQuestionsSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth = { user: { id: 7 }, isAuthenticated: true, isBootstrapping: false };
    getMock.mockResolvedValue(page([question()]));
  });

  it("shows question, answer and asker, and marks my waiting question", async () => {
    getMock.mockResolvedValue(
      page([
        question({ id: 2, content: "Có chỗ đỗ xe không?", answer: null, answeredAt: null, isMine: true }),
        question(),
      ]),
    );
    setup();

    expect(await screen.findByText("Có, bếp đủ dụng cụ.")).toBeInTheDocument();
    expect(screen.getAllByText("Trần B")).toHaveLength(2);
    expect(screen.getAllByText("Chờ chủ phòng trả lời")).toHaveLength(1);
    expect(getMock).toHaveBeenCalledWith(10, { page: 1, limit: 5 });
  });

  it("sends a trimmed question, clears the box and reloads", async () => {
    createMock.mockResolvedValue(question({ id: 3 }));
    setup();
    await screen.findByText("Phòng có bếp không?");

    typeQuestion("  Mấy giờ nhận phòng?  ");
    fireEvent.click(screen.getByRole("button", { name: "Gửi câu hỏi" }));

    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1));
    expect(createMock.mock.calls[0][0]).toEqual({
      locationId: 10,
      content: "Mấy giờ nhận phòng?",
    });
    await waitFor(() => expect(screen.getByLabelText("Câu hỏi của bạn")).toHaveValue(""));
    expect(getMock).toHaveBeenCalledTimes(2);
  });

  it("does not send blank text", async () => {
    setup();
    typeQuestion("   ");
    expect(screen.getByRole("button", { name: "Gửi câu hỏi" })).toBeDisabled();
  });

  it("shows the server's reason and keeps the text when sending fails", async () => {
    createMock.mockRejectedValue(
      new AxiosError("x", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 409,
        statusText: "",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { message: "Bạn đang có 3 câu hỏi chờ trả lời" },
      }),
    );
    setup();
    typeQuestion("Mấy giờ nhận phòng?");
    fireEvent.click(screen.getByRole("button", { name: "Gửi câu hỏi" }));

    expect(await screen.findByText("Bạn đang có 3 câu hỏi chờ trả lời")).toBeInTheDocument();
    expect(screen.getByLabelText("Câu hỏi của bạn")).toHaveValue("Mấy giờ nhận phòng?");
  });

  it("invites a guest to sign in instead of showing the form", async () => {
    auth = { user: null, isAuthenticated: false, isBootstrapping: false };
    setup();

    expect(screen.queryByLabelText("Câu hỏi của bạn")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập để đặt câu hỏi" }));
    expect(useAuthModalStore.getState()).toMatchObject({ mode: "signin" });
  });

  it("gives the owner of the location no way to ask", async () => {
    setup(true);
    await screen.findByText("Phòng có bếp không?");
    expect(screen.queryByLabelText("Câu hỏi của bạn")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Đăng nhập để đặt câu hỏi" }),
    ).not.toBeInTheDocument();
  });

  it("offers a retry when loading fails", async () => {
    getMock.mockRejectedValueOnce(new Error("down"));
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Phòng có bếp không?")).toBeInTheDocument();
  });

  it("never shows one viewer's waiting question to the next viewer", async () => {
    getMock.mockResolvedValueOnce(
      page([question({ content: "Câu riêng của tôi", answer: null, isMine: true })]),
    );
    const view = setup();
    await screen.findByText("Câu riêng của tôi");
    typeQuestion("Bản nháp");

    auth = { user: null, isAuthenticated: false, isBootstrapping: false };
    view.rerender();

    expect(screen.queryByText("Câu riêng của tôi")).not.toBeInTheDocument();
    expect(await screen.findByText("Phòng có bếp không?")).toBeInTheDocument();
    expect(getMock).toHaveBeenCalledTimes(2);
  });

  it("loads the next page from the server", async () => {
    getMock.mockResolvedValue(page([question()], 6));
    setup();
    fireEvent.click(await screen.findByTitle("2"));
    await waitFor(() => expect(getMock).toHaveBeenLastCalledWith(10, { page: 2, limit: 5 }));
  });

  it("locks the form while a question is being sent", async () => {
    createMock.mockReturnValue(new Promise(() => {}));
    setup();
    typeQuestion("Mấy giờ nhận phòng?");
    const send = screen.getByRole("button", { name: "Gửi câu hỏi" });
    fireEvent.click(send);
    await waitFor(() => expect(screen.getByLabelText("Câu hỏi của bạn")).toBeDisabled());
    fireEvent.click(send);
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it("reloads after the token is refreshed, since an expired one reads as a guest", async () => {
    setup();
    await screen.findByText("Phòng có bếp không?");
    window.dispatchEvent(new CustomEvent(AUTH_TOKEN_REFRESHED_EVENT));
    await waitFor(() => expect(getMock).toHaveBeenCalledTimes(2));
  });

  it("waits until the session is known before loading", () => {
    auth = { user: null, isAuthenticated: false, isBootstrapping: true };
    setup();
    expect(getMock).not.toHaveBeenCalled();
  });
});
