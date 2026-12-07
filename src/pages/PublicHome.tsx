import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonText,
} from '@ionic/react';
import { cafeOutline } from 'ionicons/icons';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import AppHeader from '../components/AppHeader';
import ProductCard from '../components/ProductCard';
import { ErrorState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { useAppToast } from '../hooks/useAppToast';
import { assetUrl, firstError } from '../services/api';
import { addToCart } from '../services/cartService';
import { getHighlights, listCategories } from '../services/catalogService';
import type { BestSeller, Category, Product, ProductHighlights } from '../services/types';

export default function PublicHome(): React.JSX.Element {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [presentToast] = useAppToast();
  const [highlights, setHighlights] = useState<ProductHighlights | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchText, setSearchText] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [adding, setAdding] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setHighlights(await getHighlights());
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => load());
    void listCategories().then(setCategories).catch(() => setCategories([]));
  }, [load]);

  function browseMenu(categoryId?: number): void {
    const params = new URLSearchParams();
    const query = searchText.trim();
    if (query) params.set('q', query);
    if (categoryId !== undefined) params.set('category_id', String(categoryId));
    const search = params.toString();
    navigate(`/products${search ? `?${search}` : ''}`);
  }

  async function add(product: Product): Promise<void> {
    if (!user) {
      navigate('/login', { state: { from: `/products/${product.id}` } });
      return;
    }

    setAdding(product.id);
    try {
      const cart = await addToCart(product.id);
      await presentToast({
        message: `${product.name} added to your cart. ${cart.count} item${cart.count === 1 ? '' : 's'} in your cart.`,
        duration: 1800,
        color: 'success',
        position: 'bottom',
        buttons: [{ text: 'View cart', handler: () => navigate('/cart') }],
      });
    } catch (error) {
      await presentToast({ message: firstError(error), duration: 2500, color: 'danger' });
    } finally {
      setAdding(null);
    }
  }

  function productCard(product: Product): React.JSX.Element {
    return (
      <ProductCard
        key={product.id}
        product={product}
        addLabel={user ? 'Add' : 'Sign in'}
        busy={adding === product.id}
        onOpen={() => navigate(`/products/${product.id}`)}
        onAdd={() => void add(product)}
      />
    );
  }

  function strip(title: string, items: Product[]): React.JSX.Element | null {
    if (items.length === 0) {
      return null;
    }
    return (
      <section className="cafebara-highlight-section">
        <h2 className="cafebara-section-title">{title}</h2>
        <div className="cafebara-highlight-strip">{items.map(productCard)}</div>
      </section>
    );
  }

  function bestSellers(items: BestSeller[]): React.JSX.Element | null {
    if (items.length === 0) {
      return null;
    }
    return (
      <section className="cafebara-highlight-section">
        <h2 className="cafebara-section-title">Most ordered menu</h2>
        <IonList lines="none" className="cafebara-best-sellers">
          {items.map((item, index) => (
            <IonItem key={item.product_id} button routerLink={`/products/${item.product_id}`}>
              {item.image_url ? (
                <img
                  className="cafebara-best-seller-image"
                  src={assetUrl(item.image_url) ?? undefined}
                  alt=""
                  slot="start"
                  loading="lazy"
                />
              ) : (
                <span className="cafebara-best-seller-image cafebara-best-seller-placeholder" slot="start">
                  <IonIcon aria-hidden="true" icon={cafeOutline} />
                </span>
              )}
              <span className="cafebara-rank" slot="start">
                #{index + 1}
              </span>
              <IonLabel>
                <h3>{item.product_name}</h3>
                <p>{item.quantity} sold</p>
              </IonLabel>
            </IonItem>
          ))}
        </IonList>
      </section>
    );
  }

  return (
    <IonPage>
      <AppHeader title="Cafébara" />
      <IonContent className="ion-padding cafebara-public">
        {user && (
          <IonRefresher slot="fixed" onIonRefresh={(event) => void load().finally(() => event.detail.complete())}>
            <IonRefresherContent />
          </IonRefresher>
        )}
        <section className="cafebara-public-hero">
          <img aria-hidden="true" className="cafebara-public-logo" src="/Cafebara_logo-320.png" alt="" loading="lazy" />
          <IonText>
            <h1>Good coffee, without the wait.</h1>
            <p>Browse featured drinks, see what everyone is ordering, and grab today&apos;s specials.</p>
          </IonText>
          <div className="cafebara-public-actions">
            <IonButton routerLink={user ? '/products' : '/login'}>{user ? 'Order now' : 'Sign in to order'}</IonButton>
            <IonButton fill="outline" routerLink="/products">
              Browse menu
            </IonButton>
          </div>
          {user ? null : <p className="cafebara-public-note">Orders, rewards and account features after sign in.</p>}
        </section>

        <section className="cafebara-home-discovery" aria-label="Find something to order">
          <div className="cafebara-home-search">
            <IonInput
              label="Search the menu"
              labelPlacement="stacked"
              fill="outline"
              placeholder="Try latte, tea, or pastry"
              value={searchText}
              onIonInput={(event) => setSearchText(String(event.detail.value ?? ''))}
              onKeyDown={(event) => {
                if (event.key === 'Enter') browseMenu();
              }}
            />
            <IonButton onClick={() => browseMenu()}>Search menu</IonButton>
          </div>
          {categories.length > 0 ? (
            <div className="cafebara-home-categories">
              <h2>Browse by category</h2>
              <div className="cafebara-category-chips">
                {categories.map((category) => (
                  <IonButton key={category.id} size="small" fill="outline" onClick={() => browseMenu(category.id)}>
                    {category.name}
                  </IonButton>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {loadError ? (
          <div className="cafebara-public-highlights" role="alert">
            <ErrorState message="Unable to load menu highlights." onRetry={() => void load()} />
          </div>
        ) : null}
        {highlights ? (
          <div className="cafebara-public-highlights">
            {strip("Today's specials", highlights.special_products)}
            {strip('Featured drinks & bites', highlights.featured_products)}
            {bestSellers(highlights.best_sellers)}
          </div>
        ) : null}
      </IonContent>
    </IonPage>
  );
}
