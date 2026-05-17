import { describe, it, expect } from 'vitest';
import { makeTestDb } from './helpers/test-db';
import { makeWalletsRepo } from '@/repositories/wallets.repo';

describe('walletsRepo', () => {
  it('upserts and reads a wallet', async () => {
    const db = makeTestDb();
    const repo = makeWalletsRepo(db);
    const w = await repo.upsert({ network: 'mtn', msisdn: '233244123456', displayName: 'Personal' });
    expect(w.id).toBeTruthy();
    expect(w.network).toBe('mtn');
    const found = await repo.findByNetwork('mtn');
    expect(found?.msisdn).toBe('233244123456');
  });

  it('updates manual balance with timestamp', async () => {
    const db = makeTestDb();
    const repo = makeWalletsRepo(db);
    const w = await repo.upsert({ network: 'mtn', msisdn: '233244000000', displayName: null });
    const updated = await repo.setManualBalance(w.id, 12345);
    expect(updated.manualBalancePesewas).toBe(12345);
    expect(updated.manualBalanceUpdatedAt).toBeTruthy();
  });

  it('lists all wallets', async () => {
    const db = makeTestDb();
    const repo = makeWalletsRepo(db);
    await repo.upsert({ network: 'mtn', msisdn: '233244000000', displayName: null });
    await repo.upsert({ network: 'telecel', msisdn: '233200000000', displayName: null });
    const all = await repo.list();
    expect(all).toHaveLength(2);
  });
});
