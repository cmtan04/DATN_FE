/** Empty when not configured: every mention of the hotline is then left out. */
export const SUPPORT_HOTLINE: string = (
  import.meta.env.VITE_SUPPORT_HOTLINE ?? ""
).trim();
