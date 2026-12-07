import { render } from '@testing-library/react';
import { expect, test } from 'vitest';

import type { OrderStatus } from '../services/types';

import StatusBadge from './StatusBadge';

test.each([
  ['pending', 'Pending', 'pending'],
  ['confirmed', 'Confirmed', 'confirmed'],
  ['processing', 'Processing', 'processing'],
  ['ready_for_pickup', 'Ready for pickup', 'ready'],
  ['completed', 'Completed', 'completed'],
  ['cancelled', 'Cancelled', 'cancelled'],
] as const)('shows %s with its shared label and tone', (status, label, tone) => {
  const { container } = render(<StatusBadge status={status as OrderStatus} />);
  const badge = container.querySelector('ion-badge');
  expect(badge?.textContent).toBe(label);
  expect(badge).toHaveAttribute('data-tone', tone);
});
