import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSelect,
  IonSelectOption,
  IonText,
  useIonAlert,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  barChartOutline,
  chevronForwardOutline,
  cubeOutline,
  giftOutline,
  informationCircleOutline,
  notificationsOutline,
  receiptOutline,
  trashOutline,
} from 'ionicons/icons';
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import AppHeader from '../components/AppHeader';
import ScrollableList from '../components/ScrollableList';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAppToast } from '../hooks/useAppToast';
import { firstError } from '../services/api';
import {
  listNotifications,
  markAllRead,
  markRead,
  notificationTarget,
  removeNotification,
  unreadCount,
} from '../services/notificationService';
import { STATUS_LABELS, type AppNotification, type PaginationMeta } from '../services/types';

interface InboxFilters {
  q: string;
  category: string;
  status: string;
  read: string;
  sort: string;
}

const EMPTY_FILTERS: InboxFilters = {
  q: '',
  category: '',
  status: '',
  read: '',
  sort: 'latest',
};

const CATEGORIES = ['order', 'inventory', 'system', 'report', 'loyalty'];

const CATEGORY_ICONS: Record<string, string> = {
  order: receiptOutline,
  inventory: cubeOutline,
  system: informationCircleOutline,
  report: barChartOutline,
  loyalty: giftOutline,
};

