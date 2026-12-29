export const USER_ENDPOINTS = {
  CURRENT_USER: "/users/me",
  OWNER_REQUEST: "/users/me/owner-request",
  NOTIFICATIONS: "/notifications/me",
  CHANGE_PASSWORD: "/users/me/change-password",
  BOOKINGS: "/booking/me",
  BOOKING_TICKET: (bookingCode: string) =>
    `/booking/${encodeURIComponent(bookingCode)}/ticket`,
  CANCEL_BOOKING: "/transactions/cancel-booking",
  NOTIFICATION_READ: (notificationId: number) =>
    `/notifications/${notificationId}/read`,
  NOTIFICATIONS_READ_ALL: "/notifications/read-all",
};
