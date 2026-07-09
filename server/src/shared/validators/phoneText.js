import { ValidationError } from '../errors/AppError.js';

export const PHONE_MAX_LENGTH = 11;
export const PHONE_REGEX = /^\d{1,11}$/;

export const PHONE_INVALID_MESSAGE = 'Số điện thoại chỉ được nhập số, tối đa 11 ký tự';

export const normalizePhone = (value) => {
  if (value == null || value === '') {
    return '';
  }
  return String(value).replace(/\D/g, '').slice(0, PHONE_MAX_LENGTH);
};

export const isValidPhone = (phone) => {
  if (phone == null || phone === '') {
    return true;
  }
  return PHONE_REGEX.test(String(phone));
};

export const assertValidPhoneIfProvided = (phone) => {
  const normalized = normalizePhone(phone);
  if (!normalized) {
    return '';
  }
  if (!isValidPhone(normalized)) {
    throw new ValidationError(PHONE_INVALID_MESSAGE, [
      { field: 'phone', message: PHONE_INVALID_MESSAGE },
    ]);
  }
  return normalized;
};
