const ACCESS_TOKEN_KEY = 'tthc_access_token';
const REFRESH_TOKEN_KEY = 'tthc_refresh_token';
const REMEMBER_KEY = 'tthc_remember_me';

type StorageKind = 'local' | 'session';

const getRememberFlag = (): boolean => localStorage.getItem(REMEMBER_KEY) === 'true';

const getActiveStorage = (): Storage =>
  getRememberFlag() ? localStorage : sessionStorage;

const getInactiveStorage = (): Storage =>
  getRememberFlag() ? sessionStorage : localStorage;

const clearStorage = (storage: Storage) => {
  storage.removeItem(ACCESS_TOKEN_KEY);
  storage.removeItem(REFRESH_TOKEN_KEY);
};

export const tokenStorage = {
  setRememberMe(remember: boolean) {
    if (remember) {
      localStorage.setItem(REMEMBER_KEY, 'true');
    } else {
      localStorage.removeItem(REMEMBER_KEY);
    }
  },

  isRememberMe: () => getRememberFlag(),

  setTokens(accessToken: string, refreshToken: string, remember?: boolean) {
    if (remember !== undefined) {
      this.setRememberMe(remember);
    }

    const active = remember !== undefined
      ? (remember ? localStorage : sessionStorage)
      : getActiveStorage();
    const inactive = remember !== undefined
      ? (remember ? sessionStorage : localStorage)
      : getInactiveStorage();

    clearStorage(inactive);
    active.setItem(ACCESS_TOKEN_KEY, accessToken);
    active.setItem(REFRESH_TOKEN_KEY, refreshToken);
  },

  setAccessToken(token: string) {
    getActiveStorage().setItem(ACCESS_TOKEN_KEY, token);
  },

  setRefreshToken(token: string) {
    getActiveStorage().setItem(REFRESH_TOKEN_KEY, token);
  },

  getAccessToken: () =>
    localStorage.getItem(ACCESS_TOKEN_KEY) ?? sessionStorage.getItem(ACCESS_TOKEN_KEY),

  getRefreshToken: () =>
    localStorage.getItem(REFRESH_TOKEN_KEY) ?? sessionStorage.getItem(REFRESH_TOKEN_KEY),

  clear() {
    clearStorage(localStorage);
    clearStorage(sessionStorage);
    localStorage.removeItem(REMEMBER_KEY);
  },
};

export type { StorageKind };
