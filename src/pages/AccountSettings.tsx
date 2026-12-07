import {
  IonActionSheet,
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonInputPasswordToggle,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonText,
  useIonAlert,
} from '@ionic/react';
import { cameraOutline, keyOutline, personOutline, saveOutline, trashOutline } from 'ionicons/icons';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import AppHeader from '../components/AppHeader';
import { useAuth } from '../context/AuthContext';
import { useAppToast } from '../hooks/useAppToast';
import { useProfileImage } from '../hooks/useProfileImage';
import { firstError } from '../services/api';
import * as authService from '../services/authService';
import { pickProfileImage } from '../services/profileImage';

type Busy = 'profile' | 'password' | 'deactivate' | null;

export default function AccountSettings(): React.JSX.Element {
  const { user, updateProfile, clearSession } = useAuth();
  const photo = useProfileImage(user);
  const navigate = useNavigate();
  const [presentToast] = useAppToast();
  const [presentAlert] = useIonAlert();
  const [profile, setProfile] = useState({
    fullName: user?.full_name ?? '',
    username: user?.username ?? '',
    email: user?.email ?? '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [currentPassword, setCurrentPassword] = useState('');
  const [busy, setBusy] = useState<Busy>(null);

  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  async function chooseImage(source: 'camera' | 'photos' | 'file') {
    const file = await pickProfileImage(source);
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function saveProfile() {
    if (Object.values(profile).some((value) => !value.trim())) {
      await presentToast({ message: 'Complete every profile field.', duration: 2000, color: 'warning' });
      return;
    }
    setBusy('profile');
    try {
      await updateProfile({
        fullName: profile.fullName.trim(),
        username: profile.username.trim(),
        email: profile.email.trim(),
        imageFile,
      });
      setImageFile(null);
      setImagePreview(null);
      await presentToast({ message: 'Profile updated.', duration: 1800, color: 'success' });
    } catch (error) {
      await presentToast({ message: firstError(error), duration: 2500, color: 'danger' });
    } finally {
      setBusy(null);
    }
  }

  async function savePassword() {
    if (Object.values(password).some((value) => value === '')) {
      await presentToast({ message: 'Complete every password field.', duration: 2000, color: 'warning' });
      return;
    }
    setBusy('password');
    try {
      await authService.changePassword(password);
      await clearSession();
      await presentToast({ message: 'Password changed. Sign in again.', duration: 2500, color: 'success' });
      navigate('/login', { replace: true });
    } catch (error) {
      await presentToast({ message: firstError(error), duration: 2500, color: 'danger' });
    } finally {
      setBusy(null);
    }
  }

  async function runDeactivate() {
    setBusy('deactivate');
    try {
      await authService.deactivateAccount(currentPassword);
      await clearSession();
      await presentToast({ message: 'Account deactivated.', duration: 2500, color: 'success' });
      navigate('/login', { replace: true });
    } catch (error) {
      await presentToast({ message: firstError(error), duration: 2500, color: 'danger' });
    } finally {
      setBusy(null);
    }
  }

  function confirmDeactivate() {
    if (currentPassword === '') {
      void presentToast({ message: 'Enter your current password.', duration: 2000, color: 'warning' });
      return;
    }
    void presentAlert({
      header: 'Deactivate account?',
      message: 'Your orders and points stay, but this account can no longer sign in.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Deactivate', role: 'destructive', handler: () => void runDeactivate() },
      ],
    });
  }

  return (
    <IonPage>
      <AppHeader title="Account settings" backHref="/account" />
      <IonContent className="ion-padding">
        <div className="cafebara-intro">
          <IonText>
            <h1>Your details</h1>
            <p>Update your profile or secure your account.</p>
          </IonText>
        </div>
        <div className="ion-margin-bottom" style={{ textAlign: 'center' }}>
          {imagePreview || photo.src ? (
            <img src={imagePreview ?? photo.src ?? undefined} alt="Profile preview" className="cafebara-profile-image" />
          ) : (
            <IonIcon aria-hidden="true" icon={personOutline} style={{ fontSize: 72 }} />
          )}
          <div>
            <IonButton fill="outline" size="small" onClick={() => setShowImagePicker(true)}>
              <IonIcon aria-hidden="true" icon={cameraOutline} slot="start" />
              {imagePreview || user?.image_url ? 'Change photo' : 'Add photo'}
            </IonButton>
          </div>
          {photo.error && !imagePreview ? <p>Could not load your profile photo.</p> : null}
        </div>
        <IonList lines="full" className="cafebara-settings-list">
          <IonItem>
            <IonIcon aria-hidden="true" icon={personOutline} slot="start" />
            <IonLabel position="stacked">Full name</IonLabel>
            <IonInput
              value={profile.fullName}
              onIonInput={(event) => setProfile({ ...profile, fullName: String(event.detail.value ?? '') })}
            />
          </IonItem>
          <IonItem>
            <IonLabel position="stacked">Username</IonLabel>
            <IonInput
              value={profile.username}
              onIonInput={(event) => setProfile({ ...profile, username: String(event.detail.value ?? '') })}
            />
          </IonItem>
          <IonItem>
            <IonLabel position="stacked">Email</IonLabel>
            <IonInput
              type="email"
              value={profile.email}
              onIonInput={(event) => setProfile({ ...profile, email: String(event.detail.value ?? '') })}
            />
          </IonItem>
        </IonList>
        <IonButton expand="block" disabled={busy !== null} onClick={() => void saveProfile()}>
          <IonIcon aria-hidden="true" icon={saveOutline} slot="start" />
          {busy === 'profile' ? 'Saving…' : 'Save profile'}
        </IonButton>

        <h2 className="cafebara-section-title">Change password</h2>
        <IonList lines="full" className="cafebara-settings-list">
          <IonItem>
            <IonIcon aria-hidden="true" icon={keyOutline} slot="start" />
            <IonLabel position="stacked">Current password</IonLabel>
            <IonInput
              type="password"
              value={password.currentPassword}
              onIonInput={(event) => setPassword({ ...password, currentPassword: String(event.detail.value ?? '') })}
            >
              <IonInputPasswordToggle slot="end" color="medium" />
            </IonInput>
          </IonItem>
          <IonItem>
            <IonLabel position="stacked">New password</IonLabel>
            <IonInput
              type="password"
              value={password.newPassword}
              onIonInput={(event) => setPassword({ ...password, newPassword: String(event.detail.value ?? '') })}
            >
              <IonInputPasswordToggle slot="end" color="medium" />
            </IonInput>
          </IonItem>
          <IonItem>
            <IonLabel position="stacked">Confirm password</IonLabel>
            <IonInput
              type="password"
              value={password.confirmPassword}
              onIonInput={(event) => setPassword({ ...password, confirmPassword: String(event.detail.value ?? '') })}
            >
              <IonInputPasswordToggle slot="end" color="medium" />
            </IonInput>
          </IonItem>
        </IonList>
        <IonButton expand="block" fill="outline" disabled={busy !== null} onClick={() => void savePassword()}>
          Change password
        </IonButton>

        <h2 className="cafebara-section-title">Deactivate account</h2>
        <IonList lines="full" className="cafebara-settings-list">
          <IonItem>
            <IonIcon aria-hidden="true" icon={trashOutline} slot="start" />
            <IonLabel position="stacked">Current password</IonLabel>
            <IonInput
              type="password"
              value={currentPassword}
              onIonInput={(event) => setCurrentPassword(String(event.detail.value ?? ''))}
            >
              <IonInputPasswordToggle slot="end" color="medium" />
            </IonInput>
          </IonItem>
        </IonList>
        <IonButton expand="block" fill="outline" color="danger" disabled={busy !== null} onClick={confirmDeactivate}>
          Deactivate account
        </IonButton>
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
