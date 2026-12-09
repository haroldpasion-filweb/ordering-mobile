import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';

import BottomNav from './components/BottomNav';
import { LoadingState } from './components/StateViews';
import { AuthProvider, useAuth } from './context/AuthContext';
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

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <LoadingState variant="splash" label="Starting Cafébara…" />;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}

function Shell({ signedIn, children }: { signedIn: boolean; children: ReactNode }): React.JSX.Element {
  return (
    <div className="cafebara-shell">
      <div className="cafebara-shell-content" id="main-content">
        {children}
      </div>
      <BottomNav signedIn={signedIn} />
    </div>
  );
}

function ProtectedShell({ view }: { view?: ReactNode }): React.JSX.Element {
  return (
    <Shell signedIn>
      {view ?? (
        <IonRouterOutlet>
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
    </Shell>
  );
}

function PublicShell({ view }: { view: ReactNode }): React.JSX.Element {
  return (
    <Shell signedIn={false}>
      <div className="ion-page">{view}</div>
    </Shell>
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
    return <LoadingState variant="splash" label="Starting Cafébara…" />;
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
