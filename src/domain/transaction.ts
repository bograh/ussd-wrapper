import type { NetworkProvider } from './network';

export type TransactionStatus = 'pending' | 'success' | 'failed' | 'cancelled';

export type FailureReasonCode =
  | 'network-busy'
  | 'wrong-pin'
  | 'insufficient-balance'
  | 'permission-denied'
  | 'chained-not-supported'
  | 'other';

export type Transaction = {
  id: string;
  clientRef: string;
  network: NetworkProvider;
  sourceWalletId: string;
  flowId: string;
  recipientMsisdn: string;
  recipientName: string | null;
  amountPesewas: number;
  status: TransactionStatus;
  ussdCodeDialed: string;
  failureReasonCode: FailureReasonCode | null;
  failureReasonText: string | null;
  createdAt: string;
  completedAt: string | null;
};
