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
  return request<AuthTokens>('/register', {
    method: 'POST',
    body: payload,
    auth: false,
  });
}

export function profile(): Promise<UserProfile> {
  return request<UserProfile>('/profile');
}

export function updateProfile(payload: ProfileUpdatePayload): Promise<UserProfile> {
  return request<UserProfile>('/profile', { method: 'PATCH', body: payload });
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
