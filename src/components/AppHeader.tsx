import {
  IonBadge,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPopover,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import {
  cafeOutline,
  cartOutline,
  ellipsisVerticalOutline,
  giftOutline,
  logOutOutline,
  moonOutline,
  notificationsOutline,
  personCircleOutline,
  receiptOutline,
  sunnyOutline,
} from 'ionicons/icons';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { useHeaderCounts } from '../hooks/useHeaderCounts';
import { getEffectiveTheme, setTheme } from '../services/themeService';
import type { ThemeMode } from '../services/themeService';

interface Props {
  title: string;
  actions?: ReactNode;
  publicRoute?: boolean;
  backHref?: string;
}

interface QuickLink {
  label: string;
  path: string;
  icon: string;
  count?: 'cart' | 'unread' | 'orders' | 'favorites' | 'rewards';
}

const QUICK_LINKS: QuickLink[] = [
  { label: 'Menu', path: '/products', icon: cafeOutline },
  { label: 'My cart', path: '/cart', icon: cartOutline, count: 'cart' },
  { label: 'Orders', path: '/orders', icon: receiptOutline, count: 'orders' },
  { label: 'My rewards', path: '/rewards', icon: giftOutline, count: 'rewards' },
  { label: 'Notifications', path: '/notifications', icon: notificationsOutline, count: 'unread' },
  { label: 'Account', path: '/account', icon: personCircleOutline },
];

export default function AppHeader({ title, actions, publicRoute = false, backHref }: Props): React.JSX.Element {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isPublicRoute = publicRoute || ['/', '/login', '/register', '/contact'].includes(location.pathname);
  const showQuickNav = !isPublicRoute;
  const { cartCount, unread, activeOrderCount, favoriteCount, loyalty } = useHeaderCounts(showQuickNav);
  const totalCount = cartCount + unread + activeOrderCount + (loyalty?.redeemable_rewards ?? 0);
  const badgeValue = (count?: QuickLink['count']): number => {
    if (count === 'cart') return cartCount;
    if (count === 'unread') return unread;
    if (count === 'orders') return activeOrderCount;
    if (count === 'favorites') return favoriteCount;
    if (count === 'rewards') return loyalty?.redeemable_rewards ?? 0;
    return 0;
  };
  const [popoverEvent, setPopoverEvent] = useState<Event | undefined>();
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    void getEffectiveTheme().then((resolved) => {
      if (active) {
        setThemeState(resolved);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function toggleTheme() {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    await setTheme(next);
    setThemeState(next);
  }

  async function signOutNow() {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <IonHeader>
      <IonToolbar className="cafebara-toolbar">
        <IonButtons slot="start">
          {backHref ? (
            <IonBackButton className="cafebara-back-button" defaultHref={backHref} />
          ) : (
            <img className="cafebara-toolbar-logo" src="/Cafebara_logo-320.png" alt="" aria-hidden="true" />
          )}
        </IonButtons>
        <IonTitle className="cafebara-toolbar-title">{title}</IonTitle>
        <IonButtons slot="end">
          {actions}
          <IonButton
            fill="clear"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={() => void toggleTheme()}
          >
            <IonIcon aria-hidden="true" icon={theme === 'dark' ? sunnyOutline : moonOutline} />
          </IonButton>
          {showQuickNav ? (
            <IonButton
              fill="clear"
              routerLink="/notifications"
              className="cafebara-bell-button"
              aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
            >
              <IonIcon aria-hidden="true" icon={notificationsOutline} />
              {unread > 0 ? (
                <IonBadge className="cafebara-bell-badge" color="danger" aria-hidden="true">
                  {unread > 99 ? '99+' : unread}
                </IonBadge>
              ) : null}
            </IonButton>
          ) : null}
          {showQuickNav ? (
            <IonButton
              className="cafebara-more-button"
              fill="clear"
              aria-label={totalCount > 0 ? `Open account menu, ${totalCount} total updates` : 'Open account menu'}
              onClick={(event) => setPopoverEvent(event.nativeEvent)}
            >
              <IonIcon aria-hidden="true" icon={ellipsisVerticalOutline} />
              {totalCount > 0 ? (
                <IonBadge className="cafebara-more-count-badge" color="primary" aria-hidden="true">
                  {totalCount > 99 ? '99+' : totalCount}
                </IonBadge>
              ) : null}
            </IonButton>
          ) : null}
        </IonButtons>
      </IonToolbar>
      <IonPopover
        className="cafebara-quick-nav-popover"
        event={popoverEvent}
        isOpen={popoverEvent !== undefined}
        onDidDismiss={() => setPopoverEvent(undefined)}
      >
        <IonContent className="cafebara-quick-nav-content ion-padding">
          <div className="cafebara-quick-nav-account">
            <strong>{user?.full_name || user?.username || 'Your account'}</strong>
            <small>Your account</small>
          </div>
          {loyalty ? (
            <div className="cafebara-loyalty-snapshot">
              <span className="cafebara-detail-kicker">Your loyalty snapshot</span>
              <div>
                <span>Current points</span>
                <strong>{loyalty.current} pts</strong>
              </div>
              <div>
                <span>Lifetime earned</span>
                <strong>{loyalty.lifetimeEarned} pts</strong>
              </div>
              <div>
                <span>Lifetime redeemed</span>
                <strong>{loyalty.lifetimeRedeemed} pts</strong>
              </div>
              <div>
                <span>Tier</span>
                <strong>{loyalty.tier_label}</strong>
              </div>
            </div>
          ) : null}
          <IonList lines="none" className="cafebara-quick-nav">
            {QUICK_LINKS.map((link) => {
              const count = badgeValue(link.count);
              return (
                <IonItem
                  key={link.path}
                  button
                  routerLink={link.path}
                  aria-label={count > 0 ? `${link.label}, ${count}` : link.label}
                  onClick={() => setPopoverEvent(undefined)}
                >
                  <IonIcon aria-hidden="true" icon={link.icon} slot="start" />
                  <IonLabel>{link.label}</IonLabel>
                  {count > 0 ? (
                    <IonBadge slot="end" color="primary" className="cafebara-count-badge">
                      {count > 99 ? '99+' : count}
                    </IonBadge>
                  ) : null}
                </IonItem>
              );
            })}
          </IonList>
          <IonButton
            expand="block"
            fill="clear"
            color="danger"
            className="cafebara-quick-nav-signout"
            disabled={signingOut}
            onClick={() => void signOutNow()}
          >
            <IonIcon aria-hidden="true" icon={logOutOutline} slot="start" />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </IonButton>
        </IonContent>
      </IonPopover>
    </IonHeader>
  );
}
