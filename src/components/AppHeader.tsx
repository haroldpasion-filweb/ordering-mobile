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
  moonOutline,
  notificationsOutline,
  personCircleOutline,
  sunnyOutline,
} from 'ionicons/icons';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { getCart } from '../services/cartService';
import { unreadCount } from '../services/notificationService';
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
  const location = useLocation();
  const isPublicRoute = publicRoute || ['/', '/login', '/register'].includes(location.pathname);
  const [popoverEvent, setPopoverEvent] = useState<Event | undefined>();
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [cartCount, setCartCount] = useState(0);
  const [unread, setUnread] = useState(0);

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

  useEffect(() => {
    if (isPublicRoute) {
      return;
    }
    let active = true;

    const refreshCounts = async () => {
      const [cartResult, unreadResult] = await Promise.allSettled([getCart(), unreadCount()]);
      if (!active) {
        return;
      }
      if (cartResult.status === 'fulfilled') {
        setCartCount(cartResult.value.count);
      }
      if (unreadResult.status === 'fulfilled') {
        setUnread(unreadResult.value);
      }
    };

    const onCartChange = (event: Event) => {
      const count = (event as CustomEvent<{ count?: number }>).detail?.count;
      if (typeof count === 'number') {
        setCartCount(count);
      }
    };

    void refreshCounts();
    const timer = window.setInterval(() => void refreshCounts(), 30000);
    window.addEventListener('cafebara:cartchange', onCartChange);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('cafebara:cartchange', onCartChange);
    };
  }, [location.pathname, isPublicRoute]);

  const showQuickNav = !isPublicRoute;

  async function toggleTheme() {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    await setTheme(next);
    setThemeState(next);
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
              aria-label={unread > 0 ? `More navigation, ${unread} unread notifications` : 'More navigation'}
              data-unread={unread > 0 ? (unread > 99 ? '99+' : String(unread)) : undefined}
              onClick={(event) => setPopoverEvent(event.nativeEvent)}
            >
              <IonIcon aria-hidden="true" icon={ellipsisVerticalOutline} />
            </IonButton>
          ) : null}
        </IonButtons>
      </IonToolbar>
      <IonPopover
        event={popoverEvent}
        isOpen={popoverEvent !== undefined}
        onDidDismiss={() => setPopoverEvent(undefined)}
      >
        <IonContent className="ion-padding">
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
                  <IonBadge slot="end" color="primary">
                    {cartCount > 99 ? '99+' : cartCount}
                  </IonBadge>
                ) : null}
                {link.count === 'unread' && unread > 0 ? (
                  <IonBadge slot="end" color="danger">
                    {unread > 99 ? '99+' : unread}
                  </IonBadge>
                ) : null}
              </IonItem>
            ))}
          </IonList>
        </IonContent>
      </IonPopover>
    </IonHeader>
  );
}
