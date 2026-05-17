import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from '@/db/schema';

export function makeTestDb() {
  const sqlite = new Database(':memory:');
  const ddl = `
    CREATE TABLE wallets (
      id TEXT PRIMARY KEY,
      network TEXT NOT NULL,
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
      network TEXT NOT NULL,
      source_wallet_id TEXT NOT NULL,
      flow_id TEXT NOT NULL,
      recipient_msisdn TEXT NOT NULL,
      recipient_name TEXT,
      amount_pesewas INTEGER NOT NULL,
      status TEXT NOT NULL,
      ussd_code_dialed TEXT NOT NULL,
      failure_reason_code TEXT,
      failure_reason_text TEXT,
      created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
      completed_at TEXT
    );
    CREATE TABLE ussd_sessions (
      id TEXT PRIMARY KEY,
      transaction_id TEXT NOT NULL,
      started_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
      ended_at TEXT,
      outcome TEXT NOT NULL
    );
    CREATE TABLE settings (
      id INTEGER PRIMARY KEY,
      biometric_lock INTEGER NOT NULL DEFAULT 0,
      default_network TEXT,
      updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
    );
    INSERT INTO settings (id, biometric_lock) VALUES (1, 0);
  `;
  sqlite.exec(ddl);
  return drizzle(sqlite, { schema });
}

export type TestDb = ReturnType<typeof makeTestDb>;
