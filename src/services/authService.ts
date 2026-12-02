import { request } from './api';
import type { AuthTokens, PasswordChangePayload, ProfileUpdatePayload, RegisterPayload, UserProfile } from './types';

export function login(username: string, password: string): Promise<AuthTokens> {
  return request<AuthTokens>('/login', {
    method: 'POST',
    body: { username, password },
    auth: false,
  });
}

export function register(payload: RegisterPayload): Promise<AuthTokens> {
  const body = new FormData();
  body.append('username', payload.username);
  body.append('email', payload.email);
  body.append('fullName', payload.fullName);
  body.append('password', payload.password);
  body.append('passwordConfirm', payload.passwordConfirm);
  if (payload.imageFile) body.append('imageFile', payload.imageFile);
  return request<AuthTokens>('/register', { method: 'POST', body, auth: false });
}

export function profile(): Promise<UserProfile> {
  return request<UserProfile>('/profile');
}

export function updateProfile(payload: ProfileUpdatePayload): Promise<UserProfile> {
  const body = new FormData();
  body.append('fullName', payload.fullName);
  body.append('username', payload.username);
  body.append('email', payload.email);
  if (payload.imageFile) body.append('imageFile', payload.imageFile);
  return request<UserProfile>('/profile', { method: 'POST', body });
}

export function changePassword(payload: PasswordChangePayload): Promise<{ changed: boolean }> {
  return request<{ changed: boolean }>('/profile/change-password', { method: 'POST', body: payload });
}

export function deactivateAccount(currentPassword: string): Promise<{ deactivated: boolean }> {
  return request<{ deactivated: boolean }>('/profile/deactivate', {
    method: 'POST',
    body: { currentPassword },
  });
}

export function logout(): Promise<{ revoked: boolean }> {
  return request<{ revoked: boolean }>('/logout', { method: 'POST' });
}
