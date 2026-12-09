import { IonBadge, IonIcon } from '@ionic/react';
import {
  cafe,
  cafeOutline,
  cart,
  cartOutline,
  heart,
  heartOutline,
  home,
  homeOutline,
  mailOutline,
  mail,
  person,
  personOutline,
  receipt,
  receiptOutline,
} from 'ionicons/icons';
import { useLocation, useNavigate } from 'react-router-dom';

import { useHeaderCounts } from '../hooks/useHeaderCounts';
import { tapFeedback } from '../services/haptics';

type Badge = 'cart' | 'orders' | 'favorites';

interface Tab {
  label: string;
  path: string;
  icon: string;
  activeIcon: string;
  exact?: boolean;
  badge?: Badge;
  /** Extra path prefixes that keep this tab highlighted. */
  also?: string[];
}

const MEMBER_TABS: Tab[] = [
  { label: 'Menu', path: '/products', icon: cafeOutline, activeIcon: cafe },
  { label: 'Cart', path: '/cart', icon: cartOutline, activeIcon: cart, badge: 'cart', also: ['/checkout'] },
  { label: 'Orders', path: '/orders', icon: receiptOutline, activeIcon: receipt, badge: 'orders' },
  { label: 'Saved', path: '/favorites', icon: heartOutline, activeIcon: heart, badge: 'favorites' },
  { label: 'Account', path: '/account', icon: personOutline, activeIcon: person, also: ['/rewards', '/notifications'] },
];

const GUEST_TABS: Tab[] = [
  { label: 'Home', path: '/', icon: homeOutline, activeIcon: home, exact: true },
  { label: 'Menu', path: '/products', icon: cafeOutline, activeIcon: cafe },
  { label: 'Contact', path: '/contact', icon: mailOutline, activeIcon: mail, exact: true },
  { label: 'Sign in', path: '/login', icon: personOutline, activeIcon: person, exact: true },
];

/** Routes that bring their own sticky action bar, so the tab bar steps aside. */
function hidesNav(pathname: string): boolean {
  return pathname === '/checkout' || /^\/products\/[^/]+$/.test(pathname);
}

function isActive(tab: Tab, pathname: string): boolean {
  const paths = [tab.path, ...(tab.also ?? [])];
  return paths.some((path) => (tab.exact ? pathname === path : pathname === path || pathname.startsWith(`${path}/`)));
}

interface Props {
  signedIn: boolean;
}

export default function BottomNav({ signedIn }: Props): React.JSX.Element | null {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { cartCount, activeOrderCount, favoriteCount } = useHeaderCounts(signedIn);
  const counts: Record<Badge, number> = { cart: cartCount, orders: activeOrderCount, favorites: favoriteCount };

  if (hidesNav(pathname)) {
    return null;
  }

  const tabs = signedIn ? MEMBER_TABS : GUEST_TABS;
  return (
    <nav className="cafebara-bottom-nav" aria-label="Main">
      <ul>
        {tabs.map((tab) => {
          const active = isActive(tab, pathname);
          const count = tab.badge ? counts[tab.badge] : 0;
          return (
            <li key={tab.path}>
              <button
                type="button"
                className={active ? 'cafebara-tab is-active' : 'cafebara-tab'}
                aria-current={active ? 'page' : undefined}
                aria-label={count > 0 ? `${tab.label}, ${count}` : tab.label}
                onClick={() => {
                  tapFeedback();
                  if (!active) navigate(tab.path);
                }}
              >
                <span className="cafebara-tab-icon">
                  <IonIcon aria-hidden="true" icon={active ? tab.activeIcon : tab.icon} />
                  {count > 0 ? (
                    <IonBadge key={count} color="danger" className="cafebara-tab-badge" aria-hidden="true">
                      {count > 99 ? '99+' : count}
                    </IonBadge>
                  ) : null}
                </span>
                <span className="cafebara-tab-label">{tab.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
