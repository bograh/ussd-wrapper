import * as SQLite from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb() {
  if (_db) return _db;
  const sqlite = SQLite.openDatabaseSync('momohub.db');
  _db = drizzle(sqlite, { schema });
  return _db;
}

export async function runInitialMigration(): Promise<void> {
  const sqlite = SQLite.openDatabaseSync('momohub.db');
  const row = await sqlite.getFirstAsync<{ name: string } | null>(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='wallets'",
  );
  if (row) return;

  const sql = `
    CREATE TABLE wallets (
      id TEXT PRIMARY KEY,
      network TEXT NOT NULL CHECK(network IN ('mtn', 'telecel')),
      msisdn TEXT NOT NULL,
      display_name TEXT,
      manual_balance_pesewas INTEGER,
      manual_balance_updated_at TEXT,
      created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
      updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
    );
    CREATE UNIQUE INDEX idx_wallets_network_msisdn ON wallets(network, msisdn);
    CREATE TABLE transactions (
      id TEXT PRIMARY KEY,
      client_ref TEXT NOT NULL UNIQUE,
      network TEXT NOT NULL CHECK(network IN ('mtn', 'telecel')),
      source_wallet_id TEXT NOT NULL,
      flow_id TEXT NOT NULL,
      recipient_msisdn TEXT NOT NULL,
      recipient_name TEXT,
      amount_pesewas INTEGER NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending', 'success', 'failed', 'cancelled')),
      ussd_code_dialed TEXT NOT NULL,
      failure_reason_code TEXT,
      failure_reason_text TEXT,
      created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
      completed_at TEXT,
      FOREIGN KEY (source_wallet_id) REFERENCES wallets(id)
    );
    CREATE INDEX idx_tx_status_created ON transactions(status, created_at);
    CREATE INDEX idx_tx_network_created ON transactions(network, created_at);
    CREATE TABLE ussd_sessions (
      id TEXT PRIMARY KEY,
      transaction_id TEXT NOT NULL,
      started_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
      ended_at TEXT,
      outcome TEXT NOT NULL CHECK(outcome IN ('success', 'failed', 'cancelled', 'unknown')),
      FOREIGN KEY (transaction_id) REFERENCES transactions(id)
    );
    CREATE TABLE settings (
      id INTEGER PRIMARY KEY,
      biometric_lock INTEGER NOT NULL DEFAULT 0,
      default_network TEXT CHECK(default_network IN ('mtn', 'telecel')),
      updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
    );
    INSERT INTO settings (id, biometric_lock) VALUES (1, 0);
  `;
  await sqlite.execAsync(sql);
}
