import { eq, and, desc, sql } from 'drizzle-orm';
import { transactions } from '@/db/schema';
import type {
  Transaction,
  TransactionStatus,
  FailureReasonCode,
} from '@/domain/transaction';
import type { NetworkProvider } from '@/domain/network';

type Db = any;

function genId(): string {
  return 'tx_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function genClientRef(): string {
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `MH-${ymd}-${rand}`;
}

function rowToTx(r: any): Transaction {
  return {
    id: r.id,
    clientRef: r.clientRef ?? r.client_ref,
    network: r.network,
    sourceWalletId: r.sourceWalletId ?? r.source_wallet_id,
    flowId: r.flowId ?? r.flow_id,
    recipientMsisdn: r.recipientMsisdn ?? r.recipient_msisdn,
    recipientName: r.recipientName ?? r.recipient_name ?? null,
    amountPesewas: r.amountPesewas ?? r.amount_pesewas,
    status: r.status,
    ussdCodeDialed: r.ussdCodeDialed ?? r.ussd_code_dialed,
    failureReasonCode: r.failureReasonCode ?? r.failure_reason_code ?? null,
    failureReasonText: r.failureReasonText ?? r.failure_reason_text ?? null,
    createdAt: r.createdAt ?? r.created_at,
    completedAt: r.completedAt ?? r.completed_at ?? null,
  };
}

export type InsertPendingInput = {
  network: NetworkProvider;
  sourceWalletId: string;
  flowId: string;
  recipientMsisdn: string;
  recipientName: string | null;
  amountPesewas: number;
  ussdCodeDialed: string;
};

export type OutcomeInput =
  | { status: 'success' }
  | { status: 'cancelled' }
  | {
      status: 'failed';
      failureReasonCode: FailureReasonCode;
      failureReasonText: string | null;
    };

export function makeTransactionsRepo(db: Db) {
  return {
    async insertPending(input: InsertPendingInput): Promise<Transaction> {
      const id = genId();
      const clientRef = genClientRef();
      await db.insert(transactions).values({
        id,
        clientRef,
        network: input.network,
        sourceWalletId: input.sourceWalletId,
        flowId: input.flowId,
        recipientMsisdn: input.recipientMsisdn,
        recipientName: input.recipientName,
        amountPesewas: input.amountPesewas,
        status: 'pending' satisfies TransactionStatus,
        ussdCodeDialed: input.ussdCodeDialed,
      });
      const rows = await db.select().from(transactions).where(eq(transactions.id, id));
      return rowToTx(rows[0]);
    },

    async findById(id: string): Promise<Transaction | null> {
      const rows = await db.select().from(transactions).where(eq(transactions.id, id));
      return rows[0] ? rowToTx(rows[0]) : null;
    },

    async recordOutcome(id: string, outcome: OutcomeInput): Promise<Transaction> {
      const patch: Record<string, unknown> = {
        status: outcome.status,
        completedAt: sql`CURRENT_TIMESTAMP`,
      };
      if (outcome.status === 'failed') {
        patch.failureReasonCode = outcome.failureReasonCode;
        patch.failureReasonText = outcome.failureReasonText;
      }
      await db.update(transactions).set(patch).where(eq(transactions.id, id));
      const rows = await db.select().from(transactions).where(eq(transactions.id, id));
      return rowToTx(rows[0]);
    },

    async list(
      filter: { network?: NetworkProvider; status?: TransactionStatus } = {},
    ): Promise<Transaction[]> {
      const clauses = [];
      if (filter.network) clauses.push(eq(transactions.network, filter.network));
      if (filter.status) clauses.push(eq(transactions.status, filter.status));
      const where = clauses.length ? and(...clauses) : undefined;
      const rows = where
        ? await db.select().from(transactions).where(where).orderBy(desc(transactions.createdAt))
        : await db.select().from(transactions).orderBy(desc(transactions.createdAt));
      return rows.map(rowToTx);
    },

    async listRecentPending(maxAgeMs: number): Promise<Transaction[]> {
      const rows = await db
        .select()
        .from(transactions)
        .where(eq(transactions.status, 'pending'))
        .orderBy(desc(transactions.createdAt));
      const cutoff = Date.now() - maxAgeMs;
      return rows
        .map(rowToTx)
        .filter((t: Transaction) => new Date(t.createdAt).getTime() >= cutoff);
    },
  };
}

export type TransactionsRepo = ReturnType<typeof makeTransactionsRepo>;
