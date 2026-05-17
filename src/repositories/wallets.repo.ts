import { eq, sql } from 'drizzle-orm';
import { wallets } from '@/db/schema';
import type { Wallet } from '@/domain/wallet';
import type { NetworkProvider } from '@/domain/network';

type Db = any;

function genId(): string {
  return 'w_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function rowToWallet(r: any): Wallet {
  return {
    id: r.id,
    network: r.network,
    msisdn: r.msisdn,
    displayName: r.displayName ?? r.display_name ?? null,
    manualBalancePesewas: r.manualBalancePesewas ?? r.manual_balance_pesewas ?? null,
    manualBalanceUpdatedAt: r.manualBalanceUpdatedAt ?? r.manual_balance_updated_at ?? null,
    createdAt: r.createdAt ?? r.created_at,
    updatedAt: r.updatedAt ?? r.updated_at,
  };
}

export function makeWalletsRepo(db: Db) {
  return {
    async upsert(input: {
      network: NetworkProvider;
      msisdn: string;
      displayName: string | null;
    }): Promise<Wallet> {
      const existing = await db
        .select()
        .from(wallets)
        .where(eq(wallets.network, input.network))
        .limit(1);
      if (existing[0]) {
        await db
          .update(wallets)
          .set({
            msisdn: input.msisdn,
            displayName: input.displayName,
            updatedAt: sql`CURRENT_TIMESTAMP`,
          })
          .where(eq(wallets.id, existing[0].id));
        const refreshed = await db.select().from(wallets).where(eq(wallets.id, existing[0].id));
        return rowToWallet(refreshed[0]);
      }
      const id = genId();
      await db.insert(wallets).values({
        id,
        network: input.network,
        msisdn: input.msisdn,
        displayName: input.displayName,
      });
      const inserted = await db.select().from(wallets).where(eq(wallets.id, id));
      return rowToWallet(inserted[0]);
    },

    async findById(id: string): Promise<Wallet | null> {
      const rows = await db.select().from(wallets).where(eq(wallets.id, id));
      return rows[0] ? rowToWallet(rows[0]) : null;
    },

    async findByNetwork(network: NetworkProvider): Promise<Wallet | null> {
      const rows = await db.select().from(wallets).where(eq(wallets.network, network)).limit(1);
      return rows[0] ? rowToWallet(rows[0]) : null;
    },

    async list(): Promise<Wallet[]> {
      const rows = await db.select().from(wallets);
      return rows.map(rowToWallet);
    },

    async setManualBalance(id: string, pesewas: number): Promise<Wallet> {
      await db
        .update(wallets)
        .set({
          manualBalancePesewas: pesewas,
          manualBalanceUpdatedAt: sql`CURRENT_TIMESTAMP`,
          updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(wallets.id, id));
      const rows = await db.select().from(wallets).where(eq(wallets.id, id));
      return rowToWallet(rows[0]);
    },

    async remove(id: string): Promise<void> {
      await db.delete(wallets).where(eq(wallets.id, id));
    },
  };
}

export type WalletsRepo = ReturnType<typeof makeWalletsRepo>;
