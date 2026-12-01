import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';

export async function pickProfileImage(source: 'camera' | 'photos' | 'file'): Promise<File | null> {
  if (source === 'file' || !Capacitor.isNativePlatform()) {
    if (source !== 'file' && Capacitor.isPluginAvailable('Camera')) {
      try {
        const photo = await Camera.getPhoto({
          quality: 85,
          allowEditing: false,
          resultType: CameraResultType.Uri,
          source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
        });
        if (!photo.webPath) return null;
        const res = await fetch(photo.webPath);
        const blob = await res.blob();
        const ext = blob.type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
        return new File([blob], `profile.${ext}`, { type: blob.type || 'image/jpeg' });
      } catch {
        return null;
      }
    }
    return pickFromFileInput();
  }

  try {
    const photo = await Camera.getPhoto({
      quality: 85,
      allowEditing: false,
      resultType: CameraResultType.Uri,
      source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
    });
    if (!photo.webPath) return null;
    const res = await fetch(photo.webPath);
    const blob = await res.blob();
    const ext = blob.type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
    return new File([blob], `profile.${ext}`, { type: blob.type || 'image/jpeg' });
  } catch {
    return null;
  }
}

function pickFromFileInput(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,image/gif,image/avif,image/*';
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.click();
  });
}
