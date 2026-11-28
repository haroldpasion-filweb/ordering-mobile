import {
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
  ellipsisVerticalOutline,
  giftOutline,
  heartOutline,
  moonOutline,
  notificationsOutline,
  personCircleOutline,
  settingsOutline,
  sunnyOutline,
} from 'ionicons/icons';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { getEffectiveTheme, setTheme } from '../services/themeService';
import type { ThemeMode } from '../services/themeService';

interface Props {
  title: string;
  actions?: ReactNode;
}

const QUICK_LINKS = [
  { label: 'Notifications', path: '/notifications', icon: notificationsOutline },
  { label: 'Rewards', path: '/rewards', icon: giftOutline },
  { label: 'Favorites', path: '/favorites', icon: heartOutline },
  { label: 'Account settings', path: '/account/settings', icon: settingsOutline },
  { label: 'Account', path: '/account', icon: personCircleOutline },
];

export default function AppHeader({ title, actions }: Props): React.JSX.Element {
  const location = useLocation();
  const [popoverEvent, setPopoverEvent] = useState<Event | undefined>();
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

  const showQuickNav = location.pathname !== '/login' && location.pathname !== '/register';

  async function toggleTheme() {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    await setTheme(next);
    setThemeState(next);
  }

  return (
    <IonHeader>
      <IonToolbar className="cafebara-toolbar">
        <IonButtons slot="start">
          <IonMenuButton menu="main" />
          <IonImg aria-hidden="true" className="cafebara-brand-logo" src="/Cafebara_logo-320.png" alt="" />
          <span className="cafebara-brand-copy">
            <span className="cafebara-brand-name">Cafébara</span>
            <span className="cafebara-brand-caption">Café &amp; ordering</span>
          </span>
        </IonButtons>
        <IonTitle className='cafebara-toolbar-title'>{title}</IonTitle>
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
              aria-label="More navigation"
              onClick={(event) => setPopoverEvent(event.nativeEvent)}
            >
              <IonIcon aria-hidden="true" icon={ellipsisVerticalOutline} />
            </IonButton>
          ) : null}
        </IonButtons>
      </IonToolbar>
      <IonPopover event={popoverEvent} onDidDismiss={() => setPopoverEvent(undefined)}>
        <IonContent className="ion-padding">
          <IonList lines="none" className="cafebara-quick-nav">
            {QUICK_LINKS.map((link) => (
              <IonItem key={link.path} button routerLink={link.path} onClick={() => setPopoverEvent(undefined)}>
                <IonIcon aria-hidden="true" icon={link.icon} slot="start" />
                <IonLabel>{link.label}</IonLabel>
              </IonItem>
            ))}
          </IonList>
        </IonContent>
      </IonPopover>
    </IonHeader>
  );
}
