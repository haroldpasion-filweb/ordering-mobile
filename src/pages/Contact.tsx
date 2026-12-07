import {
  IonButton,
  IonCard,
  IonCardContent,
  IonContent,
  IonInput,
  IonPage,
  IonTextarea,
  IonText,
} from '@ionic/react';
import { useState } from 'react';

import AppHeader from '../components/AppHeader';
import { useAppToast } from '../hooks/useAppToast';
import { firstError } from '../services/api';

interface ContactForm {
  name: string;
  email: string;
  subject: string;
  body: string;
}

const INITIAL: ContactForm = { name: '', email: '', subject: '', body: '' };

export default function Contact(): React.JSX.Element {
  const [form, setForm] = useState<ContactForm>(INITIAL);
  const [busy, setBusy] = useState(false);
  const [presentToast] = useAppToast();

  function set<K extends keyof ContactForm>(key: K, value: ContactForm[K]): void {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!form.name || !form.email || !form.subject || !form.body) {
      await presentToast({ message: 'Please complete all fields.', duration: 2200, color: 'warning' });
      return;
    }
    setBusy(true);
    try {
      const base = (import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || '/api');
      const response = await fetch(`${base}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success === false) {
        throw new Error(payload?.message || 'Could not send message.');
      }
      await presentToast({ message: 'Message sent. We will get back to you soon.', duration: 2400, color: 'success' });
      setForm(INITIAL);
    } catch (error) {
      await presentToast({ message: firstError(error), duration: 2500, color: 'danger' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <IonPage>
      <AppHeader title="Contact" publicRoute />
      <IonContent className="ion-padding">
        <section className="cafebara-public-hero" style={{ marginBottom: 20 }}>
          <img aria-hidden="true" className="cafebara-public-logo" src="/Cafebara_logo-320.png" alt="" loading="lazy" />
          <IonText>
            <h1>How can we help?</h1>
            <p>A little context helps us understand what you need.</p>
          </IonText>
        </section>

        <IonCard className="cafebara-card">
          <IonCardContent>
            <form onSubmit={(event) => void submit(event)} className="cafebara-form">
              <IonInput className="cafebara-form-control" label="Name" labelPlacement="stacked" fill="outline" value={form.name} onIonInput={(e) => set('name', e.detail.value ?? '')} required />
              <IonInput className="cafebara-form-control" label="Email" labelPlacement="stacked" fill="outline" type="email" value={form.email} onIonInput={(e) => set('email', e.detail.value ?? '')} required />
              <IonInput className="cafebara-form-control" label="Subject" labelPlacement="stacked" fill="outline" value={form.subject} onIonInput={(e) => set('subject', e.detail.value ?? '')} required />
              <IonTextarea className="cafebara-form-control" label="Message" labelPlacement="stacked" fill="outline" autoGrow rows={5} value={form.body} onIonInput={(e) => set('body', e.detail.value ?? '')} required />
              <IonButton expand="block" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</IonButton>
            </form>
          </IonCardContent>
        </IonCard>
      </IonContent>
    </IonPage>
  );
}
