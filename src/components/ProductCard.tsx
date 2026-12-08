import { IonBadge, IonButton, IonCard, IonCardContent, IonIcon, IonText } from '@ionic/react';
import { addOutline, flash, heart, heartOutline, star } from 'ionicons/icons';

import { assetUrl } from '../services/api';
import type { Product } from '../services/types';

import RatingStars from './RatingStars';

interface Props {
  product: Product;
  onOpen: () => void;
  onAdd: () => void;
  addLabel?: string;
  busy?: boolean;
  favorite?: boolean;
  favoriteBusy?: boolean;
  onToggleFavorite?: () => void;
}

export default function ProductCard({
  product,
  onOpen,
  onAdd,
  addLabel = 'Add to cart',
  busy = false,
  favorite,
  favoriteBusy = false,
  onToggleFavorite,
}: Props): React.JSX.Element {
  return (
    <IonCard className="cafebara-product-card" onClick={onOpen}>
      {product.image_url ? (
        <img
          className="cafebara-product-image"
          src={assetUrl(product.image_url) ?? undefined}
          alt={product.name}
          loading="lazy"
        />
      ) : null}
      <IonCardContent>
        <div className="cafebara-product-labels">
          <small className="cafebara-product-category">{product.category_name ?? 'Cafébara menu'}</small>
          <IonBadge
            className="cafebara-stock-badge"
            color={product.stock_status === 'out' ? 'danger' : product.stock_status === 'low' ? 'warning' : 'success'}
          >
            {product.stock_label}
          </IonBadge>
        </div>
        {product.is_special || product.is_featured ? (
          <div className="cafebara-product-badges">
            {product.is_special ? (
              <IonBadge color="warning">
                <IonIcon aria-hidden="true" icon={flash} />
                Today&apos;s special
              </IonBadge>
            ) : null}
            {product.is_featured ? (
              <IonBadge color="primary">
                <IonIcon aria-hidden="true" icon={star} />
                Featured
              </IonBadge>
            ) : null}
          </div>
        ) : null}
        <RatingStars rating={product.rating} />
        <div className="cafebara-product-row">
          <div>
            <h3>
              <button
                type="button"
                className="cafebara-product-open"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpen();
                }}
              >
                {product.name}
              </button>
            </h3>
            <IonText color="medium">
              <p className="cafebara-product-description">{product.description}</p>
            </IonText>
          </div>
          <IonText color="primary">
            <strong>₱{Number(product.price).toFixed(2)}</strong>
          </IonText>
        </div>
        <div className="cafebara-product-actions">
          {onToggleFavorite ? (
            <IonButton
              fill="clear"
              color={favorite ? 'danger' : 'medium'}
              aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
              disabled={favoriteBusy}
              onClick={(event) => {
                event.stopPropagation();
                onToggleFavorite();
              }}
            >
              <IonIcon
                key={favorite ? 'on' : 'off'}
                aria-hidden="true"
                className={favorite ? 'cafebara-heart-pop' : undefined}
                icon={favorite ? heart : heartOutline}
              />
            </IonButton>
          ) : null}
          <IonButton
            fill="outline"
            disabled={busy || product.stock_status === 'out'}
            onClick={(event) => {
              event.stopPropagation();
              onAdd();
            }}
          >
            <IonIcon aria-hidden="true" icon={addOutline} slot="start" />
            {addLabel}
          </IonButton>
        </div>
      </IonCardContent>
    </IonCard>
  );
}
