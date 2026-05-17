import { eq, sql } from 'drizzle-orm';
import { settings } from '@/db/schema';
import type { NetworkProvider } from '@/domain/network';

export type AppSettings = {
  biometricLock: boolean;
  defaultNetwork: NetworkProvider | null;
};

type Db = any;

function rowToSettings(r: any): AppSettings {
  return {
    biometricLock: Boolean(r.biometricLock ?? r.biometric_lock),
    defaultNetwork: (r.defaultNetwork ?? r.default_network ?? null) as NetworkProvider | null,
  };
}

export function makeSettingsRepo(db: Db) {
  return {
    async get(): Promise<AppSettings> {
      const rows = await db.select().from(settings).where(eq(settings.id, 1));
      if (!rows[0]) {
        await db.insert(settings).values({ id: 1, biometricLock: false });
        return { biometricLock: false, defaultNetwork: null };
      }
      return rowToSettings(rows[0]);
    },
    async update(patch: Partial<AppSettings>): Promise<AppSettings> {
      const current = await this.get();
      const next = { ...current, ...patch };
      await db
        .update(settings)
        .set({
          biometricLock: next.biometricLock,
          defaultNetwork: next.defaultNetwork,
          updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(settings.id, 1));
      return next;
    },
  };
}

export type SettingsRepo = ReturnType<typeof makeSettingsRepo>;
