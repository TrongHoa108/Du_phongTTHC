export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    GOOGLE_LOGIN: '/auth/google',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
    REFRESH: '/auth/refresh',
    FORGOT_PASSWORD: '/auth/forgot-password',
    VERIFY_RESET_TOKEN: '/auth/verify-reset-token',
    RESET_PASSWORD: '/auth/reset-password',
  },
  USERS: {
    BASE: '/users',
    ME: '/users/me',
    CHANGE_PASSWORD: '/users/me/password',
    GOOGLE_LINK: '/users/me/google/link',
  },
  WORKFLOWS: '/workflows',
  NOTIFICATIONS: '/notifications',
  DASHBOARD: '/dashboard',
  REPORTS: '/reports',
  AUDIT_LOGS: '/audit-logs',
  ORGANIZATION: '/organization',
} as const;
