import {
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonText,
  useIonViewWillEnter,
} from '@ionic/react';
import { imageOutline, trashOutline } from 'ionicons/icons';
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import AppHeader from '../components/AppHeader';
import ScrollableList from '../components/ScrollableList';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAppToast } from '../hooks/useAppToast';
import { assetUrl, firstError } from '../services/api';
import { listFavorites, removeFavorite } from '../services/favoriteService';
import type { Favorite, PaginationMeta } from '../services/types';

export default function Favorites(): React.JSX.Element {
  const navigate = useNavigate();
  const [presentToast] = useAppToast();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listFavorites();
      setFavorites(result.favorites);
      setPagination(result.pagination ?? null);
      setPage(0);
      setCollapsed(false);
    } catch (loadError) {
      setError(firstError(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useIonViewWillEnter(() => {
    void load();
  });

  async function remove(favorite: Favorite) {
    setRemoving(favorite.product_id);
    try {
      await removeFavorite(favorite.product_id);
      await presentToast({
        message: `${favorite.product?.name ?? 'Product'} removed from favorites.`,
        duration: 1800,
        color: 'success',
        position: 'bottom',
      });
      await load();
    } catch (removeError) {
      await presentToast({ message: firstError(removeError), duration: 2500, color: 'danger' });
    } finally {
      setRemoving(null);
    }
  }

  async function loadMore() {
    setLoadingMore(true);
    try {
      const next = await listFavorites(page + 1);
      setFavorites((current) => [...current, ...next.favorites]);
      setPagination(next.pagination ?? null);
      setPage(page + 1);
    } catch (loadError) {
      await presentToast({ message: firstError(loadError), duration: 2500, color: 'danger', position: 'bottom' });
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <IonPage>
      <AppHeader title="Favorites" backHref="/account" />
      <IonContent className="ion-padding">
        <div className="cafebara-intro">
          <IonText>
            <h1>Saved products</h1>
            <p>Your favorite Cafébara picks, ready for the next order.</p>
          </IonText>
        </div>
        <IonRefresher slot="fixed" onIonRefresh={(event) => void load().finally(() => event.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        {loading ? (
          <LoadingState variant="rows" label="Loading favorites…" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : favorites.length === 0 ? (
          <EmptyState
            title="No favorites yet"
            message="Tap the heart on a menu product to save it here."
            action={{ label: 'Browse menu', onClick: () => navigate('/products') }}
          />
        ) : (
          <>
            <ScrollableList count={collapsed ? Math.min(favorites.length, 5) : favorites.length} label="Saved products">
              <IonList lines="none" className="cafebara-favorite-list">
                {(collapsed ? favorites.slice(0, 5) : favorites).map((favorite) => (
                  <IonItemSliding key={favorite.id}>
                    <IonItem>
                      {favorite.product?.image_url ? (
                        <img
                          className="cafebara-favorite-image"
                          slot="start"
                          src={assetUrl(favorite.product.image_url) ?? undefined}
                          alt=""
                          loading="lazy"
                        />
                      ) : (
                        <IonIcon aria-hidden="true" icon={imageOutline} slot="start" color="primary" />
                      )}
                      <IonLabel>
                        <h3>{favorite.product?.name ?? `Product #${favorite.product_id}`}</h3>
                        {favorite.product ? <p>₱{Number(favorite.product.price).toFixed(2)}</p> : null}
                      </IonLabel>
                      <IonButton
                        slot="end"
                        fill="clear"
                        aria-label={`View ${favorite.product?.name ?? 'product'}`}
                        disabled={removing === favorite.product_id}
                        onClick={() => navigate(`/products/${favorite.product_id}`)}
                      >
                        View
                      </IonButton>
                      <IonButton
                        slot="end"
                        fill="clear"
                        color="danger"
                        aria-label={`Remove ${favorite.product?.name ?? 'product'}`}
                        disabled={removing === favorite.product_id}
                        onClick={() => void remove(favorite)}
                      >
                        <IonIcon aria-hidden="true" icon={trashOutline} />
                      </IonButton>
                    </IonItem>
                    <IonItemOptions side="end">
                      <IonItemOption
                        color="danger"
                        disabled={removing === favorite.product_id}
                        onClick={() => void remove(favorite)}
                      >
                        Delete
                      </IonItemOption>
                    </IonItemOptions>
                  </IonItemSliding>
                ))}
              </IonList>
            </ScrollableList>
            {favorites.length > 5 ? (
              <IonButton expand="block" fill="clear" onClick={() => setCollapsed(!collapsed)}>
                {collapsed ? 'Show more' : 'Show less'}
              </IonButton>
            ) : null}
            {!collapsed && pagination && page + 1 < pagination.page_count ? (
              <IonButton expand="block" fill="outline" disabled={loadingMore} onClick={() => void loadMore()}>
                {loadingMore ? 'Loading…' : 'Load more'}
              </IonButton>
            ) : null}
          </>
        )}
      </IonContent>
    </IonPage>
  );
}
