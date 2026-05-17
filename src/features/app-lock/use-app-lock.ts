import { useEffect, useState } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { repos } from '@/repositories';

type LockState = 'checking' | 'locked' | 'unlocked' | 'disabled';

export function useAppLock(): LockState {
  const [state, setState] = useState<LockState>('checking');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const settings = await repos().settings.get();
      if (cancelled) return;
      if (!settings.biometricLock) {
        setState('disabled');
        return;
      }
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !enrolled) {
        setState('disabled');
        return;
      }
      setState('locked');
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock MoMoHub',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });
      if (cancelled) return;
      setState(result.success ? 'unlocked' : 'locked');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
