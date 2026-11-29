import {
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonImg,
  IonItem,
  IonLabel,
  IonList,
  IonMenuButton,
  IonPopover,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import {
  cartOutline,
  ellipsisVerticalOutline,
  giftOutline,
  logOutOutline,
  moonOutline,
  notificationsOutline,
  personCircleOutline,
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
  count?: 'cart' | 'unread';
}

const QUICK_LINKS: QuickLink[] = [
  { label: 'My cart', path: '/cart', icon: cartOutline, count: 'cart' },
  { label: 'My rewards', path: '/rewards', icon: giftOutline },
  { label: 'Notifications', path: '/notifications', icon: notificationsOutline, count: 'unread' },
  { label: 'Account', path: '/account', icon: personCircleOutline },
];

export default function AppHeader({ title, actions, publicRoute = false, backHref }: Props): React.JSX.Element {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isPublicRoute = publicRoute || ['/', '/login', '/register'].includes(location.pathname);
  const showQuickNav = !isPublicRoute;
  const { cartCount, unread, loyalty } = useHeaderCounts(showQuickNav);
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
          {backHref ? <IonBackButton className="cafebara-back-button" defaultHref={backHref} text="" /> : null}
          <IonMenuButton menu="main" />
          {backHref ? null : (
            <>
              <IonImg aria-hidden="true" className="cafebara-brand-logo" src="/Cafebara_logo-320.png" alt="" />
              <span className="cafebara-brand-copy">
                <span className="cafebara-brand-name">Cafébara</span>
                <span className="cafebara-brand-caption">Café &amp; ordering</span>
              </span>
            </>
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
              className="cafebara-more-button"
              fill="clear"
              aria-label={
                cartCount > 0 || unread > 0
                  ? `More navigation, ${cartCount} item(s), ${unread} unread`
                  : 'More navigation'
              }
              data-cart={cartCount > 0 ? (cartCount > 99 ? '99+' : String(cartCount)) : undefined}
              data-unread={unread > 0 ? (unread > 99 ? '99+' : String(unread)) : undefined}
              onClick={(event) => setPopoverEvent(event.nativeEvent)}
            >
              <IonIcon aria-hidden="true" icon={ellipsisVerticalOutline} />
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
            {QUICK_LINKS.map((link) => (
              <IonItem
                key={link.path}
                button
                routerLink={link.path}
                aria-label={
                  link.count === 'cart' && cartCount > 0
                    ? `${link.label}, ${cartCount} item(s)`
                    : link.count === 'unread' && unread > 0
                      ? `${link.label}, ${unread} unread`
                      : link.label
                }
                onClick={() => setPopoverEvent(undefined)}
              >
                <IonIcon aria-hidden="true" icon={link.icon} slot="start" />
                <IonLabel>{link.label}</IonLabel>
                {link.count === 'cart' && cartCount > 0 ? (
                  <IonBadge slot="end" color="primary" className="cafebara-count-badge">
                    {cartCount > 99 ? '99+' : cartCount}
                  </IonBadge>
                ) : null}
                {link.count === 'unread' && unread > 0 ? (
                  <IonBadge slot="end" color="primary" className="cafebara-count-badge">
                    {unread > 99 ? '99+' : unread}
                  </IonBadge>
                ) : null}
              </IonItem>
            ))}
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
