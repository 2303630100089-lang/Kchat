import api from './api';

export const login = async (email: string, password: string) => {
  const { data } = await api.post('/auth/login', { email, password });
  return data;
};

export const register = async (email: string, password: string) => {
  const { data } = await api.post('/auth/signup', { email, password });
  return data;
};

export const resetPassword = async (email: string) => {
  const { data } = await api.post('/auth/reset-password-request', { email });
  return data;
};

export const confirmResetPassword = async (token: string, newPassword: string) => {
  const { data } = await api.post('/auth/reset-password', { token, newPassword });
  return data;
};

export const updateEmail = async (userId: string, newEmail: string) => {
  const { data } = await api.put(`/users/profile/${userId}`, { email: newEmail });
  return data;
};

export const updatePassword = async (userId: string, newPassword: string) => {
  const { data } = await api.put(`/users/profile/${userId}/password`, { password: newPassword });
  return data;
};
