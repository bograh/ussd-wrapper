import { eq, sql } from 'drizzle-orm';
import { ussdSessions } from '@/db/schema';
import type { UssdSession, SessionOutcome } from '@/domain/ussd-session';

type Db = any;

function genId(): string {
  return 's_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function rowToSession(r: any): UssdSession {
  return {
    id: r.id,
    transactionId: r.transactionId ?? r.transaction_id,
    startedAt: r.startedAt ?? r.started_at,
    endedAt: r.endedAt ?? r.ended_at ?? null,
    outcome: r.outcome,
  };
}

export function makeUssdSessionsRepo(db: Db) {
  return {
    async open(transactionId: string): Promise<UssdSession> {
      const id = genId();
      await db.insert(ussdSessions).values({ id, transactionId, outcome: 'unknown' });
      const rows = await db.select().from(ussdSessions).where(eq(ussdSessions.id, id));
      return rowToSession(rows[0]);
    },

    async close(id: string, outcome: SessionOutcome): Promise<UssdSession> {
      await db
        .update(ussdSessions)
        .set({ outcome, endedAt: sql`CURRENT_TIMESTAMP` })
        .where(eq(ussdSessions.id, id));
      const rows = await db.select().from(ussdSessions).where(eq(ussdSessions.id, id));
      return rowToSession(rows[0]);
    },

    async findById(id: string): Promise<UssdSession | null> {
      const rows = await db.select().from(ussdSessions).where(eq(ussdSessions.id, id));
      return rows[0] ? rowToSession(rows[0]) : null;
    },
  };
}

export type UssdSessionsRepo = ReturnType<typeof makeUssdSessionsRepo>;