export default function Notifications(): React.JSX.Element {
  const navigate = useNavigate();
  const [presentToast] = useAppToast();
  const [presentAlert] = useIonAlert();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(0);
  const [filters, setFilters] = useState<InboxFilters>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState<InboxFilters>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(
    async (nextPage = 0, nextFilters = activeFilters) => {
      setLoading(nextPage === 0);
      setError(null);
      try {
        const [list, count] = await Promise.all([listNotifications({ ...nextFilters, page: nextPage }), unreadCount()]);
        setNotifications((current) => (nextPage === 0 ? list.notifications : [...current, ...list.notifications]));
        setPagination(list.pagination ?? null);
        setPage(nextPage);
        if (nextPage === 0) setCollapsed(false);
        setUnread(count);
      } catch (loadError) {
        setError(firstError(loadError));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeFilters],
  );

  useIonViewWillEnter(() => {
    void load(0);
  });

  async function open(notification: AppNotification) {
    if (notification.read_at === null) {
      setBusyId(notification.id);
      try {
        const updated = await markRead(notification.id);
        setNotifications((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
        setUnread((count) => Math.max(0, count - 1));
      } catch (readError) {
        await presentToast({ message: firstError(readError), duration: 2500, color: 'danger' });
        setBusyId(null);
        return;
      }
      setBusyId(null);
    }
    const target = notificationTarget(notification);
    if (target) {
      navigate(target);
    }
  }

  async function markAll() {
    setMarkingAll(true);
    try {
      const result = await markAllRead();
      await load(0);
      await presentToast({
        message: result.updated > 0 ? `${result.updated} notification(s) marked as read.` : 'Nothing to mark as read.',
        duration: 2000,
        color: 'success',
      });
    } catch (readError) {
      await presentToast({ message: firstError(readError), duration: 2500, color: 'danger' });
    } finally {
      setMarkingAll(false);
    }
  }

  async function remove(notification: AppNotification) {
    setBusyId(notification.id);
    try {
      await removeNotification(notification.id);
      await load(0);
      await presentToast({ message: 'Notification deleted.', duration: 1800, color: 'success', position: 'bottom' });
    } catch (removeError) {
      await presentToast({ message: firstError(removeError), duration: 2500, color: 'danger' });
    } finally {
      setBusyId(null);
    }
  }

  function confirmRemove(notification: AppNotification) {
    void presentAlert({
      header: 'Delete notification?',
      message: notification.message || notification.label,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Delete', role: 'destructive', handler: () => void remove(notification) },
      ],
    });
  }

  async function loadMore() {
    setLoadingMore(true);
    await load(page + 1);
  }

  const filtered =
    activeFilters.q !== '' ||
    activeFilters.category !== '' ||
    activeFilters.status !== '' ||
    activeFilters.read !== '' ||
    activeFilters.sort !== 'latest';
  const activeOptions =
    activeFilters.category !== '' ||
    activeFilters.status !== '' ||
    activeFilters.read !== '' ||
    activeFilters.sort !== 'latest';

  return (
    <IonPage>
      <AppHeader title="Notifications" backHref="/account" />
      <IonContent className="ion-padding">
        <div className="cafebara-intro cafebara-inbox-intro">
          <IonText>
            <h1>Inbox</h1>
            <p>
              {unread === 0
                ? 'You are all caught up.'
                : `${unread} unread ${unread === 1 ? 'notification' : 'notifications'}.`}
            </p>
          </IonText>
          <IonButton size="small" fill="outline" disabled={unread === 0 || markingAll} onClick={() => void markAll()}>
            Mark all read
          </IonButton>
        </div>
        <IonRefresher slot="fixed" onIonRefresh={(event) => void load(0).finally(() => event.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        <div className="cafebara-notification-filters">
          <IonInput
            label="Search inbox"
            labelPlacement="stacked"
            fill="outline"
            placeholder="Message, type, order number"
            value={filters.q}
            onIonInput={(event) => setFilters({ ...filters, q: String(event.detail.value ?? '') })}
          />
          <IonButton
            size="small"
            fill="outline"
            aria-expanded={filtersOpen}
            aria-controls="inbox-filter-options"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            {filtersOpen ? 'Hide filters' : activeOptions ? 'Show filters (active)' : 'Show filters'}
          </IonButton>
          <div id="inbox-filter-options" className="cafebara-filter-options" hidden={!filtersOpen}>
            <IonSelect
              label="Category"
              labelPlacement="stacked"
              fill="outline"
              value={filters.category}
              interface="popover"
              onIonChange={(event) => setFilters({ ...filters, category: String(event.detail.value ?? '') })}
            >
              <IonSelectOption value="">All categories</IonSelectOption>
              {CATEGORIES.map((category) => (
                <IonSelectOption key={category} value={category}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </IonSelectOption>
              ))}
            </IonSelect>
            <IonSelect
              label="Status"
              labelPlacement="stacked"
              fill="outline"
              value={filters.status}
              interface="popover"
              onIonChange={(event) => setFilters({ ...filters, status: String(event.detail.value ?? '') })}
            >
              <IonSelectOption value="">All statuses</IonSelectOption>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <IonSelectOption key={value} value={value}>
                  {label}
                </IonSelectOption>
              ))}
            </IonSelect>
            <IonSelect
              label="Read state"
              labelPlacement="stacked"
              fill="outline"
              value={filters.read}
              interface="popover"
              onIonChange={(event) => setFilters({ ...filters, read: String(event.detail.value ?? '') })}
            >
              <IonSelectOption value="">All read states</IonSelectOption>
              <IonSelectOption value="unread">Unread</IonSelectOption>
              <IonSelectOption value="read">Read</IonSelectOption>
            </IonSelect>
            <IonSelect
              label="Sort"
              labelPlacement="stacked"
              fill="outline"
              value={filters.sort}
              interface="popover"
              onIonChange={(event) => setFilters({ ...filters, sort: String(event.detail.value ?? 'latest') })}
            >
              <IonSelectOption value="latest">Latest first</IonSelectOption>
              <IonSelectOption value="oldest">Oldest first</IonSelectOption>
              <IonSelectOption value="unread">Unread first</IonSelectOption>
            </IonSelect>
          </div>
          <IonButton
            size="small"
            onClick={() => {
              const next = { ...filters, q: filters.q.trim() };
              setActiveFilters(next);
              void load(0, next);
            }}
          >
            Apply
          </IonButton>
          <IonButton
            size="small"
            fill="outline"
            onClick={() => {
              setFilters(EMPTY_FILTERS);
              setActiveFilters(EMPTY_FILTERS);
              void load(0, EMPTY_FILTERS);
            }}
          >
            Clear
          </IonButton>
        </div>
        {loading ? (
          <LoadingState variant="rows" label="Loading notifications…" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load(0)} />
        ) : notifications.length === 0 ? (
          <EmptyState
            title={filtered ? 'No matching notifications' : 'Nothing yet'}
            message={filtered ? 'Try another search or filter.' : 'Order and reward updates will appear here.'}
          />
        ) : (
          <>
            <ScrollableList
              count={collapsed ? Math.min(notifications.length, 5) : notifications.length}
              label="Notifications"
            >
              <IonList lines="none" className="cafebara-notification-list">
                {(collapsed ? notifications.slice(0, 5) : notifications).map((notification) => (
                  <IonItemSliding key={notification.id}>
                    <IonItem
                      className={`cafebara-inbox-item is-${notification.category}${notification.read_at === null ? ' is-unread' : ''}`}
                    >
                      <span className="cafebara-inbox-icon" slot="start" aria-hidden="true">
                        <IonIcon icon={CATEGORY_ICONS[notification.category] ?? notificationsOutline} />
                      </span>
                      <IonLabel className="ion-text-wrap">
                        <div className="cafebara-inbox-meta">
                          <h3>{notification.categoryLabel}</h3>
                          <time dateTime={new Date(notification.created_at * 1000).toISOString()}>
                            {new Date(notification.created_at * 1000).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                          </time>
                          {notification.read_at === null ? <span className="cafebara-inbox-dot">Unread</span> : null}
                        </div>
                        <p>{notification.message || notification.label}</p>
                        <div className="cafebara-inbox-actions">
                          <IonButton
                            size="small"
                            fill="clear"
                            disabled={busyId === notification.id}
                            onClick={() => void open(notification)}
                          >
                            Open
                            <IonIcon aria-hidden="true" icon={chevronForwardOutline} slot="end" />
                          </IonButton>
                          <IonButton
                            size="small"
                            fill="clear"
                            color="danger"
                            aria-label="Delete notification"
                            disabled={busyId === notification.id}
                            onClick={() => confirmRemove(notification)}
                          >
                            <IonIcon aria-hidden="true" icon={trashOutline} />
                          </IonButton>
                        </div>
                      </IonLabel>
                    </IonItem>
                    <IonItemOptions side="end">
                      <IonItemOption
                        color="danger"
                        disabled={busyId === notification.id}
                        onClick={() => confirmRemove(notification)}
                      >
                        Delete
                      </IonItemOption>
                    </IonItemOptions>
                  </IonItemSliding>
                ))}
              </IonList>
            </ScrollableList>
            {notifications.length > 5 ? (
              <IonButton expand="block" fill="clear" onClick={() => setCollapsed(!collapsed)}>
                {collapsed ? 'Show more' : 'Show less'}
              </IonButton>
            ) : null}
            {!collapsed && pagination && page + 1 < pagination.page_count ? (
              <IonButton expand="block" fill="outline" disabled={loadingMore} onClick={() => void loadMore()}>
                {loadingMore ? 'Loading…' : 'Load more'}
              </IonButton>
            ) : null}
          </>
        )}
      </IonContent>
    </IonPage>
  );
}
