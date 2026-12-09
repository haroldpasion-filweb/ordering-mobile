import { IonBadge, IonButton, IonIcon, IonItem, IonLabel, IonList, IonPopover } from '@ionic/react';
import { notificationsOutline } from 'ionicons/icons';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAppToast } from '../hooks/useAppToast';
import { firstError } from '../services/api';
import { listNotifications, markRead, notificationTarget } from '../services/notificationService';
import type { AppNotification } from '../services/types';

import { EmptyState, ErrorState, LoadingState } from './StateViews';

/** Same size as the web header dropdown: the five newest unread notifications. */
const PREVIEW_LIMIT = 5;

interface Props {
  unread: number;
}

/**
 * Header bell that opens a dropdown of the newest unread notifications, mirroring the web header.
 * Opening a row marks it read and goes to its target; "View all notifications" opens the inbox.
 */
export default function NotificationMenu({ unread }: Props): React.JSX.Element {
  const navigate = useNavigate();
  const [presentToast] = useAppToast();
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<Event | undefined>(undefined);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  // Ignore responses from an older open when the menu is reopened quickly.
  const loadId = useRef(0);

  async function load() {
    const requestId = ++loadId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await listNotifications({ read: 'unread', page: 0 });
      if (requestId === loadId.current) setItems(result.notifications.slice(0, PREVIEW_LIMIT));
    } catch (loadError) {
      if (requestId === loadId.current) setError(firstError(loadError));
    } finally {
      if (requestId === loadId.current) setLoading(false);
    }
  }

  function show(event: React.MouseEvent<HTMLIonButtonElement>) {
    setAnchor(event.nativeEvent);
    setOpen(true);
    void load();
  }

  function go(path: string) {
    setOpen(false);
    navigate(path);
  }

  async function openNotification(notification: AppNotification) {
    setBusyId(notification.id);
    try {
      await markRead(notification.id);
    } catch (readError) {
      await presentToast({ message: firstError(readError), duration: 2500, color: 'danger' });
      setBusyId(null);
      return;
    }
    setBusyId(null);
    go(notificationTarget(notification) ?? '/notifications');
  }

  let body: React.JSX.Element;
  if (loading && items.length === 0) {
    body = <LoadingState label="Loading notifications…" variant="rows" />;
  } else if (error !== null) {
    body = <ErrorState message={error} onRetry={() => void load()} />;
  } else if (items.length === 0) {
    body = <EmptyState title="You're all caught up" message="No unread notifications." />;
  } else {
    body = (
      <IonList lines="full" className="cafebara-notification-menu-list">
        {items.map((notification) => (
          <IonItem
            key={notification.id}
            button
            detail={false}
            disabled={busyId !== null}
            className="cafebara-notification-menu-item"
            onClick={() => void openNotification(notification)}
          >
            <span className="cafebara-notification-menu-dot" slot="start" aria-hidden="true" />
            <IonLabel className="ion-text-wrap">
              <h3>{notification.categoryLabel}</h3>
              <p>{notification.message || notification.label}</p>
              <small>{new Date(notification.created_at * 1000).toLocaleString()}</small>
            </IonLabel>
          </IonItem>
        ))}
      </IonList>
    );
  }

  return (
    <>
      <IonButton
        fill="clear"
        className="cafebara-bell-button"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={show}
      >
        <IonIcon aria-hidden="true" icon={notificationsOutline} />
        {unread > 0 ? (
          <IonBadge key={unread} className="cafebara-bell-badge" color="danger" aria-hidden="true">
            {unread > 99 ? '99+' : unread}
          </IonBadge>
        ) : null}
      </IonButton>
      <IonPopover
        isOpen={open}
        event={anchor}
        onDidDismiss={() => setOpen(false)}
        className="cafebara-notification-popover"
        alignment="end"
        aria-label="Unread notifications"
      >
        <div className="cafebara-notification-menu">
          <p className="cafebara-notification-menu-heading">Unread notifications</p>
          {body}
          <IonButton
            expand="block"
            fill="clear"
            className="cafebara-notification-menu-all"
            onClick={() => go('/notifications')}
          >
            View all notifications
          </IonButton>
        </div>
      </IonPopover>
    </>
  );
}
