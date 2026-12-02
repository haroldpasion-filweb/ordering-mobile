import { useEffect, useState } from 'react';

import { ApiError } from '../services/api';
import { syncAppBadge } from '../services/appBadge';
import { getCart } from '../services/cartService';
import { getCustomerSummary } from '../services/customerService';
import { getLoyalty } from '../services/loyaltyService';
import { unreadCount } from '../services/notificationService';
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
    let cartRequestId = 0;
    let unreadRequestId = 0;
    let summaryRequestId = 0;
    let loyaltyRequestId = 0;

    const refresh = () => {
      if (document.hidden) return;
      const requestId = ++loyaltyRequestId;
      void getLoyalty()
        .then((result) => {
          if (active && requestId === loyaltyRequestId) setLoyalty(result);
        })
        .catch((error: unknown) => {
          if (!active || requestId !== loyaltyRequestId) return;
          if (error instanceof ApiError && error.status === 403) setLoyalty(null);
          else console.error('Unable to refresh rewards:', error);
        });
      const cartId = ++cartRequestId;
      void getCart()
        .then((result) => {
          if (active && cartId === cartRequestId) setCartCount(result.count);
        })
        .catch((error: unknown) => {
          if (!active || cartId !== cartRequestId) return;
          if (error instanceof ApiError && error.status === 403) setCartCount(0);
          else console.error('Unable to refresh cart count:', error);
        });
      const unreadId = ++unreadRequestId;
      void unreadCount()
        .then((count) => {
          if (!active || unreadId !== unreadRequestId) return;
          setUnread(count);
          void syncAppBadge(count);
        })
        .catch((error: unknown) => {
          if (!active || unreadId !== unreadRequestId) return;
          if (error instanceof ApiError && error.status === 403) {
            setUnread(0);
            void syncAppBadge(0);
          } else console.error('Unable to refresh notification count:', error);
        });
      const summaryId = ++summaryRequestId;
      void getCustomerSummary()
        .then((result) => {
          if (!active || summaryId !== summaryRequestId) return;
          setFavoriteCount(result.favorite_count ?? 0);
          setActiveOrderCount(result.active_order_count ?? 0);
        })
        .catch((error: unknown) => {
          if (!active || summaryId !== summaryRequestId) return;
          if (error instanceof ApiError && error.status === 403) {
            setFavoriteCount(0);
            setActiveOrderCount(0);
          } else console.error('Unable to refresh order count:', error);
        });
    };

    const onCartChange = (event: Event) => {
      const count = (event as CustomEvent<{ count?: number }>).detail?.count;
      if (typeof count === 'number') {
        cartRequestId += 1;
        setCartCount(count);
      }
    };

    void refresh();
    const timer = window.setInterval(() => void refresh(), 30000);
    const onVisibility = () => {
      if (!document.hidden) void refresh();
    };
    window.addEventListener('cafebara:cartchange', onCartChange);
    window.addEventListener('cafebara:rewardschange', refresh);
    window.addEventListener('cafebara:notificationschange', refresh);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('cafebara:cartchange', onCartChange);
      window.removeEventListener('cafebara:rewardschange', refresh);
      window.removeEventListener('cafebara:notificationschange', refresh);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled]);

  return { cartCount, unread, activeOrderCount, favoriteCount, loyalty };
}
