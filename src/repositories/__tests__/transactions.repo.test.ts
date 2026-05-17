import { describe, it, expect } from 'vitest';
import { makeTestDb } from './helpers/test-db';
import { makeTransactionsRepo } from '@/repositories/transactions.repo';

describe('transactionsRepo', () => {
  it('inserts a pending transaction', async () => {
    const db = makeTestDb();
    const repo = makeTransactionsRepo(db);
    const tx = await repo.insertPending({
      network: 'mtn',
      sourceWalletId: 'w1',
      flowId: 'mtn.send-to-momo-user',
      recipientMsisdn: '233244123456',
      recipientName: null,
      amountPesewas: 5000,
      ussdCodeDialed: '*170*1*1*233244123456*50#',
    });
    expect(tx.id).toBeTruthy();
    expect(tx.clientRef).toBeTruthy();
    expect(tx.status).toBe('pending');
    expect(tx.completedAt).toBeNull();
  });

  it('records a success outcome', async () => {
    const db = makeTestDb();
    const repo = makeTransactionsRepo(db);
    const tx = await repo.insertPending({
      network: 'mtn',
      sourceWalletId: 'w1',
      flowId: 'mtn.send-to-momo-user',
      recipientMsisdn: '233244123456',
      recipientName: null,
      amountPesewas: 5000,
      ussdCodeDialed: '*170*1*1*233244123456*50#',
    });
    const updated = await repo.recordOutcome(tx.id, { status: 'success' });
    expect(updated.status).toBe('success');
    expect(updated.completedAt).toBeTruthy();
  });

  it('records a failure with reason', async () => {
    const db = makeTestDb();
    const repo = makeTransactionsRepo(db);
    const tx = await repo.insertPending({
      network: 'mtn',
      sourceWalletId: 'w1',
      flowId: 'mtn.send-to-momo-user',
      recipientMsisdn: '233244123456',
      recipientName: null,
      amountPesewas: 5000,
      ussdCodeDialed: '*170*1*1*233244123456*50#',
    });
    const updated = await repo.recordOutcome(tx.id, {
      status: 'failed',
      failureReasonCode: 'wrong-pin',
      failureReasonText: 'mistyped',
    });
    expect(updated.failureReasonCode).toBe('wrong-pin');
    expect(updated.failureReasonText).toBe('mistyped');
  });

  it('lists by network', async () => {
    const db = makeTestDb();
    const repo = makeTransactionsRepo(db);
    await repo.insertPending({
      network: 'mtn',
      sourceWalletId: 'w1',
      flowId: 'x',
      recipientMsisdn: '1',
      recipientName: null,
      amountPesewas: 1,
      ussdCodeDialed: '*1#',
    });
    await repo.insertPending({
      network: 'telecel',
      sourceWalletId: 'w2',
      flowId: 'x',
      recipientMsisdn: '1',
      recipientName: null,
      amountPesewas: 1,
      ussdCodeDialed: '*1#',
    });
    const mtn = await repo.list({ network: 'mtn' });
    expect(mtn).toHaveLength(1);
    expect(mtn[0].network).toBe('mtn');
  });

  it('lists pending older than threshold', async () => {
    const db = makeTestDb();
    const repo = makeTransactionsRepo(db);
    await repo.insertPending({
      network: 'mtn',
      sourceWalletId: 'w1',
      flowId: 'x',
      recipientMsisdn: '1',
      recipientName: null,
      amountPesewas: 1,
      ussdCodeDialed: '*1#',
    });
    const pending = await repo.listRecentPending(60_000);
    expect(pending).toHaveLength(1);
  });
});
