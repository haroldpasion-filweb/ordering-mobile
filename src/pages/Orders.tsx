import {
  IonButton,
  IonCard,
  IonCardContent,
  IonContent,
  IonIcon,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonText,
  useIonViewWillEnter,
} from '@ionic/react';
import { chevronForward } from 'ionicons/icons';
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import AppHeader from '../components/AppHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import StatusBadge from '../components/StatusBadge';
import { firstError } from '../services/api';
import { listOrders } from '../services/orderService';
import { ORDER_TONES, type Order } from '../services/types';

type OrderFilter = 'all' | 'pending' | 'completed' | 'cancelled';

const FILTERS: { value: OrderFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function Orders(): React.JSX.Element {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (status: OrderFilter = filter) => {
      setLoading(true);
      setError(null);
      try {
        const result = await listOrders({ status: status === 'all' ? undefined : status });
        setOrders(result.orders);
      } catch (loadError) {
        setError(firstError(loadError));
      } finally {
        setLoading(false);
      }
    },
    [filter],
  );

  useIonViewWillEnter(() => {
    void load(filter);
  });

  return (
    <IonPage>
      <AppHeader title="Orders" backHref="/account" />
      <IonContent className="ion-padding">
        <IonRefresher slot="fixed" onIonRefresh={(event) => void load().finally(() => event.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        <div className="cafebara-orders-head">
          <span className="cafebara-detail-kicker">Customer orders</span>
          <div className="cafebara-order-row">
            <IonText>
              <h1>Orders</h1>
              <p>Review order details.</p>
            </IonText>
            <IonButton fill="outline" size="small" onClick={() => navigate('/cart')}>
              Open cart
            </IonButton>
          </div>
          <div className="cafebara-filter-chips">
            {FILTERS.map(({ value, label }) => (
              <IonButton
                key={value}
                size="small"
                fill={filter === value ? 'solid' : 'outline'}
                onClick={() => {
                  setFilter(value);
                  void load(value);
                }}
              >
                {label}
              </IonButton>
            ))}
          </div>
        </div>
        {loading ? (
          <LoadingState variant="rows" label="Loading orders…" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : orders.length === 0 ? (
          <EmptyState
            title={filter === 'all' ? 'No orders yet' : 'No matching orders'}
            message={
              filter === 'all' ? 'Place an order and it will appear here.' : 'Choose another status to see your orders.'
            }
            action={{ label: 'Browse menu', onClick: () => navigate('/products') }}
          />
        ) : (
          <IonList lines="none" className="cafebara-order-list">
            {orders.map((order) => (
              <IonCard
                button
                key={order.id}
                data-tone={ORDER_TONES[order.status]}
                onClick={() => navigate(`/orders/${order.id}`)}
              >
                <IonCardContent>
                  <div className="cafebara-order-row">
                    <div>
                      <h3>{order.order_number}</h3>
                      <IonText color="medium">
                        <p>{new Date(order.created_at * 1000).toLocaleString()}</p>
                      </IonText>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="cafebara-order-row">
                    <IonText color="primary">
                      <strong>₱{Number(order.total_amount).toFixed(2)}</strong>
                    </IonText>
                    <IonIcon aria-hidden="true" icon={chevronForward} color="medium" />
                  </div>
                </IonCardContent>
              </IonCard>
            ))}
          </IonList>
        )}
      </IonContent>
    </IonPage>
  );
}
