/** Chấp nhận @student.ctuet.edu.vn */
export const CTUT_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@student\.ctuet\.edu\.vn$/i;

export const CTUT_EMAIL_MESSAGE =
  'Email phải sử dụng đuôi @student.ctuet.edu.vn';

export function isValidCtutEmail(email: string): boolean {
  if (!email?.trim()) return false;
  return CTUT_EMAIL_REGEX.test(email.trim());
}

export const ctutEmailRule = {
  validator: (_: unknown, value: string) =>
    isValidCtutEmail(value)
      ? Promise.resolve()
      : Promise.reject(new Error(CTUT_EMAIL_MESSAGE)),
};

export const optionalCtutEmailRule = {
  validator: (_: unknown, value: unknown) => {
    if (value == null || value === '' || !String(value).trim()) {
      return Promise.resolve();
    }
    return isValidCtutEmail(String(value))
      ? Promise.resolve()
      : Promise.reject(new Error(CTUT_EMAIL_MESSAGE));
  },
};
