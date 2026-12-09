import {
  IonBadge,
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTextarea,
} from '@ionic/react';
import { addOutline, cartOutline, flash, heart, heartOutline, removeOutline, star } from 'ionicons/icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import AppHeader from '../components/AppHeader';
import RatingStars from '../components/RatingStars';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { useAppToast } from '../hooks/useAppToast';
import { ApiError, assetUrl, firstError } from '../services/api';
import { addToCart, normalizeQuantity } from '../services/cartService';
import { getProduct } from '../services/catalogService';
import { choose, defaultSelection, isSelected, unitPrice } from '../services/drinkOptions';
import { addFavorite, isFavorite, listFavorites, removeFavorite } from '../services/favoriteService';
import { createReview, getReviews } from '../services/reviewService';
import type { DrinkSelection, Product, ReviewList } from '../services/types';

interface Props {
  publicView?: boolean;
}

export default function ProductDetail({ publicView = false }: Props): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const isGuest = publicView || !user;
  const navigate = useNavigate();
  const [presentToast] = useAppToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ReviewList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [favorite, setFavorite] = useState(false);
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const [favoriteAccessDenied, setFavoriteAccessDenied] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const [selection, setSelection] = useState<DrinkSelection>({});
  const [orderId, setOrderId] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const loadedKey = useRef<string | null>(null);

  const load = useCallback(async () => {
    const productId = Number(id);
    setLoading(true);
    setError(null);
    if (!Number.isInteger(productId) || productId <= 0) {
      setLoading(false);
      return;
    }
    try {
      if (isGuest) {
        const [nextProduct, nextReviews] = await Promise.all([getProduct(productId), getReviews(productId, false)]);
        setProduct(nextProduct);
        setSelection(nextProduct.customization ? defaultSelection(nextProduct.customization) : {});
        setReviews(nextReviews);
        setFavorite(false);
        setOrderId(null);
        return;
      }

      const [nextProduct, saved, nextReviews] = await Promise.all([
        getProduct(productId),
        listFavorites().catch((error: unknown) => {
          if (error instanceof ApiError && error.status === 403) return null;
          throw error;
        }),
        getReviews(productId),
      ]);
      setProduct(nextProduct);
      setSelection(nextProduct.customization ? defaultSelection(nextProduct.customization) : {});
      setFavoriteAccessDenied(saved === null);
      setFavorite(saved !== null && isFavorite(saved.favorites, nextProduct.id));
      setReviews(nextReviews);
      setOrderId(nextReviews.eligible_orders[0]?.id ?? null);
    } catch (loadError) {
      setError(firstError(loadError));
    } finally {
      setLoading(false);
    }
  }, [id, isGuest]);

  useEffect(() => {
    const key = `${isGuest ? 'guest' : 'customer'}:${id ?? ''}`;
    if (loadedKey.current === key) {
      return;
    }
    loadedKey.current = key;
    void Promise.resolve().then(() => void load());
  }, [id, isGuest, load]);

  const groups = product?.customization ?? null;
  const unit = product ? (groups ? unitPrice(product.price, groups, selection) : Number(product.price)) : 0;
  const selectedQuantity = normalizeQuantity(quantity);

  function changeQuantity(delta: number) {
    setQuantity(String(Math.min(99, Math.max(1, selectedQuantity + delta))));
  }

  async function add() {
    if (!product) {
      return;
    }
    if (isGuest) {
      navigate('/login', { state: { from: `/products/${product.id}` } });
      return;
    }
    setBusy(true);
    try {
      const selected = normalizeQuantity(quantity);
      const cart = groups ? await addToCart(product.id, selected, selection) : await addToCart(product.id, selected);
      await presentToast({
        message: `${selected} × ${product.name} added. ${cart.count} item${cart.count === 1 ? '' : 's'} in your cart.`,
        duration: 1800,
        color: 'success',
        position: 'bottom',
        buttons: [{ text: 'View cart', handler: () => navigate('/cart') }],
      });
    } catch (addError) {
      await presentToast({ message: firstError(addError), duration: 2500, color: 'danger' });
    } finally {
      setBusy(false);
    }
  }

  async function toggleFavorite() {
    if (!product) {
      return;
    }
    setFavoriteBusy(true);
    try {
      if (favorite) {
        await removeFavorite(product.id);
      } else {
        await addFavorite(product.id);
      }
      setFavorite(!favorite);
      await presentToast({
        message: `${product.name} ${favorite ? 'removed from' : 'added to'} your favorites.`,
        duration: 1800,
        color: 'success',
        position: 'bottom',
      });
    } catch (favoriteError) {
      await presentToast({ message: firstError(favoriteError), duration: 2500, color: 'danger' });
    } finally {
      setFavoriteBusy(false);
    }
  }

  async function submitReview() {
    if (!product || orderId === null) {
      return;
    }
    setReviewBusy(true);
    try {
      await createReview({
        product_id: product.id,
        order_id: orderId,
        rating,
        review: reviewText.trim(),
      });
      await presentToast({ message: 'Thanks for your review.', duration: 1800, color: 'success' });
      setReviewText('');
      const refreshed = await getReviews(product.id);
      setReviews(refreshed);
      setOrderId(refreshed.eligible_orders[0]?.id ?? null);
    } catch (reviewError) {
      await presentToast({ message: firstError(reviewError), duration: 2500, color: 'danger' });
    } finally {
      setReviewBusy(false);
    }
  }

  return (
    <IonPage>
      <AppHeader title="Product details" publicRoute={isGuest} backHref="/products" />
      <IonContent className="ion-padding">
        {!isGuest && (
          <IonRefresher slot="fixed" onIonRefresh={(event) => void load().finally(() => event.detail.complete())}>
            <IonRefresherContent />
          </IonRefresher>
        )}
        {loading ? (
          <LoadingState label="Loading product…" />
        ) : error || !product ? (
          <ErrorState message={error ?? 'Product not found.'} onRetry={() => void load()} />
        ) : (
          <div className="cafebara-detail">
            {product.image_url ? (
              <div className="cafebara-detail-hero">
                <img
                  className="cafebara-detail-image"
                  src={assetUrl(product.image_url) ?? undefined}
                  alt={product.name}
                  loading="lazy"
                />
              </div>
            ) : null}
            <div className="cafebara-detail-head">
              <IonText>
                <div className="cafebara-product-badges">
                  <IonBadge color="medium">{product.category_name ?? 'Cafébara menu'}</IonBadge>
                  {product.is_featured ? (
                    <IonBadge color="primary">
                      <IonIcon aria-hidden="true" icon={star} />
                      Featured
                    </IonBadge>
                  ) : null}
                  {product.is_special ? (
                    <IonBadge color="warning">
                      <IonIcon aria-hidden="true" icon={flash} />
                      Today&apos;s special
                    </IonBadge>
                  ) : null}
                </div>
                <RatingStars rating={product.rating} />
                <h1>{product.name}</h1>
                <p>{product.description}</p>
                <h2 className="cafebara-price">₱{unit.toFixed(2)}</h2>
              </IonText>
              {isGuest || favoriteAccessDenied ? null : (
                <IonButton
                  fill="clear"
                  color={favorite ? 'danger' : 'medium'}
                  aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
                  disabled={favoriteBusy}
                  onClick={() => void toggleFavorite()}
                >
                  <IonIcon aria-hidden="true" icon={favorite ? heart : heartOutline} />
                </IonButton>
              )}
            </div>
            {favoriteAccessDenied ? <p>Favorites are unavailable for your account.</p> : null}
            {isGuest ? null : (
              <div className="cafebara-add-quantity">
                <div className="cafebara-stepper-row">
                  <div>
                    <h3 className="cafebara-section-title">Quantity</h3>
                    <small>₱{unit.toFixed(2)} each</small>
                  </div>
                  <div className="cafebara-stepper" role="group" aria-label="Quantity">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={selectedQuantity <= 1}
                      onClick={() => changeQuantity(-1)}
                    >
                      <IonIcon aria-hidden="true" icon={removeOutline} />
                    </button>
                    <output aria-live="polite">{selectedQuantity}</output>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={selectedQuantity >= 99}
                      onClick={() => changeQuantity(1)}
                    >
                      <IonIcon aria-hidden="true" icon={addOutline} />
                    </button>
                  </div>
                </div>
                {groups
                  ? groups.map((group) => (
                      <fieldset className="cafebara-option-group" key={group.key}>
                        <legend>
                          {group.label}
                          {group.multiple ? <small> (optional)</small> : null}
                        </legend>
                        <div className="cafebara-option-chips" role={group.multiple ? 'group' : 'radiogroup'}>
                          {group.choices.map((choice) => {
                            const active = isSelected(selection, group, choice.value);
                            const change = Number(choice.price);
                            return (
                              <button
                                key={choice.value}
                                type="button"
                                role={group.multiple ? 'checkbox' : 'radio'}
                                aria-checked={active}
                                className={active ? 'cafebara-chip is-active' : 'cafebara-chip'}
                                onClick={() => setSelection(choose(selection, group, choice.value))}
                              >
                                {choice.label}
                                {change !== 0 ? (
                                  <small>
                                    {change > 0 ? '+' : '−'}₱{Math.abs(change).toFixed(0)}
                                  </small>
                                ) : null}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                    ))
                  : null}
              </div>
            )}
            <IonButton
              className="cafebara-add-button"
              expand="block"
              disabled={busy || product.stock_status === 'out'}
              onClick={() => void add()}
            >
              <IonIcon aria-hidden="true" icon={addOutline} slot="start" />
              {isGuest
                ? 'Sign in to add to cart'
                : busy
                  ? 'Adding…'
                  : `Add to cart · ₱${(unit * selectedQuantity).toFixed(2)}`}
            </IonButton>
            {isGuest ? null : (
              <IonButton expand="block" fill="outline" routerLink="/cart">
                <IonIcon aria-hidden="true" icon={cartOutline} slot="start" />
                View cart
              </IonButton>
            )}
            {reviews ? (
              <section className="cafebara-reviews">
                <h3>Customer reviews</h3>
                <RatingStars rating={reviews.summary} />
                {reviews.reviews.length === 0 ? (
                  <IonText color="medium">
                    <p>No reviews yet.</p>
                  </IonText>
                ) : (
                  <IonList lines="none" className="cafebara-review-list">
                    {reviews.reviews.map((review) => (
                      <IonItem key={review.id}>
                        <IonLabel className="ion-text-wrap">
                          <div className="cafebara-review-head">
                            <h3>{review.customer_name ?? 'Customer'}</h3>
                            <span className="cafebara-review-stars" aria-label={`${review.rating} out of 5 stars`}>
                              {'★'.repeat(review.rating)}
                              <span>{'★'.repeat(5 - review.rating)}</span>
                            </span>
                          </div>
                          <p>{review.review}</p>
                          <small>
                            {new Date(review.created_at * 1000).toLocaleDateString()} · Order{' '}
                            {review.order_number ?? '—'}
                          </small>
                        </IonLabel>
                      </IonItem>
                    ))}
                  </IonList>
                )}
                {!isGuest && reviews.eligible_orders.length > 0 ? (
                  <div className="cafebara-review-form">
                    <h3>Share your experience</h3>
                    <IonText color="medium">
                      <p>Only completed orders can be reviewed.</p>
                    </IonText>
                    <IonItem>
                      <IonSelect
                        label="Completed order"
                        labelPlacement="stacked"
                        value={orderId}
                        interface="popover"
                        onIonChange={(event) => setOrderId(Number(event.detail.value))}
                      >
                        {reviews.eligible_orders.map((order) => (
                          <IonSelectOption key={order.id} value={order.id}>
                            {order.order_number}
                          </IonSelectOption>
                        ))}
                      </IonSelect>
                    </IonItem>
                    <IonItem>
                      <IonSelect
                        label="Rating"
                        labelPlacement="stacked"
                        value={rating}
                        interface="popover"
                        onIonChange={(event) => setRating(Number(event.detail.value))}
                      >
                        {[5, 4, 3, 2, 1].map((value) => (
                          <IonSelectOption key={value} value={value}>
                            {value} {value === 1 ? 'star' : 'stars'}
                          </IonSelectOption>
                        ))}
                      </IonSelect>
                    </IonItem>
                    <IonTextarea
                      label="Your review"
                      label-placement="stacked"
                      placeholder="What did you think?"
                      maxlength={1000}
                      value={reviewText}
                      rows={3}
                      onIonInput={(event) => setReviewText(event.detail.value ?? '')}
                    />
                    <IonButton
                      expand="block"
                      disabled={reviewBusy || orderId === null || reviewText.trim().length === 0}
                      onClick={() => void submitReview()}
                    >
                      {reviewBusy ? 'Posting…' : 'Post review'}
                    </IonButton>
                  </div>
                ) : null}
              </section>
            ) : null}
          </div>
        )}
      </IonContent>
    </IonPage>
  );
}
