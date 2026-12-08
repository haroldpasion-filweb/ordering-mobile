import { IonButton, IonIcon, IonText } from '@ionic/react';
import { alertCircleOutline, refreshOutline } from 'ionicons/icons';

type LoadingVariant = 'brew' | 'cards' | 'rows' | 'splash';

function BrewCup(): React.JSX.Element {
  return (
    <svg className="cafebara-cup" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="cafebara-cup-clip">
          <path d="M26 44h60v34a22 22 0 0 1-22 22H48a22 22 0 0 1-22-22z" />
        </clipPath>
      </defs>
      <path className="cafebara-steam cafebara-steam-1" d="M44 34c-6-6 6-10 0-18" />
      <path className="cafebara-steam cafebara-steam-2" d="M58 34c-6-6 6-10 0-18" />
      <path className="cafebara-steam cafebara-steam-3" d="M72 34c-6-6 6-10 0-18" />
      <g clipPath="url(#cafebara-cup-clip)">
        <rect className="cafebara-cup-fill" x="20" y="44" width="72" height="60" />
      </g>
      <path className="cafebara-cup-body" d="M26 44h60v34a22 22 0 0 1-22 22H48a22 22 0 0 1-22-22z" />
      <path className="cafebara-cup-handle" d="M86 54h6a10 10 0 0 1 0 20h-8" />
      <ellipse className="cafebara-cup-saucer" cx="56" cy="106" rx="36" ry="5" />
    </svg>
  );
}

function SkeletonCard(): React.JSX.Element {
  return (
    <div className="cafebara-skeleton-card" aria-hidden="true">
      <div className="cafebara-skeleton cafebara-skeleton-image" />
      <div className="cafebara-skeleton cafebara-skeleton-line" />
      <div className="cafebara-skeleton cafebara-skeleton-line is-short" />
      <div className="cafebara-skeleton cafebara-skeleton-pill" />
    </div>
  );
}

function SkeletonRow(): React.JSX.Element {
  return (
    <div className="cafebara-skeleton-row" aria-hidden="true">
      <div className="cafebara-skeleton cafebara-skeleton-thumb" />
      <div className="cafebara-skeleton-stack">
        <div className="cafebara-skeleton cafebara-skeleton-line" />
        <div className="cafebara-skeleton cafebara-skeleton-line is-short" />
      </div>
    </div>
  );
}

export function LoadingState({
  label = 'Loading…',
  variant = 'brew',
}: {
  label?: string;
  variant?: LoadingVariant;
}): React.JSX.Element {
  if (variant === 'cards') {
    return (
      <div className="cafebara-skeleton-grid" role="status" aria-live="polite">
        <span className="cafebara-visually-hidden">{label}</span>
        {[0, 1, 2, 3].map((key) => (
          <SkeletonCard key={key} />
        ))}
      </div>
    );
  }
  if (variant === 'rows') {
    return (
      <div className="cafebara-skeleton-list" role="status" aria-live="polite">
        <span className="cafebara-visually-hidden">{label}</span>
        {[0, 1, 2, 3].map((key) => (
          <SkeletonRow key={key} />
        ))}
      </div>
    );
  }
  return (
    <div
      className={variant === 'splash' ? 'cafebara-state cafebara-splash' : 'cafebara-state cafebara-brew'}
      role="status"
      aria-live="polite"
    >
      <BrewCup />
      <IonText color="medium">{label}</IonText>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }): React.JSX.Element {
  return (
    <div className="cafebara-state">
      <IonIcon aria-hidden="true" icon={alertCircleOutline} color="danger" />
      <IonText color="danger">{message}</IonText>
      {onRetry ? (
        <IonButton fill="outline" onClick={onRetry}>
          <IonIcon aria-hidden="true" icon={refreshOutline} slot="start" />
          Retry
        </IonButton>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: { label: string; onClick: () => void };
}): React.JSX.Element {
  return (
    <div className="cafebara-state">
      <IonText>
        <h3>{title}</h3>
        <p>{message}</p>
      </IonText>
      {action ? <IonButton onClick={action.onClick}>{action.label}</IonButton> : null}
    </div>
  );
}
