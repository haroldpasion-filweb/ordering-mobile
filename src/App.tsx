import { menuController } from '@ionic/core/components';
import {
  IonApp,
  IonBadge,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonMenu,
  IonRouterOutlet,
  setupIonicReact,
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import {
  cafeOutline,
  cartOutline,
  giftOutline,
  heartOutline,
  homeOutline,
  mailOutline,
  notificationsOutline,
  personCircleOutline,
  receiptOutline,
} from 'ionicons/icons';
import type { ReactNode } from 'react';
import { Fragment, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';

import { LoadingState } from './components/StateViews';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useHeaderCounts } from './hooks/useHeaderCounts';
import Account from './pages/Account';
import AccountSettings from './pages/AccountSettings';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Contact from './pages/Contact';
import Favorites from './pages/Favorites';  
import Login from './pages/Login';
import Notifications from './pages/Notifications';
import OrderDetail from './pages/OrderDetail';
import Orders from './pages/Orders';
import ProductDetail from './pages/ProductDetail';
import Products from './pages/Products';
import PublicHome from './pages/PublicHome';
import Register from './pages/Register';
import Rewards from './pages/Rewards';
import { reportScreen, resetScreenReport } from './services/activityService';
import { listenForReminderTaps } from './services/localReminders';
import { startPush } from './services/pushService';
import { applyTheme, getTheme } from './services/themeService';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
import '@ionic/react/css/palettes/dark.class.css';

/* Theme variables */
import './theme/variables.css';
import './theme/app.css';

setupIonicReact();

interface NavLink {
  label: string;
  path: string;
  icon: string;
  exact?: boolean;
  badge?: 'cart' | 'unread' | 'orders' | 'favorites' | 'rewards';
}

const NAV_LINKS: NavLink[] = [
  { label: 'Browse menu', path: '/products', icon: cafeOutline },
  { label: 'My cart', path: '/cart', icon: cartOutline, exact: true, badge: 'cart' },
  { label: 'Orders', path: '/orders', icon: receiptOutline, badge: 'orders' },
  { label: 'My rewards', path: '/rewards', icon: giftOutline, exact: true, badge: 'rewards' },
  { label: 'Saved favorites', path: '/favorites', icon: heartOutline, exact: true, badge: 'favorites' },
  { label: 'Notifications', path: '/notifications', icon: notificationsOutline, exact: true, badge: 'unread' },
  { label: 'Account', path: '/account', icon: personCircleOutline, exact: true },
];

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <LoadingState label="Starting Cafébara…" />;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}

