/** Empty when not configured: every mention of the hotline is then left out. */
export const SUPPORT_HOTLINE: string = (
  import.meta.env.VITE_SUPPORT_HOTLINE ?? ""
).trim();

export const SUPPORT_EMAIL: string =
  (import.meta.env.VITE_SUPPORT_EMAIL ?? "caotancaotan2206@gmail.com").trim() ||
  "caotancaotan2206@gmail.com";
