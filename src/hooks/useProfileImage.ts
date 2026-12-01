import { useEffect, useState } from 'react';

import { requestProfileImage } from '../services/api';
import type { UserProfile } from '../services/types';

export function useProfileImage(user: UserProfile | null): { src: string | null; error: boolean } {
  const [result, setResult] = useState<{ user: UserProfile; src: string | null; error: boolean } | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    if (user?.image_url) {
      void requestProfileImage()
        .then((image) => {
          if (active) {
            objectUrl = URL.createObjectURL(image);
            setResult({ user, src: objectUrl, error: false });
          }
        })
        .catch((cause: unknown) => {
          if (active) {
            console.error('Could not load profile photo:', cause);
            setResult({ user, src: null, error: true });
          }
        });
    }
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [user]);

  return result?.user === user ? result : { src: null, error: false };
}
