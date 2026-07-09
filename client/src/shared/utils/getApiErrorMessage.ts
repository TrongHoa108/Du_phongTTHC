export const getApiErrorMessage = (err: unknown, fallback: string) => {
  const response = err as { response?: { data?: { error?: { message?: string } } } };
  return response.response?.data?.error?.message || fallback;
};
