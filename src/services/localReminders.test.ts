import { describe, expect, it } from 'vitest';

import { expiryReminderTime } from './localReminders';

const now = Date.UTC(2026, 11, 1, 0, 0, 0);
const seconds = (ms: number) => ms / 1000;

describe('expiryReminderTime', () => {
  it('warns 24h before a distant expiry', () => {
    const expires = now + 3 * 86_400_000;
    expect(expiryReminderTime(seconds(expires), now)).toBe(expires - 86_400_000);
  });

  it('falls back to 1h before when expiry is within a day', () => {
    const expires = now + 5 * 3_600_000;
    expect(expiryReminderTime(seconds(expires), now)).toBe(expires - 3_600_000);
  });

  it('skips rewards without an expiry or ending too soon', () => {
    expect(expiryReminderTime(null, now)).toBeNull();
    expect(expiryReminderTime(seconds(now + 30 * 60_000), now)).toBeNull();
  });
});
