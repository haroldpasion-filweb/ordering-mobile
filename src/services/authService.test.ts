import { beforeEach, describe, expect, it, vi } from 'vitest';

import { request } from './api';
import { changePassword, deactivateAccount, updateProfile } from './authService';

vi.mock('./api', () => ({ request: vi.fn(), requestPage: vi.fn() }));

describe('account self-service calls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates the profile with the website field names', async () => {
    const payload = { fullName: 'New Name', username: 'new_name', email: 'new@example.test' };
    vi.mocked(request).mockResolvedValue({ id: 1, status: 10, ...payload });

    await expect(updateProfile(payload)).resolves.toMatchObject({ username: 'new_name' });
    expect(request).toHaveBeenCalledTimes(1);
    const [path, options] = vi.mocked(request).mock.calls[0];
    expect(path).toBe('/profile');
    expect(options?.method).toBe('POST');
    expect(options?.body).toBeInstanceOf(FormData);
    const body = options?.body as FormData;
    expect(body.get('fullName')).toBe(payload.fullName);
    expect(body.get('username')).toBe(payload.username);
    expect(body.get('email')).toBe(payload.email);
  });

  it('changes password and deactivates the signed-in account', async () => {
    const payload = {
      currentPassword: 'Old123456789!',
      newPassword: 'New123456789!',
      confirmPassword: 'New123456789!',
    };
    vi.mocked(request).mockResolvedValue({ changed: true });
    await expect(changePassword(payload)).resolves.toEqual({ changed: true });
    expect(request).toHaveBeenCalledWith('/profile/change-password', { method: 'POST', body: payload });

    vi.mocked(request).mockResolvedValue({ deactivated: true });
    await expect(deactivateAccount('Old123456789!')).resolves.toEqual({ deactivated: true });
    expect(request).toHaveBeenCalledWith('/profile/deactivate', {
      method: 'POST',
      body: { currentPassword: 'Old123456789!' },
    });
  });
});
