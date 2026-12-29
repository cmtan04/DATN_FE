import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { Footer } from "@shared/components/Footer/Footer";
import { FAQ_DATA } from "../../constants/faqData";
import { SupportPage } from "./index";

// Read once when the modules load, so each setting has its own file.
vi.hoisted(() => vi.stubEnv("VITE_SUPPORT_HOTLINE", ""));

const answers = FAQ_DATA.flatMap((group) => group.items.map((item) => item.answer)).join("\n");

const renderPage = () =>
  render(
    <MemoryRouter>
      <SupportPage />
      <Footer />
    </MemoryRouter>,
  );

it("mentions no hotline when none is configured", () => {
  renderPage();
  expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  expect(screen.queryByText(/hotline/i)).not.toBeInTheDocument();
  expect(document.querySelector('a[href^="tel:"]')).toBeNull();
  expect(answers).not.toMatch(/hotline|1900/i);
});
