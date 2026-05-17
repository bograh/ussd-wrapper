import { create } from 'zustand';

type Step = 'idle' | 'ready-to-dial' | 'dialing' | 'awaiting-outcome';

type State = {
  transactionId: string | null;
  step: Step;
  setActive: (txId: string) => void;
  setStep: (step: Step) => void;
  clear: () => void;
};

export const useSessionStore = create<State>((set) => ({
  transactionId: null,
  step: 'idle',
  setActive: (transactionId) => set({ transactionId, step: 'ready-to-dial' }),
  setStep: (step) => set({ step }),
  clear: () => set({ transactionId: null, step: 'idle' }),
}));
