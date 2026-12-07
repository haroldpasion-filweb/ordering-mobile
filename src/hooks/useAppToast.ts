import type { OverlayEventDetail } from '@ionic/core/components';
import { useIonToast, type ToastOptions } from '@ionic/react';
import { useCallback } from 'react';

type ToastOptionsWithDismiss = ToastOptions & {
  onDidDismiss?: (event: CustomEvent<OverlayEventDetail>) => void;
};
type ToastPresenter = (options: ToastOptionsWithDismiss) => Promise<void>;

let toastQueue: Promise<void> = Promise.resolve();

/**
 * Serializes IonToast calls so rapid actions do not drop feedback while a toast is visible.
 */
export function useAppToast(): [ToastPresenter, () => Promise<void>] {
  const [present, dismiss] = useIonToast();

  const presentQueued = useCallback<ToastPresenter>(
    (options) => {
      const next = toastQueue.then(
        () =>
          new Promise<void>((resolve) => {
            const { onDidDismiss, ...toastOptions } = options;
            const result = present({
              ...toastOptions,
              onDidDismiss: (event) => {
                try {
                  onDidDismiss?.(event);
                } finally {
                  resolve();
                }
              },
            });
            if (!result || typeof result.then !== 'function') {
              resolve();
              return;
            }
            void result.catch(() => resolve());
          }),
      );
      toastQueue = next.catch(() => undefined);

      return next;
    },
    [present],
  );

  return [presentQueued, dismiss];
}
