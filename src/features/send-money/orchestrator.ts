import { UssdDialer } from 'ussd-dialer';
import type { DialResult } from 'ussd-dialer';
import { getSendMoneyFlow } from '@/flow-engine/registry';
import { buildUssdCode } from '@/flow-engine/build-ussd-code';
import { repos } from '@/repositories';
import type { NetworkProvider } from '@/domain/network';
import type { Transaction, FailureReasonCode } from '@/domain/transaction';

export type SendMoneyDraft = {
  network: NetworkProvider;
  sourceWalletId: string;
  recipientMsisdn: string;
  recipientName: string | null;
  amountPesewas: number;
  reference: string | null;
};

export type PrepareResult =
  | { ok: true; transaction: Transaction; encodedCode: string }
  | { ok: false; reason: string };

export async function prepare(draft: SendMoneyDraft): Promise<PrepareResult> {
  const flow = getSendMoneyFlow(draft.network);
  const built = buildUssdCode(flow, {
    recipient_msisdn: draft.recipientMsisdn,
    amount_pesewas: draft.amountPesewas,
    reference: draft.reference ?? '',
  });
  if (!built.ok) return { ok: false, reason: built.reason };
  const tx = await repos().transactions.insertPending({
    network: draft.network,
    sourceWalletId: draft.sourceWalletId,
    flowId: flow.id,
    recipientMsisdn: draft.recipientMsisdn,
    recipientName: draft.recipientName,
    amountPesewas: draft.amountPesewas,
    ussdCodeDialed: built.raw,
  });
  await repos().sessions.open(tx.id);
  return { ok: true, transaction: tx, encodedCode: built.encoded };
}

export type DialOutcome =
  | { ok: true }
  | { ok: false; code: FailureReasonCode; result: DialResult };

export async function dial(transactionId: string, encodedCode: string): Promise<DialOutcome> {
  const perm = await UssdDialer.ensureCallPermission();
  if (perm !== 'granted') {
    await repos().transactions.recordOutcome(transactionId, {
      status: 'failed',
      failureReasonCode: 'permission-denied',
      failureReasonText: null,
    });
    return { ok: false, code: 'permission-denied', result: { kind: 'permission-denied' } };
  }
  const result = await UssdDialer.dial(encodedCode);
  if (result.kind === 'dialed') return { ok: true };
  let code: FailureReasonCode = 'other';
  if (result.kind === 'permission-denied') code = 'permission-denied';
  await repos().transactions.recordOutcome(transactionId, {
    status: 'failed',
    failureReasonCode: code,
    failureReasonText: result.kind === 'unknown-error' ? result.message : null,
  });
  return { ok: false, code, result };
}

export async function recordOutcome(
  transactionId: string,
  outcome:
    | { status: 'success' }
    | { status: 'cancelled' }
    | {
        status: 'failed';
        failureReasonCode: FailureReasonCode;
        failureReasonText: string | null;
      },
): Promise<Transaction> {
  return repos().transactions.recordOutcome(transactionId, outcome);
}
