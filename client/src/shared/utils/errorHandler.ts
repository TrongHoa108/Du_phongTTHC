import axios from 'axios';
import type { ApiError } from '@/shared/types/api.types';

const MESSAGE_ALIASES: Record<string, string> = {
  'Invalid credentials': 'Sai mật khẩu',
  'Mật khẩu hiện tại không đúng': 'Sai mật khẩu',
  'Tài khoản đã bị vô hiệu hóa': 'Tài khoản đã bị khóa',
};

const normalizeMessage = (message?: string) => {
  if (!message) return undefined;
  return MESSAGE_ALIASES[message] ?? message;
};

const extractApiMessage = (data: unknown): string | undefined => {
  if (!data || typeof data !== 'object') return undefined;

  const payload = data as ApiError & { message?: string };
  return normalizeMessage(payload.error?.message ?? payload.message);
};

export function getErrorMessage(error: unknown): string {
  if (typeof error === 'string') {
    return normalizeMessage(error) ?? error;
  }

  if (axios.isAxiosError(error)) {
    if (!error.response) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return 'Mất kết nối mạng';
      }
      return 'Không thể kết nối đến máy chủ';
    }

    const apiMessage = extractApiMessage(error.response?.data);
    if (apiMessage) return apiMessage;
  }

  if (error && typeof error === 'object' && 'response' in error) {
    const apiMessage = extractApiMessage(
      (error as { response?: { data?: unknown } }).response?.data,
    );
    if (apiMessage) return apiMessage;
  }

  if (error instanceof Error && error.message && error.message !== 'Rejected') {
    return normalizeMessage(error.message) ?? error.message;
  }

  return 'Đã xảy ra lỗi';
}
