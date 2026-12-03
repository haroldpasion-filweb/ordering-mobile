import {
  IonActionSheet,
  IonButton,
  IonContent,
  IonInput,
  IonInputPasswordToggle,
  IonPage,
  IonText,
} from '@ionic/react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';

import AppHeader from '../components/AppHeader';
import { useAuth } from '../context/AuthContext';
import { useAppToast } from '../hooks/useAppToast';
import { firstError } from '../services/api';
import { pickProfileImage } from '../services/profileImage';

interface FormState {
  username: string;
  email: string;
  fullName: string;
  password: string;
  passwordConfirm: string;
}

const EMPTY: FormState = {
  username: '',
  email: '',
  fullName: '',
  password: '',
  passwordConfirm: '',
};

const LABELS: Partial<Record<keyof FormState, string>> = {
  fullName: 'Full Name',
  passwordConfirm: 'Confirm password',
};

export default function Register(): React.JSX.Element {
  const { user, signUp } = useAuth();
  const navigate = useNavigate();
  const [presentToast] = useAppToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [busy, setBusy] = useState(false);

  function update(key: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function chooseImage(source: 'camera' | 'photos' | 'file') {
    const file = await pickProfileImage(source);
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function submit() {
    if (Object.values(form).some((value) => !value.trim())) {
      await presentToast({ message: 'Complete every field.', duration: 2000, color: 'warning' });
      return;
    }
    setBusy(true);
    try {
      await signUp({
        username: form.username.trim(),
        email: form.email.trim(),
        fullName: form.fullName.trim(),
        password: form.password,
        passwordConfirm: form.passwordConfirm,
        imageFile,
      });
      navigate('/products', { replace: true });
    } catch (error) {
      await presentToast({ message: firstError(error), duration: 2500, color: 'danger' });
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return <Navigate to="/products" replace />;
  }

  return (
    <IonPage>
      <AppHeader title="Create account" backHref="/" />
      <IonContent className="ion-padding cafebara-auth">
        <div className="cafebara-auth-panel">
          <div className="cafebara-auth-brand">
            <img className="cafebara-auth-logo" src="/Cafebara_logo-320.png" alt="Cafébara" loading="lazy" />
            <IonText>
              <h1>Join Cafébara</h1>
              <p>Track orders and collect loyalty points.</p>
            </IonText>
          </div>
          <div className="cafebara-auth-form">
            <div className="ion-margin-bottom" style={{ textAlign: 'center' }}>
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Profile preview"
                  style={{ width: 88, height: 88, objectFit: 'cover', borderRadius: '50%' }}
                />
              ) : null}
              <div>
                <IonButton fill="outline" size="small" onClick={() => setShowImagePicker(true)}>
                  {imagePreview ? 'Change photo' : 'Add profile photo'}
                </IonButton>
              </div>
            </div>
            {(Object.keys(EMPTY) as (keyof FormState)[]).map((key) => (
              <IonInput
                key={key}
                className="cafebara-auth-input"
                label={LABELS[key] ?? key.replace(/([A-Z])/g, ' $1')}
                labelPlacement="stacked"
                fill="outline"
                type={key.includes('password') ? 'password' : key === 'email' ? 'email' : 'text'}
                autocomplete={
                  key === 'password' || key === 'passwordConfirm' ? 'new-password' : key === 'fullName' ? 'name' : key
                }
                value={form[key]}
                onIonInput={(event) => update(key, event.detail.value ?? '')}
              >
                {key.includes('password') ? <IonInputPasswordToggle slot="end" color="medium" /> : null}
              </IonInput>
            ))}
            <IonButton expand="block" disabled={busy} onClick={() => void submit()}>
              {busy ? 'Creating account…' : 'Create account'}
            </IonButton>
            <IonButton expand="block" fill="clear" routerLink="/login">
              Back to sign in
            </IonButton>
          </div>
        </div>
        <IonActionSheet
          isOpen={showImagePicker}
          onDidDismiss={() => setShowImagePicker(false)}
          header="Profile photo"
          buttons={[
            { text: 'Take photo', handler: () => void chooseImage('camera') },
            { text: 'Choose from photos', handler: () => void chooseImage('photos') },
            { text: 'Choose file', handler: () => void chooseImage('file') },
            { text: 'Cancel', role: 'cancel' },
          ]}
        />
      </IonContent>
    </IonPage>
  );
}
