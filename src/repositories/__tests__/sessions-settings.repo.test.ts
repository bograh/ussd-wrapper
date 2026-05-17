import { describe, it, expect } from 'vitest';
import { makeTestDb } from './helpers/test-db';
import { makeUssdSessionsRepo } from '@/repositories/ussd-sessions.repo';
import { makeSettingsRepo } from '@/repositories/settings.repo';

describe('ussdSessionsRepo', () => {
  it('opens and closes a session', async () => {
    const db = makeTestDb();
    const repo = makeUssdSessionsRepo(db);
    const s = await repo.open('tx_123');
    expect(s.outcome).toBe('unknown');
    expect(s.endedAt).toBeNull();
    const closed = await repo.close(s.id, 'success');
    expect(closed.outcome).toBe('success');
    expect(closed.endedAt).toBeTruthy();
  });
});

describe('settingsRepo', () => {
  it('loads default settings (single row id=1)', async () => {
    const db = makeTestDb();
    const repo = makeSettingsRepo(db);
    const s = await repo.get();
    expect(s.biometricLock).toBe(false);
    expect(s.defaultNetwork).toBeNull();
  });
  it('toggles biometric lock', async () => {
    const db = makeTestDb();
    const repo = makeSettingsRepo(db);
    const updated = await repo.update({ biometricLock: true });
    expect(updated.biometricLock).toBe(true);
  });
  it('sets default network', async () => {
    const db = makeTestDb();
    const repo = makeSettingsRepo(db);
    const updated = await repo.update({ defaultNetwork: 'telecel' });
    expect(updated.defaultNetwork).toBe('telecel');
  });
});
