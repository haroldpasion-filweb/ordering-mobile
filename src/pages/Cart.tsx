import {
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
import { addOutline, imageOutline, removeOutline, trashOutline } from 'ionicons/icons';
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import AppHeader from '../components/AppHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAppToast } from '../hooks/useAppToast';
import { assetUrl, firstError } from '../services/api';
import { clearCart, getCart, removeCartItem, updateCartItem } from '../services/cartService';
import type { CartSummary } from '../services/types';

export default function Cart(): React.JSX.Element {
  const navigate = useNavigate();
  const [presentToast] = useAppToast();
  const [presentAlert] = useIonAlert();
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCart(await getCart());
    } catch (loadError) {
      setError(firstError(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useIonViewWillEnter(() => {
    void load();
  });

  async function change(productId: number, quantity: number) {
    setBusy(true);
    try {
      setCart(quantity === 0 ? await removeCartItem(productId) : await updateCartItem(productId, quantity));
    } catch (changeError) {
      await presentToast({ message: firstError(changeError), duration: 2500, color: 'danger' });
    } finally {
      setBusy(false);
    }
  }

  async function clear(): Promise<void> {
    setBusy(true);
    try {
      setCart(await clearCart());
      await presentToast({ message: 'Your cart has been cleared.', duration: 1800, color: 'success' });
    } catch (clearError) {
      await presentToast({ message: firstError(clearError), duration: 2500, color: 'danger' });
    } finally {
      setBusy(false);
    }
  }

  function confirmClear(): void {
    void presentAlert({
      header: 'Clear your cart?',
      message: 'This will remove every item from your cart.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Clear cart', role: 'destructive', handler: () => void clear() },
      ],
    });
  }

  return (
    <IonPage>
      <AppHeader title="Cart" backHref="/products" />
      <IonContent className="ion-padding">
        {loading ? (
          <LoadingState variant="rows" label="Loading cart…" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : !cart || cart.lines.length === 0 ? (
          <EmptyState
            title="Your cart is waiting for its first drink."
            message="Browse our menu to get started."
            action={{ label: 'Browse menu', onClick: () => navigate('/products') }}
          />
        ) : (
          <>
            <IonList lines="full" className="cafebara-cart-list">
              {cart.lines.map((line) => (
                <IonItem key={line.product.id}>
                  {line.product.image_url ? (
                    <img
                      className="cafebara-cart-image"
                      slot="start"
                      src={assetUrl(line.product.image_url) ?? undefined}
                      alt=""
                      loading="lazy"
                    />
                  ) : (
                    <IonIcon aria-hidden="true" icon={imageOutline} slot="start" color="primary" />
                  )}
                  <IonLabel>
                    <h3>{line.product.name}</h3>
                    {line.options_label ? <p className="cafebara-line-options">{line.options_label}</p> : null}
                    <p>₱{Number(line.unit_price ?? line.product.price).toFixed(2)} each</p>
                    <IonText color="primary">
                      <strong>₱{Number(line.subtotal).toFixed(2)}</strong>
                    </IonText>
                  </IonLabel>
                  <div className="cafebara-qty" slot="end">
                    <IonButton
                      fill="clear"
                      size="small"
                      disabled={busy}
                      aria-label={`Remove one ${line.product.name}`}
                      onClick={() => void change(line.product.id, line.quantity - 1)}
                    >
                      <IonIcon aria-hidden="true" icon={removeOutline} />
                    </IonButton>
                    <span>{line.quantity}</span>
                    <IonButton
                      fill="clear"
                      size="small"
                      disabled={busy}
                      aria-label={`Add one ${line.product.name}`}
                      onClick={() => void change(line.product.id, line.quantity + 1)}
                    >
                      <IonIcon aria-hidden="true" icon={addOutline} />
                    </IonButton>
                    <IonButton
                      fill="clear"
                      size="small"
                      color="danger"
                      disabled={busy}
                      aria-label={`Remove ${line.product.name}`}
                      onClick={() => void change(line.product.id, 0)}
                    >
                      <IonIcon aria-hidden="true" icon={trashOutline} />
                    </IonButton>
                  </div>
                </IonItem>
              ))}
            </IonList>
            <div className="cafebara-total">
              <IonText>
                <span>Order summary</span>
                <p>Items: {cart.count}</p>
                <h2>₱{Number(cart.total).toFixed(2)}</h2>
              </IonText>
            </div>
            <IonButton expand="block" fill="outline" color="danger" disabled={busy} onClick={confirmClear}>
              Clear cart
            </IonButton>
            <IonButton expand="block" routerLink="/checkout" disabled={busy}>
              Checkout
            </IonButton>
          </>
        )}
      </IonContent>
    </IonPage>
  );
}
