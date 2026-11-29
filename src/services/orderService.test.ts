import { expect, test, vi } from 'vitest';

import { requestPage } from './api';
import { listOrders } from './orderService';

vi.mock('./api', () => ({ request: vi.fn(), requestPage: vi.fn() }));

test('listOrders sends the status filter to the API', async () => {
  vi.mocked(requestPage).mockResolvedValue({ items: [], pagination: undefined });

  await listOrders({ status: 'active', page: 2 });
  expect(requestPage).toHaveBeenCalledWith('/orders?page=2&status=active');

  await listOrders();
  expect(requestPage).toHaveBeenCalledWith('/orders?page=0');
});
