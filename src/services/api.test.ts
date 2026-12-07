import { Capacitor } from '@capacitor/core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { API_BASE_URL, assetUrl, request, requestProfileImage } from './api';
import { getToken, removeToken } from './tokenStorage';

vi.mock('./tokenStorage', () => ({ getToken: vi.fn(), removeToken: vi.fn() }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('assetUrl', () => {
  it('resolves backend-relative product images against the API origin', () => {
    expect(assetUrl('/product/image?id=1')).toBe(`${new URL(API_BASE_URL).origin}/product/image?id=1`);
    expect(assetUrl('uploads/latte.png')).toBe(`${new URL(API_BASE_URL).origin}/uploads/latte.png`);
  });

  describe('requestProfileImage', () => {
    it.each([
      [false, 'web'],
      [true, 'mobile'],
    ])('fetches the photo with bearer and client headers (native: %s)', async (native, client) => {
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(native);
      vi.mocked(getToken).mockResolvedValue('test-token');
      const blob = new Blob(['image'], { type: 'image/png' });
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(blob));

      expect(await requestProfileImage()).toEqual(blob);
      expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/profile/image`, {
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer test-token',
          'X-Cafebara-Client': client,
          'X-Cafebara-App': 'customer',
        },
        cache: 'no-store',
      });
    });

    it('clears the token and reports unauthorized on a 401', async () => {
      vi.mocked(getToken).mockResolvedValue('expired-token');
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 401 }));
      const dispatch = vi.spyOn(window, 'dispatchEvent');

      await expect(requestProfileImage()).rejects.toMatchObject({ status: 401 });
      expect(removeToken).toHaveBeenCalled();
      expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'cafebara:unauthorized' }));
    });
  });

  it('keeps absolute URLs and empty values unchanged', () => {
    expect(assetUrl('https://cdn.example.com/latte.png')).toBe('https://cdn.example.com/latte.png');
    expect(assetUrl(null)).toBeNull();
    expect(assetUrl(undefined)).toBeNull();
  });
});

describe('customer app requests', () => {
  it.each([false, true])('identifies the app (native: %s)', async (native) => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(native);
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ success: true, data: {} })));

    await request('/login', { method: 'POST', auth: false, body: {} });

    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/login`,
      expect.objectContaining({ headers: expect.objectContaining({ 'X-Cafebara-App': 'customer' }) }),
    );
  });

  it('clears an existing session when the server rejects its account', async () => {
    vi.mocked(getToken).mockResolvedValue('old-staff-token');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: false, error: { code: 'customer_only', message: 'Customer only' } }), {
        status: 401,
      }),
    );
    const dispatch = vi.spyOn(window, 'dispatchEvent');

    await expect(request('/profile')).rejects.toMatchObject({ status: 401, code: 'customer_only' });
    expect(removeToken).toHaveBeenCalled();
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'cafebara:unauthorized' }));
  });
});
