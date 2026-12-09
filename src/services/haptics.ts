import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

/** Tiny tactile confirmations. Silently does nothing where haptics are unavailable (web, tests). */
export function tapFeedback(): void {
  void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
}

export function successFeedback(): void {
  void Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
}
