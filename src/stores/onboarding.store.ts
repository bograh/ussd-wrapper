import { create } from 'zustand';
import type { NetworkProvider } from '@/domain/network';

type State = {
  selectedNetworks: NetworkProvider[];
  msisdnByNetwork: Partial<Record<NetworkProvider, string>>;
  toggleNetwork: (n: NetworkProvider) => void;
  setMsisdn: (n: NetworkProvider, msisdn: string) => void;
  reset: () => void;
};

export const useOnboardingStore = create<State>((set) => ({
  selectedNetworks: [],
  msisdnByNetwork: {},
  toggleNetwork: (n) =>
    set((s) => ({
      selectedNetworks: s.selectedNetworks.includes(n)
        ? s.selectedNetworks.filter((x) => x !== n)
        : [...s.selectedNetworks, n],
    })),
  setMsisdn: (n, msisdn) =>
    set((s) => ({ msisdnByNetwork: { ...s.msisdnByNetwork, [n]: msisdn } })),
  reset: () => set({ selectedNetworks: [], msisdnByNetwork: {} }),
}));
