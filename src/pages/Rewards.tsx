import {
  IonButton,
  IonCard,
  IonCardContent,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonProgressBar,
  IonRefresher,
  IonRefresherContent,
  IonText,
  useIonAlert,
  useIonViewWillLeave,
  useIonViewWillEnter,
} from '@ionic/react';
import { imageOutline, refreshOutline } from 'ionicons/icons';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import AppHeader from '../components/AppHeader';
import ScrollableList from '../components/ScrollableList';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAppToast } from '../hooks/useAppToast';
import { assetUrl, firstError } from '../services/api';
import { syncVoucherReminder } from '../services/localReminders';
import { getLoyalty, listRewards, listTransactions, redeemReward, tierProgress } from '../services/loyaltyService';
import type { LoyaltySummary, LoyaltyTransaction, PaginationMeta, Reward } from '../services/types';

export default function Rewards(): React.JSX.Element {
  const navigate = useNavigate();
  const [presentToast] = useAppToast();
  const [presentAlert] = useIonAlert();
  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [rewardPagination, setRewardPagination] = useState<PaginationMeta | null>(null);
  const [rewardPage, setRewardPage] = useState(0);
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);
  const [transactionPagination, setTransactionPagination] = useState<PaginationMeta | null>(null);
  const [transactionPage, setTransactionPage] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingMoreRewards, setLoadingMoreRewards] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextLoyalty, nextRewards, nextTransactions] = await Promise.all([
        getLoyalty(),
        listRewards(),
        listTransactions(),
      ]);
      setLoyalty(nextLoyalty);
      setRewards(nextRewards.rewards);
      setRewardPagination(nextRewards.pagination ?? null);
      setRewardPage(0);
      setTransactions(nextTransactions.transactions);
      setTransactionPagination(nextTransactions.pagination ?? null);
      setTransactionPage(0);
      setCollapsed(false);
      setLiveError(null);
    } catch (loadError) {
      setError(firstError(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useIonViewWillEnter(() => {
    setVisible(true);
    void load();
  });

  useIonViewWillLeave(() => {
    setVisible(false);
  });

  useEffect(() => {
    if (!visible || loading || loadingMore || loadingMoreRewards || busyId !== null) return;
    let active = true;
    let pending = false;
    const refresh = async () => {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const [nextLoyalty, rewardPages, transactionPages] = await Promise.all([
          getLoyalty(),
          Promise.all(Array.from({ length: rewardPage + 1 }, (_, page) => listRewards(page))),
          Promise.all(Array.from({ length: transactionPage + 1 }, (_, page) => listTransactions(page))),
        ]);
        if (!active) return;
        const rewardsMeta = rewardPages[0].pagination;
        const transactionsMeta = transactionPages[0].pagination;
        setLoyalty(nextLoyalty);
        setRewards(rewardPages.flatMap((page) => page.rewards));
        setRewardPagination(rewardsMeta ?? null);
        setRewardPage(Math.min(rewardPage, Math.max((rewardsMeta?.page_count ?? 1) - 1, 0)));
        setTransactions(transactionPages.flatMap((page) => page.transactions));
        setTransactionPagination(transactionsMeta ?? null);
        setTransactionPage(Math.min(transactionPage, Math.max((transactionsMeta?.page_count ?? 1) - 1, 0)));
        setLiveError(null);
      } catch (refreshError) {
        if (active) setLiveError(`Could not refresh rewards: ${firstError(refreshError)}`);
      } finally {
        pending = false;
      }
    };
    const timer = window.setInterval(() => void refresh(), 30000);
    const onVisibility = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [visible, loading, loadingMore, loadingMoreRewards, busyId, rewardPage, transactionPage]);

  useEffect(() => {
    if (!loyalty) return;
    const affordable = rewards
      .filter((reward) => reward.point_cost <= loyalty.current)
      .sort((a, b) => (a.expires_at ?? Infinity) - (b.expires_at ?? Infinity))[0];
    void syncVoucherReminder(
      affordable ? { name: affordable.product_name ?? affordable.name, expiresAt: affordable.expires_at } : null,
    );
  }, [loyalty, rewards]);

  function openProduct(reward: Reward) {
    if (reward.product_id) navigate(`/products/${reward.product_id}`);
  }

  function confirmRedeem(reward: Reward) {
    void presentAlert({
      header: `Redeem ${reward.name}?`,
      message: `${reward.point_cost} points will be used${reward.product_name ? ` for ${reward.product_name}` : ''}.`,
      buttons: [
        { text: 'Not now', role: 'cancel' },
        { text: 'Redeem', handler: () => void redeem(reward) },
      ],
    });
  }

  async function loadMoreTransactions() {
    setLoadingMore(true);
    try {
      const next = await listTransactions(transactionPage + 1);
      setTransactions((current) => [...current, ...next.transactions]);
      setTransactionPagination(next.pagination ?? null);
      setTransactionPage(transactionPage + 1);
    } catch (loadError) {
      await presentToast({ message: firstError(loadError), duration: 2500, color: 'danger', position: 'bottom' });
    } finally {
      setLoadingMore(false);
    }
  }

  async function loadMoreRewards() {
    setLoadingMoreRewards(true);
    try {
      const next = await listRewards(rewardPage + 1);
      setRewards((current) => [...current, ...next.rewards]);
      setRewardPagination(next.pagination ?? null);
      setRewardPage(rewardPage + 1);
    } catch (loadError) {
      await presentToast({ message: firstError(loadError), duration: 2500, color: 'danger', position: 'bottom' });
    } finally {
      setLoadingMoreRewards(false);
    }
  }

  async function redeem(reward: Reward) {
    setBusyId(reward.id);
    try {
      const result = await redeemReward(reward.id);
      await presentToast({
        message: result.order_number
          ? `Redeemed! Your free order ${result.order_number} is on the way.`
          : 'Reward redeemed.',
        duration: 2500,
        color: 'success',
      });
      await load();
      window.dispatchEvent(new Event('cafebara:rewardschange'));
    } catch (redeemError) {
      await presentToast({ message: firstError(redeemError), duration: 2500, color: 'danger' });
    } finally {
      setBusyId(null);
    }
  }

  const progress = loyalty ? tierProgress(loyalty.lifetimeEarned) : null;

  return (
    <IonPage>
      <AppHeader title="Rewards" backHref="/account" />
      <IonContent className="ion-padding">
        <div className="cafebara-intro">
          <IonText>
            <h1>Your rewards</h1>
            <p>Earn 1 point for every ₱100 spent plus a random 1–5 point bonus on each completed order.</p>
          </IonText>
        </div>
        <IonRefresher slot="fixed" onIonRefresh={(event) => void load().finally(() => event.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        {liveError ? (
          <IonText color="danger">
            <p role="status">{liveError}</p>
          </IonText>
        ) : null}
        {loading ? (
          <LoadingState label="Loading rewards…" />
        ) : error || !loyalty || !progress ? (
          <ErrorState message={error ?? 'Rewards are unavailable.'} onRetry={() => void load()} />
        ) : (
          <>
            <section className="cafebara-panel cafebara-progress-panel">
              <div className="cafebara-progress-head">
                <IonText>
                  <strong>{loyalty.tier_label} tier</strong>
                </IonText>
                <IonText color="medium">
                  <small>Next: {progress.nextTier}</small>
                </IonText>
              </div>
              <IonProgressBar value={progress.percent / 100} />
              <IonText color="medium">
                <small>
                  {progress.remaining > 0
                    ? `${progress.remaining} more earned points to reach ${progress.nextTier}.`
                    : 'You reached the highest tier. Enjoy your perks!'}
                </small>
              </IonText>
              <div className="cafebara-reward-stats">
                <span>{loyalty.current} available</span>
                <span>{loyalty.lifetimeEarned} earned</span>
                <span>{loyalty.lifetimeRedeemed} redeemed</span>
              </div>
            </section>
            <h3 className="cafebara-section-title">Available treats</h3>
            {rewards.length === 0 ? (
              <EmptyState title="No rewards yet" message="Check back after a next reward is added." />
            ) : (
              <div className="cafebara-reward-grid">
                {rewards.map((reward) => (
                  <IonCard key={reward.id} className="cafebara-reward-card">
                    <IonCardContent>
                      <div
                        role="link"
                        tabIndex={0}
                        className="cafebara-reward-open"
                        aria-label={`View details for ${reward.product_name ?? reward.name}`}
                        onClick={() => openProduct(reward)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            openProduct(reward);
                          }
                        }}
                      >
                      {reward.product_image_url ? (
                        <img
                          className="cafebara-reward-image"
                          src={assetUrl(reward.product_image_url) ?? undefined}
                          alt={reward.product_name ?? reward.name}
                          loading="lazy"
                        />
                      ) : (
                        <IonIcon aria-hidden="true" icon={imageOutline} color="primary" />
                      )}
                      <h3>{reward.name}</h3>
                      <IonText color="medium">
                        <p>{reward.description ?? 'A Cafébara treat.'}</p>
                        {reward.product_name ? <p>Menu treat: {reward.product_name}</p> : null}
                        {reward.expires_at ? <p>Available until {new Date(reward.expires_at * 1000).toLocaleString()}</p> : null}
                      </IonText>
                      </div>
                      <IonText color="primary">
                        <strong>{reward.point_cost} points</strong>
                      </IonText>
                      <IonButton
                        expand="block"
                        size="small"
                        disabled={loyalty.current < reward.point_cost || busyId !== null}
                        onClick={() => confirmRedeem(reward)}
                      >
                        {busyId === reward.id
                          ? 'Redeeming…'
                          : loyalty.current < reward.point_cost
                            ? `Need ${reward.point_cost - loyalty.current} more points`
                            : 'Redeem'}
                      </IonButton>
                    </IonCardContent>
                  </IonCard>
                ))}
              </div>
            )}
            {rewardPagination && rewardPage + 1 < rewardPagination.page_count ? (
              <IonButton
                expand="block"
                fill="outline"
                disabled={loadingMoreRewards}
                onClick={() => void loadMoreRewards()}
              >
                {loadingMoreRewards ? 'Loading…' : 'Load more rewards'}
              </IonButton>
            ) : null}
            <h3 className="cafebara-section-title">Points history</h3>
            {transactions.length === 0 ? (
              <EmptyState title="No points yet" message="Complete an order to start earning points." />
            ) : (
              <>
                <ScrollableList
                  count={collapsed ? Math.min(transactions.length, 5) : transactions.length}
                  label="Points history"
                >
                  <IonList lines="none" className="cafebara-ledger">
                    {(collapsed ? transactions.slice(0, 5) : transactions).map((transaction) => (
                      <IonItem key={transaction.id}>
                        <IonIcon
                          aria-hidden="true"
                          icon={refreshOutline}
                          slot="start"
                          color={transaction.points < 0 ? 'warning' : 'kb-ready'}
                        />
                        <IonLabel>
                          <h3>{transaction.typeLabel || transaction.transaction_type}</h3>
                          <p>{transaction.remarks}</p>
                          <small>{new Date(transaction.created_at * 1000).toLocaleDateString()}</small>
                        </IonLabel>
                        <IonText color={transaction.points < 0 ? 'danger' : 'primary'} slot="end">
                          <strong>
                            {transaction.points > 0 ? '+' : ''}
                            {transaction.points}
                          </strong>
                        </IonText>
                      </IonItem>
                    ))}
                  </IonList>
                </ScrollableList>
                {transactions.length > 5 ? (
                  <IonButton expand="block" fill="clear" onClick={() => setCollapsed(!collapsed)}>
                    {collapsed ? 'Show more' : 'Show less'}
                  </IonButton>
                ) : null}
                {!collapsed && transactionPagination && transactionPage + 1 < transactionPagination.page_count ? (
                  <IonButton
                    expand="block"
                    fill="outline"
                    disabled={loadingMore}
                    onClick={() => void loadMoreTransactions()}
                  >
                    {loadingMore ? 'Loading…' : 'Load more'}
                  </IonButton>
                ) : null}
              </>
            )}
          </>
        )}
      </IonContent>
    </IonPage>
  );
}
