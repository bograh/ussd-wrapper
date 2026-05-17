export type DialResult =
  | { kind: 'dialed' }
  | { kind: 'permission-denied' }
  | { kind: 'unsupported-platform' }
  | { kind: 'no-sim' }
  | { kind: 'unknown-error'; message: string };

export type PermissionStatus = 'granted' | 'denied';

export interface UssdDialerApi {
  isAvailable(): Promise<boolean>;
  ensureCallPermission(): Promise<PermissionStatus>;
  hasSim(): Promise<boolean>;
  dial(ussdCode: string): Promise<DialResult>;
}
