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
  IonSelect,
  IonSelectOption,
  IonText,
} from '@ionic/react';
import { cafeOutline } from 'ionicons/icons';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import AppHeader from '../components/AppHeader';
import ProductCard from '../components/ProductCard';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAppToast } from '../hooks/useAppToast';
import { ApiError, assetUrl, firstError } from '../services/api';
import { addToCart } from '../services/cartService';
import { getHighlights, listCategories, listProducts } from '../services/catalogService';
import { addFavorite, listFavorites, removeFavorite } from '../services/favoriteService';
import type { Category, PaginationMeta, Product, ProductHighlights } from '../services/types';

interface Props {
  publicView?: boolean;
}

export default function Products({ publicView = false }: Props): React.JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const initialQuery = new URLSearchParams(location.search);
  const [presentToast] = useAppToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [highlights, setHighlights] = useState<ProductHighlights | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchText, setSearchText] = useState(initialQuery.get('q') ?? '');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categoryId, setCategoryId] = useState(initialQuery.get('category_id') ?? '');
  const [minAmount, setMinAmount] = useState(initialQuery.get('min_amount') ?? '');
  const [maxAmount, setMaxAmount] = useState(initialQuery.get('max_amount') ?? '');
  const [sort, setSort] = useState(initialQuery.get('sort') ?? 'name');
  const [activeQuery, setActiveQuery] = useState(initialQuery.get('q')?.trim() ?? '');
  const [activeCategory, setActiveCategory] = useState(initialQuery.get('category_id') ?? '');
  const [activeMinAmount, setActiveMinAmount] = useState(initialQuery.get('min_amount') ?? '');
  const [activeMaxAmount, setActiveMaxAmount] = useState(initialQuery.get('max_amount') ?? '');
  const [activeSort, setActiveSort] = useState(initialQuery.get('sort') ?? 'name');
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [favoriteBusy, setFavoriteBusy] = useState<number | null>(null);
  const [favoriteAccessDenied, setFavoriteAccessDenied] = useState(false);

  useEffect(() => {
    void listCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  const load = useCallback(
    async (
      q = activeQuery,
      category = activeCategory,
      min = activeMinAmount,
      max = activeMaxAmount,
      sortBy = activeSort,
    ) => {
      setLoading(true);
      setError(null);
      try {
        const [menu, featured, saved] = await Promise.all([
          listProducts({
            q,
            categoryId: category,
            minAmount: min,
            maxAmount: max,
            sort: sortBy,
            page: 0,
          }),
          getHighlights(),
          publicView
            ? Promise.resolve(null)
            : listFavorites().catch((error: unknown) => {
                if (error instanceof ApiError && error.status === 403) return null;
                throw error;
              }),
        ]);
        setProducts(menu.products);
        setPagination(menu.pagination ?? null);
        setPage(0);
        setFavoriteIds(saved ? saved.favorites.map((favorite) => favorite.product_id) : []);
        setFavoriteAccessDenied(!publicView && saved === null);
        setHighlights(featured);
      } catch (loadError) {
        setError(firstError(loadError));
      } finally {
        setLoading(false);
      }
    },
    [activeCategory, activeMaxAmount, activeMinAmount, activeQuery, activeSort, publicView],
  );

  useEffect(() => {
    void Promise.resolve().then(() => void load());
  }, [load]);

  function applyFilters() {
    const query = searchText.trim();
    const min = minAmount.trim();
    const max = maxAmount.trim();
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (categoryId) params.set('category_id', categoryId);
    if (min) params.set('min_amount', min);
    if (max) params.set('max_amount', max);
    if (sort !== 'name') params.set('sort', sort);
    const search = params.toString();
    navigate(`/products${search ? `?${search}` : ''}`, { replace: true });
    setActiveQuery(query);
    setActiveCategory(categoryId);
    setActiveMinAmount(min);
    setActiveMaxAmount(max);
    setActiveSort(sort);
  }

  function clearFilters() {
    if (location.search) navigate('/products', { replace: true });
    setSearchText('');
    setCategoryId('');
    setMinAmount('');
    setMaxAmount('');
    setSort('name');
    setActiveQuery('');
    setActiveCategory('');
    setActiveMinAmount('');
    setActiveMaxAmount('');
    setActiveSort('name');
  }

  async function loadMore() {
    if (!pagination || page + 1 >= pagination.page_count) {
      return;
    }
    setLoadingMore(true);
    try {
      const next = await listProducts({
        q: activeQuery,
        categoryId: activeCategory,
        minAmount: activeMinAmount,
        maxAmount: activeMaxAmount,
        sort: activeSort,
        page: page + 1,
      });
      setProducts((current) => [...current, ...next.products]);
      setPagination(next.pagination ?? null);
      setPage(page + 1);
    } catch (moreError) {
      await presentToast({ message: firstError(moreError), duration: 2500, color: 'danger' });
    } finally {
      setLoadingMore(false);
    }
  }

  async function add(product: Product) {
    if (publicView) {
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
    } catch (addError) {
      await presentToast({ message: firstError(addError), duration: 2500, color: 'danger' });
    } finally {
      setAdding(null);
    }
  }

  async function toggleFavorite(product: Product) {
    setFavoriteBusy(product.id);
    try {
      if (favoriteIds.includes(product.id)) {
        await removeFavorite(product.id);
      } else {
        await addFavorite(product.id);
      }
      await presentToast({
        message: favoriteIds.includes(product.id)
          ? `${product.name} removed from your favorites.`
          : `${product.name} added to your favorites.`,
        duration: 1800,
        color: 'success',
        position: 'bottom',
      });
      const saved = await listFavorites();
      setFavoriteIds(saved.favorites.map((favorite) => favorite.product_id));
    } catch (favoriteError) {
      await presentToast({ message: firstError(favoriteError), duration: 2500, color: 'danger' });
    } finally {
      setFavoriteBusy(null);
    }
  }

  function productCard(product: Product): React.JSX.Element {
    return (
      <ProductCard
        key={product.id}
        product={product}
        busy={adding === product.id}
        addLabel={publicView ? 'Sign in' : 'Add to cart'}
        favorite={publicView || favoriteAccessDenied ? undefined : favoriteIds.includes(product.id)}
        favoriteBusy={publicView || favoriteAccessDenied ? undefined : favoriteBusy === product.id}
        onToggleFavorite={publicView || favoriteAccessDenied ? undefined : () => void toggleFavorite(product)}
        onOpen={() => navigate(`/products/${product.id}`)}
        onAdd={() => void add(product)}
      />
    );
  }

  function highlightStrip(title: string, items: Product[]): React.JSX.Element | null {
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

  const filtered =
    activeQuery !== '' ||
    activeCategory !== '' ||
    activeMinAmount !== '' ||
    activeMaxAmount !== '' ||
    activeSort !== 'name';
  const activeOptions =
    activeCategory !== '' || activeMinAmount !== '' || activeMaxAmount !== '' || activeSort !== 'name';

  return (
    <IonPage>
      <AppHeader title="Menu" publicRoute={publicView} />
      <IonContent className={publicView ? 'ion-padding cafebara-public-menu' : 'ion-padding'}>
        <div className={publicView ? 'cafebara-intro cafebara-menu-intro' : 'cafebara-intro'}>
          <IonText>
            {publicView ? <p className="cafebara-menu-intro-label">Cafébara menu</p> : null}
            <h1>{publicView ? 'Find your next favorite.' : 'Cafébara menu'}</h1>
            <p>
              {publicView
                ? 'Browse active drinks and bites. Sign in to add items to your cart.'
                : 'Fresh coffee and pastries, made for your day.'}
            </p>
          </IonText>
          {publicView ? <IonButton routerLink="/login">Sign in to order</IonButton> : null}
          {publicView ? (
            <img className="cafebara-menu-intro-logo" src="/Cafebara_logo-320.png" alt="" aria-hidden="true" />
          ) : null}
        </div>
        {!publicView && (
          <IonRefresher slot="fixed" onIonRefresh={(event) => void load().finally(() => event.detail.complete())}>
            <IonRefresherContent />
          </IonRefresher>
        )}
        <div className="cafebara-menu-filters">
          <IonInput
            label="Search the menu"
            labelPlacement="stacked"
            fill="outline"
            placeholder="e.g. latte"
            value={searchText}
            onIonInput={(event) => setSearchText(String(event.detail.value ?? ''))}
          />
          <IonButton
            size="small"
            fill="outline"
            aria-expanded={filtersOpen}
            aria-controls="menu-filter-options"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            {filtersOpen ? 'Hide filters' : activeOptions ? 'Show filters (active)' : 'Show filters'}
          </IonButton>
          <div id="menu-filter-options" className="cafebara-filter-options" hidden={!filtersOpen}>
            <IonSelect
              label="Category"
              labelPlacement="stacked"
              fill="outline"
              value={categoryId}
              interface="popover"
              onIonChange={(event) => setCategoryId(String(event.detail.value ?? ''))}
            >
              <IonSelectOption value="">All categories</IonSelectOption>
              {categories.map((category) => (
                <IonSelectOption key={category.id} value={String(category.id)}>
                  {category.name}
                </IonSelectOption>
              ))}
            </IonSelect>
            <IonInput
              label="Min price"
              labelPlacement="stacked"
              fill="outline"
              type="number"
              min="0"
              placeholder="0.00"
              value={minAmount}
              onIonInput={(event) => setMinAmount(String(event.detail.value ?? ''))}
            />
            <IonInput
              label="Max price"
              labelPlacement="stacked"
              fill="outline"
              type="number"
              min="0"
              placeholder="500.00"
              value={maxAmount}
              onIonInput={(event) => setMaxAmount(String(event.detail.value ?? ''))}
            />
            <IonSelect
              label="Sort by"
              labelPlacement="stacked"
              fill="outline"
              value={sort}
              interface="popover"
              onIonChange={(event) => setSort(String(event.detail.value ?? 'name'))}
            >
              <IonSelectOption value="name">Name: A to Z</IonSelectOption>
              <IonSelectOption value="-name">Name: Z to A</IonSelectOption>
              <IonSelectOption value="price">Price: low to high</IonSelectOption>
              <IonSelectOption value="-price">Price: high to low</IonSelectOption>
            </IonSelect>
          </div>
          <IonButton size="small" onClick={applyFilters}>
            Search
          </IonButton>
          <IonButton size="small" fill="outline" onClick={clearFilters}>
            Clear
          </IonButton>
        </div>
        {favoriteAccessDenied ? <p>Favorites are unavailable for your account.</p> : null}
        {loading ? (
          <LoadingState label="Loading menu…" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : products.length === 0 ? (
          <EmptyState
            title={filtered ? 'No drinks found matching your search.' : 'The menu is still brewing.'}
            message={filtered ? 'Try another category or keyword.' : 'Fresh drinks and bites will be here soon.'}
            action={filtered ? { label: 'Browse menu', onClick: clearFilters } : undefined}
          />
        ) : (
          <>
            <h2 className="cafebara-section-title">{filtered ? 'Search results' : 'All drinks & bites'}</h2>
            <div className="cafebara-product-list">{products.map(productCard)}</div>
            {pagination && page + 1 < pagination.page_count ? (
              <IonButton expand="block" fill="outline" disabled={loadingMore} onClick={() => void loadMore()}>
                {loadingMore ? 'Loading…' : 'Load more'}
              </IonButton>
            ) : null}
          </>
        )}
        {!filtered && highlights ? (
          <>
            {highlightStrip("Today's specials", highlights.special_products)}
            {highlightStrip('Featured drinks & bites', highlights.featured_products)}
            <section className="cafebara-highlight-section">
              <h2 className="cafebara-section-title">{publicView ? 'Most ordered menu' : 'Best sellers'}</h2>
              {highlights.best_sellers.length > 0 ? (
                <IonList lines="none" className="cafebara-best-sellers">
                  {highlights.best_sellers.map((item, index) => (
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
              ) : (
                <IonText color="medium">
                  <p>No completed orders yet.</p>
                </IonText>
              )}
            </section>
          </>
        ) : null}
      </IonContent>
    </IonPage>
  );
}
