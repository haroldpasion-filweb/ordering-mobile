import { IonBackButton, IonBadge, IonButton, IonButtons, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/react';
import { moonOutline, notificationsOutline, sunnyOutline } from 'ionicons/icons';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { useHeaderCounts } from '../hooks/useHeaderCounts';
import { getEffectiveTheme, setTheme } from '../services/themeService';
import type { ThemeMode } from '../services/themeService';

interface Props {
  title: string;
  actions?: ReactNode;
  publicRoute?: boolean;
  backHref?: string;
}

export default function AppHeader({ title, actions, publicRoute = false, backHref }: Props): React.JSX.Element {
  const location = useLocation();
  const isPublicRoute = publicRoute || ['/', '/login', '/register', '/contact'].includes(location.pathname);
  const showBell = !isPublicRoute;
  const { unread } = useHeaderCounts(showBell);
  const [theme, setThemeState] = useState<ThemeMode>('light');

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
          {showBell ? (
            <IonButton
              fill="clear"
              routerLink="/notifications"
              className="cafebara-bell-button"
              aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
            >
              <IonIcon aria-hidden="true" icon={notificationsOutline} />
              {unread > 0 ? (
                <IonBadge key={unread} className="cafebara-bell-badge" color="danger" aria-hidden="true">
                  {unread > 99 ? '99+' : unread}
                </IonBadge>
              ) : null}
            </IonButton>
          ) : null}
        </IonButtons>
      </IonToolbar>
    </IonHeader>
  );
}
