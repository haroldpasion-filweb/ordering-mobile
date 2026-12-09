import {
  IonBadge,
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonText,
  useIonAlert,
  useIonViewWillEnter,
} from '@ionic/react';
import { refreshOutline } from 'ionicons/icons';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import AppHeader from '../components/AppHeader';
import { ErrorState, LoadingState } from '../components/StateViews';
import StatusBadge from '../components/StatusBadge';
import { useAppToast } from '../hooks/useAppToast';
import { firstError } from '../services/api';
import { cancelOrder, getOrder } from '../services/orderService';
import { ORDER_TONES, type Order } from '../services/types';

const ACTIVE_STATUSES = new Set(['pending', 'confirmed', 'processing', 'ready_for_pickup']);

function durationLabel(seconds: number | null): string {
  if (seconds === null) {
    return '—';
  }
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

function waitingTime(order: Order, now: number): number | null {
  if (order.confirmed_at !== null) {
    return Math.max(0, order.confirmed_at - order.created_at);
  }
  return order.status === 'pending' ? Math.max(0, now - order.created_at) : null;
}

function preparationTime(order: Order, now: number): number | null {
  const start = order.processing_at ?? order.confirmed_at;
  if (start === null) {
    return null;
  }
  const end = order.ready_at ?? order.completed_at ?? now;
  return end < start ? null : end - start;
}

function priorityBadge(order: Order, now: number): { label: string; color: 'warning' | 'danger' } | null {
  if (!ACTIVE_STATUSES.has(order.status) || order.confirmed_at === null) {
    return null;
  }
  const elapsed = Math.max(0, now - order.confirmed_at);
  if (elapsed >= 30 * 60) {
    return { label: 'Waiting 30+ min', color: 'danger' };
  }
  if (elapsed >= 15 * 60) {
    return { label: 'Waiting 15+ min', color: 'warning' };
  }
  return null;
}

export default function OrderDetail(): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const [presentToast] = useAppToast();
  const [presentAlert] = useIonAlert();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    try {
      setOrder(await getOrder(Number(id)));
      setError(null);
    } catch (loadError) {
      setError(firstError(loadError));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useIonViewWillEnter(() => {
    void load();
  });

  useEffect(() => {
    void Promise.resolve().then(() => setNow(Math.floor(Date.now() / 1000)));
    const timer = window.setInterval(() => {
      setNow(Math.floor(Date.now() / 1000));
      void load();
    }, 20000);
    return () => window.clearInterval(timer);
  }, [load]);

  function confirmCancel() {
    void presentAlert({
      header: 'Cancel this order?',
      message: `${order?.order_number ?? 'This order'} will be cancelled.`,
      buttons: [
        { text: 'Keep order', role: 'cancel' },
        { text: 'Cancel order', role: 'destructive', handler: () => void cancel() },
      ],
    });
  }

  async function cancel() {
    setBusy(true);
    try {
      setOrder(await cancelOrder(Number(id)));
      await presentToast({ message: 'Order cancelled.', duration: 2000, color: 'success' });
    } catch (cancelError) {
      await presentToast({ message: firstError(cancelError), duration: 2500, color: 'danger' });
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <IonPage>
        <AppHeader title="Order details" backHref="/orders" />
        <IonContent className="ion-padding">
          <LoadingState label="Loading order…" />
        </IonContent>
      </IonPage>
    );
  }

  if (error || !order) {
    return (
      <IonPage>
        <AppHeader title="Order details" backHref="/orders" />
        <IonContent className="ion-padding">
          <ErrorState message={error ?? 'Order not found.'} onRetry={() => void load()} />
        </IonContent>
      </IonPage>
    );
  }

  const priority = priorityBadge(order, now);
  const milestones: { label: string; status: Order['status']; at: number | null }[] = [
    { label: 'Placed', status: 'pending', at: order.created_at },
    { label: 'Confirmed', status: 'confirmed', at: order.confirmed_at },
    { label: 'Processing', status: 'processing', at: order.processing_at },
    { label: 'Ready for pickup', status: 'ready_for_pickup', at: order.ready_at },
    { label: 'Completed', status: 'completed', at: order.completed_at },
    ...(order.status === 'cancelled'
      ? [{ label: 'Cancelled', status: 'cancelled' as const, at: order.updated_at }]
      : []),
  ].filter((milestone): milestone is { label: string; status: Order['status']; at: number } => milestone.at !== null);

  return (
    <IonPage>
      <AppHeader title={`Order ${order.order_number}`} backHref="/orders" />
      <IonContent className="ion-padding">
        <div className="cafebara-order-detail">
          <span className="cafebara-detail-kicker">Order details</span>
          <div className="cafebara-order-row">
            <IonText>
              <h1>{order.order_number}</h1>
            </IonText>
            {priority ? <IonBadge color={priority.color}>{priority.label}</IonBadge> : null}
          </div>

          <section className="cafebara-order-summary" data-tone={ORDER_TONES[order.status]}>
            <div>
              <span>Status</span>
              <strong>
                <StatusBadge status={order.status} />
              </strong>
            </div>
            <div>
              <span>Placed</span>
              <strong>{new Date(order.created_at * 1000).toLocaleString()}</strong>
            </div>
            <div>
              <span>Waiting time</span>
              <strong>{durationLabel(waitingTime(order, now))}</strong>
            </div>
            <div>
              <span>Preparation time</span>
              <strong>{durationLabel(preparationTime(order, now))}</strong>
            </div>
          </section>

          <section className="cafebara-panel cafebara-order-panel">
            <h2>Items in this order</h2>
            <IonList lines="none" className="cafebara-order-items">
              {order.items.map((item) => (
                <IonItem key={item.id}>
                  <IonLabel>
                    <h3>{item.product_name}</h3>
                    {item.options_label ? <p className="cafebara-line-options">{item.options_label}</p> : null}
                    <p>
                      {item.quantity} × ₱{Number(item.unit_price).toFixed(2)}
                    </p>
                  </IonLabel>
                  <IonText slot="end">
                    <strong>₱{Number(item.subtotal).toFixed(2)}</strong>
                  </IonText>
                </IonItem>
              ))}
            </IonList>
            <div className="cafebara-order-total">
              <IonText>
                <span>Total</span>
                <strong>₱{Number(order.total_amount).toFixed(2)}</strong>
              </IonText>
            </div>
            <p className="cafebara-order-note">This is an order summary. Payment is not recorded by this system.</p>
          </section>

          <section className="cafebara-panel cafebara-order-panel">
            <h2>Status history</h2>
            <IonList lines="none" className="cafebara-order-history">
              {milestones.map(({ label, status, at }) => (
                <IonItem key={`${label}-${at}`}>
                  <IonLabel>
                    <h3>{label}</h3>
                    <StatusBadge status={status} />
                  </IonLabel>
                  <IonText color="medium" slot="end">
                    <small>{at ? new Date(at * 1000).toLocaleString() : ''}</small>
                  </IonText>
                </IonItem>
              ))}
            </IonList>
          </section>

          <div className="cafebara-order-actions">
            <IonButton fill="outline" onClick={() => void load()}>
              <IonIcon aria-hidden="true" icon={refreshOutline} slot="start" />
              Refresh status
            </IonButton>
            {order.status === 'pending' ? (
              <IonButton fill="outline" color="danger" disabled={busy} onClick={confirmCancel}>
                Cancel order
              </IonButton>
            ) : null}
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
}
