import { useEffect, useState } from 'react';

import { getCart } from '../services/cartService';
import { getCustomerSummary } from '../services/customerService';
import { getLoyalty } from '../services/loyaltyService';
import { unreadCount } from '../services/notificationService';
import { syncAppBadge } from '../services/appBadge';
import type { LoyaltySummary } from '../services/types';

interface HeaderCounts {
  cartCount: number;
  unread: number;
  activeOrderCount: number;
  favoriteCount: number;
  loyalty: LoyaltySummary | null;
}

export function useHeaderCounts(enabled: boolean): HeaderCounts {
  const [cartCount, setCartCount] = useState(0);
  const [unread, setUnread] = useState(0);
  const [activeOrderCount, setActiveOrderCount] = useState(0);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let active = true;

    const refresh = async () => {
      const [cartResult, unreadResult, loyaltyResult, summaryResult] = await Promise.allSettled([
        getCart(),
        unreadCount(),
        getLoyalty(),
        getCustomerSummary(),
      ]);
      if (!active) {
        return;
      }
      if (cartResult.status === 'fulfilled') setCartCount(cartResult.value.count);
      if (unreadResult.status === 'fulfilled') setUnread(unreadResult.value);
      if (loyaltyResult.status === 'fulfilled') setLoyalty(loyaltyResult.value);
      if (summaryResult.status === 'fulfilled') {
        setFavoriteCount(summaryResult.value.favorite_count ?? 0);
        setActiveOrderCount(summaryResult.value.active_order_count ?? 0);
      }
      const nextUnread = unreadResult.status === 'fulfilled' ? unreadResult.value : unread;
      void syncAppBadge(nextUnread);
    };

    const onCartChange = (event: Event) => {
      const count = (event as CustomEvent<{ count?: number }>).detail?.count;
      if (typeof count === 'number') {
        setCartCount(count);
      }
    };

    void refresh();
    const timer = window.setInterval(() => void refresh(), 30000);
    window.addEventListener('cafebara:cartchange', onCartChange);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('cafebara:cartchange', onCartChange);
    };
  }, [enabled]);

  return { cartCount, unread, activeOrderCount, favoriteCount, loyalty };
}
