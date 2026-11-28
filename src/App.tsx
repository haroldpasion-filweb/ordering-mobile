import {
  IonApp,
  IonContent,
  IonIcon,
  IonImg,
  IonItem,
  IonLabel,
  IonList,
  IonMenu,
  IonMenuToggle,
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
  settingsOutline,
} from 'ionicons/icons';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { LoadingState } from './components/StateViews';
import { AuthProvider, useAuth } from './context/AuthContext';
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
}

const NAV_LINKS: NavLink[] = [
  { label: 'Menu', path: '/products', icon: homeOutline },
  { label: 'Cart', path: '/cart', icon: cartOutline, exact: true },
  { label: 'Orders', path: '/orders', icon: receiptOutline },
  { label: 'Rewards', path: '/rewards', icon: giftOutline, exact: true },
  { label: 'Favorites', path: '/favorites', icon: heartOutline, exact: true },
  { label: 'Notifications', path: '/notifications', icon: notificationsOutline, exact: true },
  { label: 'Account settings', path: '/account/settings', icon: settingsOutline, exact: true },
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

function ProtectedShell(): React.JSX.Element {
  const location = useLocation();

  return (
    <RequireAuth>
      <IonMenu menuId="main" contentId="main-content" type="overlay" className="cafebara-menu">
        <IonContent className="cafebara-menu-content ion-padding">
          <div className="cafebara-menu-brand">
            <IonImg aria-hidden="true" src="/Cafebara_logo-320.png" alt="" />
            <span>
              <strong>Cafébara</strong>
              <small>Café &amp; ordering</small>
            </span>
          </div>
          <IonList lines="none" className="cafebara-menu-list">
            {NAV_LINKS.map((link) => {
              const active = link.exact ? location.pathname === link.path : location.pathname.startsWith(link.path);
              return (
                <IonMenuToggle key={link.path} menu="main">
                  <IonItem routerLink={link.path} className={active ? 'is-active' : ''}>
                    <IonIcon aria-hidden="true" icon={link.icon} slot="start" />
                    <IonLabel>{link.label}</IonLabel>
                  </IonItem>
                </IonMenuToggle>
              );
            })}
          </IonList>
          <p className="cafebara-menu-footnote">Customer ordering, anywhere in the café.</p>
        </IonContent>
      </IonMenu>
      <IonRouterOutlet id="main-content">
        <Routes>
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/account" element={<Account />} />
          <Route path="/account/settings" element={<AccountSettings />} />
          <Route path="/rewards" element={<Rewards />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/" element={<Navigate to="/products" replace />} />
        </Routes>
      </IonRouterOutlet>
    </RequireAuth>
  );
}

function AppRoutes(): React.JSX.Element {
  return (
    <IonReactRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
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
