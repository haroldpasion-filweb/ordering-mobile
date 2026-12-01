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
  cartOutline,
  giftOutline,
  heartOutline,
  homeOutline,
  notificationsOutline,
  personCircleOutline,
  receiptOutline,
} from 'ionicons/icons';
import type { ReactNode } from 'react';
import { Fragment, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { LoadingState } from './components/StateViews';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useHeaderCounts } from './hooks/useHeaderCounts';
import Account from './pages/Account';
import AccountSettings from './pages/AccountSettings';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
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
  badge?: 'cart' | 'unread';
}

const NAV_LINKS: NavLink[] = [
  { label: 'Browse menu', path: '/products', icon: homeOutline },
  { label: 'My cart', path: '/cart', icon: cartOutline, exact: true, badge: 'cart' },
  { label: 'Orders', path: '/orders', icon: receiptOutline },
  { label: 'My rewards', path: '/rewards', icon: giftOutline, exact: true },
  { label: 'Saved favorites', path: '/favorites', icon: heartOutline, exact: true },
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
  const { cartCount, unread } = useHeaderCounts(true);

  return (
    <RequireAuth>
      <IonMenu menuId="main" contentId="main-content" type="overlay" className="cafebara-menu">
        <IonContent className="cafebara-menu-content ion-padding">
          <div className="cafebara-menu-brand">
            <img aria-hidden="true" src="/Cafebara_logo-320.png" alt="" loading="lazy" />
            <span>
              <strong>Cafébara</strong>
              <small style={{ fontFamily: 'monospace' }}>Café &amp; ordering</small>
            </span>
          </div>
          <IonList lines="none" className="cafebara-menu-list">
            {NAV_LINKS.map((link) => {
              const active = link.exact ? location.pathname === link.path : location.pathname.startsWith(link.path);
              return (
                <Fragment key={link.path}>
                  <IonItem
                    routerLink={link.path}
                    className={active ? 'is-active' : ''}
                    onClick={() => void menuController.close('main')}
                  >
                    <IonIcon aria-hidden="true" icon={link.icon} slot="start" />
                    <IonLabel>{link.label}</IonLabel>
                    {link.badge === 'cart' && cartCount > 0 ? (
                      <IonBadge slot="end" color="primary" className="cafebara-count-badge">
                        {cartCount > 99 ? '99+' : cartCount}
                      </IonBadge>
                    ) : null}
                    {link.badge === 'unread' && unread > 0 ? (
                      <IonBadge slot="end" color="primary" className="cafebara-count-badge">
                        {unread > 99 ? '99+' : unread}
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
    </RequireAuth>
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
  return user ? <ProtectedShell view={protectedView} /> : <>{children}</>;
}

function AppRoutes(): React.JSX.Element {
  return (
    <IonReactRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<PublicHome />} />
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
        <Route path="/*" element={<ProtectedShell />} />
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
