import { IonIcon } from '@ionic/react';
import { star, starHalf, starOutline } from 'ionicons/icons';

interface Props {
  rating?: { average: number; count: number } | null;
}

export default function RatingStars({ rating }: Props): React.JSX.Element {
  const average = Number(rating?.average ?? 0);
  const count = Number(rating?.count ?? 0);

  if (count === 0) {
    return (
      <span className="cafebara-rating cafebara-rating-empty">
        <IonIcon aria-hidden="true" icon={starOutline} /> No reviews yet
      </span>
    );
  }

  const rounded = Math.round(average * 2) / 2;
  const full = Math.floor(rounded);
  const half = rounded - full >= 0.5;
  const empty = Math.max(0, 5 - full - (half ? 1 : 0));

  return (
    <span
      className="cafebara-rating"
      role="img"
      aria-label={`Average rating ${average.toFixed(1)} out of 5 from ${count} review(s)`}
    >
      {Array.from({ length: full }, (_, index) => (
        <IonIcon key={`full-${index}`} aria-hidden="true" icon={star} />
      ))}
      {half ? <IonIcon aria-hidden="true" icon={starHalf} /> : null}
      {Array.from({ length: empty }, (_, index) => (
        <IonIcon key={`empty-${index}`} aria-hidden="true" icon={starOutline} />
      ))}
      <small>
        {average.toFixed(1)} ({count})
      </small>
    </span>
  );
}
