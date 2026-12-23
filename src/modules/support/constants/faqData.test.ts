import { expect, it } from "vitest";
import { FAQ_DATA } from "./faqData";

it("states the real refund windows and offers no chat with the host", () => {
  const text = JSON.stringify(FAQ_DATA, (key, value) => (key === "icon" ? undefined : value));
  expect(text).toMatch(/72 giờ hoàn 100%.*24 đến dưới 72 giờ hoàn 50%.*dưới 24 giờ không hoàn/);
  expect(text).not.toMatch(/nhắn tin (trực tiếp )?(với|cho) chủ/i);
});
