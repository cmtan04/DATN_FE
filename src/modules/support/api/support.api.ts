import { axiosClient } from "@shared/services/axiosClient";

export interface SupportContactRequest {
  fullName: string;
  email: string;
  phoneNumber?: string;
  bookingCode?: string;
  topic: string;
  message: string;
}

export interface SupportContactResponse {
  success: boolean;
  message: string;
}

export const sendSupportContact = async (
  payload: SupportContactRequest,
): Promise<SupportContactResponse> => {
  const response = await axiosClient.post<SupportContactResponse>(
    "/support/contact",
    payload,
  );
  return response.data;
};
