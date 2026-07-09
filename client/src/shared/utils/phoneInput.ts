import { restrictDigitsInput } from './formInput';

export const PHONE_MAX_LENGTH = 11;

export const PHONE_DIGITS_ONLY_MESSAGE = 'Số điện thoại chỉ được nhập số';
export const PHONE_MAX_LENGTH_MESSAGE = `Số điện thoại tối đa ${PHONE_MAX_LENGTH} ký tự`;

export const normalizePhoneInput = (value: unknown) =>
  restrictDigitsInput(value, PHONE_MAX_LENGTH);

export const optionalPhoneRule = {
  validator(_: unknown, value: unknown) {
    if (value == null || value === '') {
      return Promise.resolve();
    }
    const text = String(value);
    if (!/^\d+$/.test(text)) {
      return Promise.reject(new Error(PHONE_DIGITS_ONLY_MESSAGE));
    }
    if (text.length > PHONE_MAX_LENGTH) {
      return Promise.reject(new Error(PHONE_MAX_LENGTH_MESSAGE));
    }
    return Promise.resolve();
  },
};
