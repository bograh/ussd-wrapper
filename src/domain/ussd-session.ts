export type SessionOutcome = 'success' | 'failed' | 'cancelled' | 'unknown';

export type UssdSession = {
  id: string;
  transactionId: string;
  startedAt: string;
  endedAt: string | null;
  outcome: SessionOutcome;
};
