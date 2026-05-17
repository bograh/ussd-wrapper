import { Platform } from 'react-native';
import type { UssdDialerApi, DialResult, PermissionStatus } from './UssdDialer.types';

const isNative = Platform.OS === 'android' || Platform.OS === 'ios';

let native: any = null;
if (isNative) {
  try {
    native = require('./UssdDialerModule').default;
  } catch {
    native = null;
  }
}

export const UssdDialer: UssdDialerApi = {
  async isAvailable(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    if (!native?.isAvailable) return false;
    return Boolean(await native.isAvailable());
  },
  async ensureCallPermission(): Promise<PermissionStatus> {
    if (Platform.OS !== 'android' || !native?.ensureCallPermission) return 'denied';
    return native.ensureCallPermission();
  },
  async hasSim(): Promise<boolean> {
    if (Platform.OS !== 'android' || !native?.hasSim) return false;
    return Boolean(await native.hasSim());
  },
  async dial(ussdCode: string): Promise<DialResult> {
    if (Platform.OS !== 'android') return { kind: 'unsupported-platform' };
    if (!native?.dial) return { kind: 'unsupported-platform' };
    return native.dial(ussdCode);
  },
};

export type { DialResult, PermissionStatus, UssdDialerApi };
