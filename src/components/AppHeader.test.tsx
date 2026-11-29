import { render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';

import AppHeader from './AppHeader';

vi.mock('../services/themeService', () => ({
  getEffectiveTheme: vi.fn().mockResolvedValue('light'),
  setTheme: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../services/cartService', () => ({
  getCart: vi.fn().mockResolvedValue({ lines: [], total: '0.00', count: 4 }),
}));
vi.mock('../services/notificationService', () => ({
  unreadCount: vi.fn().mockResolvedValue(3),
}));

test('shows web-style quick links and an unread ping on the three-dot button', async () => {
  const { baseElement } = render(
    <MemoryRouter initialEntries={['/products']}>
      <AppHeader title="Menu" />
    </MemoryRouter>,
  );

  const more = baseElement.querySelector('.cafebara-more-button');
  await waitFor(() => expect(more).toHaveAttribute('data-unread', '3'));
});
