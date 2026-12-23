import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { Footer } from "@shared/components/Footer/Footer";
import { FAQ_DATA } from "../../constants/faqData";
import { SupportPage } from "./index";

// Read once when the modules load, so each setting has its own file.
vi.hoisted(() => vi.stubEnv("VITE_SUPPORT_HOTLINE", " 1900 1234 "));

const answers = FAQ_DATA.flatMap((group) => group.items.map((item) => item.answer)).join("\n");

const renderPage = () =>
  render(
    <MemoryRouter>
      <SupportPage />
      <Footer />
    </MemoryRouter>,
  );

it("shows the configured hotline in the support page, footer and FAQ", () => {
  renderPage();
  expect(screen.getByText("Hotline")).toBeInTheDocument();
  expect(screen.getAllByText("1900 1234")).toHaveLength(2);
  expect(screen.getByRole("link", { name: /1900 1234/ })).toHaveAttribute("href", "tel:19001234");
  expect(answers).toContain("hotline: 1900 1234");
});
