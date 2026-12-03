import type { OverlayEventDetail } from '@ionic/core/components';
import type { ToastOptions } from '@ionic/react';
import { renderHook } from '@testing-library/react';
import { act } from 'react';
import { describe, expect, test, vi } from 'vitest';

import { useAppToast } from './useAppToast';

type Options = ToastOptions & { onDidDismiss?: (event: CustomEvent<OverlayEventDetail>) => void };

const state = vi.hoisted(() => ({
  present: vi.fn((_options: Options) => Promise.resolve()),
}));

vi.mock('@ionic/react', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, useIonToast: () => [state.present, vi.fn()] };
});

describe('useAppToast', () => {
  test('queues rapid toasts until the previous toast dismisses', async () => {
    const { result } = renderHook(() => useAppToast());
    let first: Promise<void> | undefined;
    let second: Promise<void> | undefined;

    const onDidDismiss = vi.fn();
    await act(async () => {
      first = result.current[0]({ message: 'First', onDidDismiss });
      second = result.current[0]({ message: 'Second' });
      await Promise.resolve();
    });

    expect(state.present).toHaveBeenCalledTimes(1);
    expect(state.present.mock.calls[0][0]).toMatchObject({ message: 'First' });

    const dismissEvent = new CustomEvent('ionToastDidDismiss') as CustomEvent<OverlayEventDetail>;
    await act(async () => {
      state.present.mock.calls[0][0].onDidDismiss?.(dismissEvent);
      await first;
    });
    expect(onDidDismiss).toHaveBeenCalledWith(dismissEvent);

    expect(state.present).toHaveBeenCalledTimes(2);
    expect(state.present.mock.calls[1][0]).toMatchObject({ message: 'Second' });

    await act(async () => {
      state.present.mock.calls[1][0].onDidDismiss?.(dismissEvent);
      await second;
    });
  });
});
