import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { Footer } from "@shared/components/Footer/Footer";
import { sendSupportContact } from "../../api/support.api";
import { FAQ_DATA } from "../../constants/faqData";
import { SupportPage } from "./index";

// Read once when the modules load, so each setting has its own file.
vi.hoisted(() => vi.stubEnv("VITE_SUPPORT_HOTLINE", " 1900 1234 "));

vi.mock("../../api/support.api", () => ({
  sendSupportContact: vi.fn(),
}));

const answers = FAQ_DATA.flatMap((group) => group.items.map((item) => item.answer)).join("\n");

const renderPage = () =>
  render(
    <MemoryRouter>
      <SupportPage />
      <Footer />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
});

it("shows the configured hotline in the support page, footer and FAQ", () => {
  renderPage();
  expect(screen.getByText("Hotline")).toBeInTheDocument();
  expect(screen.getAllByText("1900 1234")).toHaveLength(2);
  const hotlineLinks = screen.getAllByRole("link", { name: /1900 1234/ });
  expect(hotlineLinks).toHaveLength(2);
  for (const link of hotlineLinks) {
    expect(link).toHaveAttribute("href", "tel:19001234");
  }
  expect(answers).toContain("hotline: 1900 1234");
});

it("uses the new support email and removes VNPay mentions", () => {
  renderPage();
  const mailLinks = screen.getAllByRole("link", { name: /caotancaotan2206@gmail\.com/ });
  expect(mailLinks.length).toBeGreaterThanOrEqual(2);
  for (const link of mailLinks) {
    expect(link).toHaveAttribute("href", "mailto:caotancaotan2206@gmail.com");
  }
  expect(screen.queryByText(/support@StayHub\.vn/i)).not.toBeInTheDocument();
  expect(answers).not.toMatch(/vnpay/i);
});

it("filters FAQ items with live search", async () => {
  const user = userEvent.setup();
  renderPage();

  const searchInput = screen.getByLabelText("Tìm kiếm câu hỏi hỗ trợ");
  await user.type(searchInput, "PayOS");

  expect(
    screen.getByText("StayHub hỗ trợ thanh toán bằng phương thức nào?"),
  ).toBeInTheDocument();
  expect(
    screen.queryByText("Làm thế nào để đăng ký tài khoản StayHub?"),
  ).not.toBeInTheDocument();
});

it("submits the support contact form preserving spaces", async () => {
  vi.mocked(sendSupportContact).mockResolvedValue({
    success: true,
    message: "Đã gửi yêu cầu hỗ trợ thành công.",
  });
  const user = userEvent.setup();
  renderPage();

  await user.type(screen.getByLabelText(/Họ và tên/), "Nguyễn Minh Ánh");
  await user.type(screen.getByLabelText(/Email nhận phản hồi/), "anh@example.com");
  await user.type(screen.getByLabelText(/Mã đặt phòng/), "D3VS750HJP");

  const topicSelect = screen.getByLabelText(/Chủ đề hỗ trợ/);
  fireEvent.mouseDown(topicSelect);
  fireEvent.click(await screen.findByTitle("Thanh toán & VietQR"));

  await user.type(
    screen.getByLabelText(/Nội dung chi tiết/),
    "Tôi cần hỗ trợ kiểm tra mã QR thanh toán.",
  );

  fireEvent.submit(
    screen.getByRole("button", { name: /Gửi yêu cầu hỗ trợ/ }).closest("form")!,
  );

  await waitFor(() => {
    expect(sendSupportContact).toHaveBeenCalledWith({
      fullName: "Nguyễn Minh Ánh",
      email: "anh@example.com",
      phoneNumber: undefined,
      bookingCode: "D3VS750HJP",
      topic: "Thanh toán & VietQR",
      message: "Tôi cần hỗ trợ kiểm tra mã QR thanh toán.",
    });
  });

  expect(
    await screen.findByText("Đã gửi yêu cầu hỗ trợ thành công."),
  ).toBeInTheDocument();
});
