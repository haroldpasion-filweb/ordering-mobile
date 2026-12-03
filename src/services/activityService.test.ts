import { beforeEach, expect, test, vi } from 'vitest';

import { reportScreen, resetScreenReport, screenForPath } from './activityService';
import { request } from './api';

vi.mock('./api', () => ({ request: vi.fn().mockResolvedValue({}) }));

beforeEach(() => {
  vi.mocked(request).mockClear();
  resetScreenReport();
});

test('maps paths to allow-listed screens and ignores unknown paths', () => {
  expect(screenForPath('/products/12')).toEqual({ screen: 'product', id: 12 });
  expect(screenForPath('/rewards')).toEqual({ screen: 'rewards' });
  expect(screenForPath('/admin/secret')).toBeNull();
});

test('reports each new screen once and survives request failures', async () => {
  vi.mocked(request).mockRejectedValueOnce(new Error('offline'));
  reportScreen('/cart');
  reportScreen('/cart');
  reportScreen('/nowhere');
  reportScreen('/orders/3');
  expect(request).toHaveBeenCalledTimes(2);
  expect(request).toHaveBeenLastCalledWith('/activity', { method: 'POST', body: { screen: 'order', id: 3 } });
  await Promise.resolve();
});
