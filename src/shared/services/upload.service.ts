import axios from "axios";
import { axiosClient } from "@/shared/services/axiosClient";
import {
  IMAGE_ALLOWED_MIME_TYPES,
  MAX_UPLOAD_IMAGE_BYTES,
} from "@/shared/utils/auth-validation";

export interface UploadSignatureRequest {
  resourceType: "image";
  purpose: "general";
}

export interface UploadSignatureResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  resourceType: string;
  uploadUrl: string;
  maxFileSize: number;
  allowedMimeTypes: string[];
}

export interface UploadFileCheck {
  mimeType: string;
  size: number;
}

const validateFileAgainstRules = (
  file: UploadFileCheck,
  allowedMimeTypes: readonly string[],
  maxBytes: number,
) => {
  if (!allowedMimeTypes.includes(file.mimeType)) {
    throw new Error(
      "Chỉ hỗ trợ tệp ảnh định dạng JPEG, PNG hoặc WEBP.",
    );
  }

  if (file.size <= 0 || file.size > maxBytes) {
    throw new Error(
      `Dung lượng ảnh phải lớn hơn 0 và không vượt quá ${Math.floor(maxBytes / (1024 * 1024))} MB.`,
    );
  }
};

export const uploadImageWithSignature = async (file: File): Promise<string> => {
  const preCheck: UploadFileCheck = {
    mimeType: file.type,
    size: file.size,
  };

  validateFileAgainstRules(
    preCheck,
    IMAGE_ALLOWED_MIME_TYPES,
    MAX_UPLOAD_IMAGE_BYTES,
  );

  const payload: UploadSignatureRequest = {
    resourceType: "image",
    purpose: "general",
  };

  const { data: signatureData } = await axiosClient.post<UploadSignatureResponse>(
    "/upload/signature",
    payload,
  );

  const allowedTypes =
    Array.isArray(signatureData.allowedMimeTypes) &&
    signatureData.allowedMimeTypes.length > 0
      ? signatureData.allowedMimeTypes.filter((mime) =>
          (IMAGE_ALLOWED_MIME_TYPES as readonly string[]).includes(mime),
        )
      : IMAGE_ALLOWED_MIME_TYPES;

  const effectiveMaxBytes = Math.min(
    MAX_UPLOAD_IMAGE_BYTES,
    signatureData.maxFileSize || MAX_UPLOAD_IMAGE_BYTES,
  );

  validateFileAgainstRules(preCheck, allowedTypes, effectiveMaxBytes);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signatureData.apiKey);
  formData.append("timestamp", String(signatureData.timestamp));
  formData.append("signature", signatureData.signature);
  if (signatureData.folder) {
    formData.append("folder", signatureData.folder);
  }

  const { data: uploadResult } = await axios.post<{
    secure_url?: string;
    url?: string;
  }>(signatureData.uploadUrl, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
  });

  const mediaUrl = uploadResult.secure_url || uploadResult.url;
  if (!mediaUrl) {
    throw new Error("Không nhận được đường dẫn ảnh sau khi tải lên.");
  }

  return mediaUrl;
};
