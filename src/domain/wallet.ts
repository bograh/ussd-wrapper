import type { NetworkProvider } from './network';

export type Wallet = {
  id: string;
  network: NetworkProvider;
  msisdn: string;
  displayName: string | null;
  manualBalancePesewas: number | null;
  manualBalanceUpdatedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
