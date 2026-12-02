import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { defineCustomElements } from '@ionic/pwa-elements/loader';
import React from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';

async function bootstrap(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.setBackgroundColor({ color: '#5e3219' });
    } catch {
      // Web/PWA or unsupported platform.
    }
  }

  const container = document.getElementById('root');
  const root = createRoot(container!);
  void defineCustomElements(window);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );

  if (Capacitor.isNativePlatform()) {
    void SplashScreen.hide({ fadeOutDuration: 300 });
  }
}

void bootstrap();