function ProtectedShell({ view }: { view?: ReactNode }): React.JSX.Element {
  const location = useLocation();
  const { cartCount, unread, activeOrderCount, favoriteCount, loyalty } = useHeaderCounts(true);
  const badgeValue = (badge?: NavLink['badge']): number => {
    if (badge === 'cart') return cartCount;
    if (badge === 'unread') return unread;
    if (badge === 'orders') return activeOrderCount;
    if (badge === 'favorites') return favoriteCount;
    if (badge === 'rewards') return loyalty?.redeemable_rewards ?? 0;
    return 0;
  };

  return (
    <>
      <IonMenu menuId="main" contentId="main-content" type="overlay" className="cafebara-menu">
        <IonContent className="cafebara-menu-content ion-padding">
          <div className="cafebara-menu-brand">
            <img aria-hidden="true" src="/Cafebara_logo-512.png" alt="" loading="lazy" />
            <span>
              <strong>Cafébara</strong>
              <small style={{ fontFamily: 'monospace' }}></small>
            </span>
          </div>
          <IonList lines="none" className="cafebara-menu-list">
            {NAV_LINKS.map((link) => {
              const active = link.exact ? location.pathname === link.path : location.pathname.startsWith(link.path);
              const count = badgeValue(link.badge);
              return (
                <Fragment key={link.path}>
                  <IonItem
                    routerLink={link.path}
                    className={active ? 'is-active' : ''}
                    onClick={() => void menuController.close('main')}
                  >
                    <IonIcon aria-hidden="true" icon={link.icon} slot="start" />
                    <IonLabel>{link.label}</IonLabel>
                    {count > 0 ? (
                      <IonBadge slot="end" color="primary" className="cafebara-count-badge">
                        {count > 99 ? '99+' : count}
                      </IonBadge>
                    ) : null}
                  </IonItem>
                </Fragment>
              );
            })}
          </IonList>
          <p className="cafebara-menu-footnote">Find a favorite, place an order, and follow its progress.</p>
        </IonContent>
      </IonMenu>
      {view ? (
        <div id="main-content">{view}</div>
      ) : (
        <IonRouterOutlet id="main-content">
          <Routes>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/:id" element={<OrderDetail />} />
            <Route path="/account" element={<Account />} />
            <Route path="/account/settings" element={<AccountSettings />} />
            <Route path="/rewards" element={<Rewards />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/notifications" element={<Notifications />} />
          </Routes>
        </IonRouterOutlet>
      )}
    </>
  );
}

function PublicShell({ view }: { view: ReactNode }): React.JSX.Element {
  const location = useLocation();
  const links: NavLink[] = [
    { label: 'Home', path: '/', icon: homeOutline, exact: true },
    { label: 'Menu', path: '/products', icon: cafeOutline },
    { label: 'Contact', path: '/contact', icon: mailOutline, exact: true },
  ];

  return (
    <>
      <IonMenu menuId="main" contentId="main-content" type="overlay" className="cafebara-menu">
        <IonContent className="cafebara-menu-content ion-padding">
          <div className="cafebara-menu-brand">
            <img aria-hidden="true" src="/Cafebara_logo-512.png" alt="" loading="lazy" />
            <span>
              <strong>Cafébara</strong>
              <small style={{ fontFamily: 'monospace' }}></small>
            </span>
          </div>
          <div className="cafebara-menu-section cafebara-menu-section-title">Browse</div>
          <IonList lines="none" className="cafebara-menu-list">
            {links.map((link) => {
              const active = link.exact ? location.pathname === link.path : location.pathname.startsWith(link.path);
              return (
                <IonItem
                  key={link.path}
                  routerLink={link.path}
                  className={active ? 'is-active' : ''}
                  onClick={() => void menuController.close('main')}
                >
                  <IonIcon aria-hidden="true" icon={link.icon} slot="start" />
                  <IonLabel>{link.label}</IonLabel>
                </IonItem>
              );
            })}
          </IonList>
          <div className="cafebara-menu-section cafebara-menu-section-title">Account</div>
          <IonList lines="none" className="cafebara-menu-list">
            <IonItem routerLink="/login" onClick={() => void menuController.close('main')}>
              <IonIcon aria-hidden="true" icon={personCircleOutline} slot="start" />
              <IonLabel>Sign in</IonLabel>
            </IonItem>
          </IonList>
          <p className="cafebara-menu-footnote">Find a favorite, place an order, and follow its progress.</p>
        </IonContent>
      </IonMenu>
      <div className="ion-page" id="main-content">
        {view}
      </div>
    </>
  );
}

function PublicWhenGuest({
  children,
  protectedView,
}: {
  children: ReactNode;
  protectedView: ReactNode;
}): React.JSX.Element {
  const { user, ready } = useAuth();
  if (!ready) {
    return <LoadingState label="Starting Cafébara…" />;
  }
  return user ? <ProtectedShell view={protectedView} /> : <PublicShell view={children} />;
}

function ScreenReporter(): null {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const signedIn = user !== null;
  useEffect(() => {
    if (signedIn) reportScreen(pathname);
    else resetScreenReport();
  }, [signedIn, pathname]);
  useEffect(() => {
    if (!signedIn) return;
    const open = (path: string) => navigate(path);
    void startPush(open);
    void listenForReminderTaps(open);
  }, [navigate, signedIn]); // navigate stable in react-router v6; avoid re-registering push listeners on identity churn
  return null;
}

function AppRoutes(): React.JSX.Element {
  return (
    <IonReactRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ScreenReporter />
      <Routes>
        <Route path="/" element={<PublicShell view={<PublicHome />} />} />
        <Route path="/contact" element={<PublicShell view={<Contact />} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/products"
          element={
            <PublicWhenGuest protectedView={<Products />}>
              <Products publicView />
            </PublicWhenGuest>
          }
        />
        <Route
          path="/products/:id"
          element={
            <PublicWhenGuest protectedView={<ProductDetail />}>
              <ProductDetail publicView />
            </PublicWhenGuest>
          }
        />
        <Route
          path="/*"
          element={
            <RequireAuth>
              <ProtectedShell />
            </RequireAuth>
          }
        />
      </Routes>
    </IonReactRouter>
  );
}

const App = (): React.JSX.Element => {
  useEffect(() => {
    let active = true;
    void getTheme().then((stored) => {
      if (active) {
        applyTheme(stored);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <IonApp>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </IonApp>
  );
};

export default App;
