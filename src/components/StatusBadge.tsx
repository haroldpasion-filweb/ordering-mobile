import { IonBadge } from '@ionic/react';

import { ORDER_TONES, STATUS_LABELS, type OrderStatus } from '../services/types';

export default function StatusBadge({ status }: { status: OrderStatus }): React.JSX.Element {
  return (
    <IonBadge className="cafebara-status-badge" data-tone={ORDER_TONES[status] ?? 'unknown'}>
      {STATUS_LABELS[status] ?? status}
    </IonBadge>
  );
}
