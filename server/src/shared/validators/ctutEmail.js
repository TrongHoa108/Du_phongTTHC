import { ValidationError } from '../errors/AppError.js';

/** Chấp nhận @student.ctuet.edu.vn */
export const CTUT_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@student\.ctuet\.edu\.vn$/i;

export const CTUT_EMAIL_MESSAGE =
  'Email phải sử dụng đuôi @student.ctuet.edu.vn';

export const isValidCtutEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  return CTUT_EMAIL_REGEX.test(email.trim());
};

export const assertCtutEmail = (email) => {
  if (!isValidCtutEmail(email)) {
    throw new ValidationError(CTUT_EMAIL_MESSAGE, [
      { field: 'email', message: CTUT_EMAIL_MESSAGE },
    ]);
  }
};

export const assertCtutEmailIfProvided = (email) => {
  if (email == null || email === '' || !String(email).trim()) {
    return;
  }
  assertCtutEmail(email);
};
