import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const wallets = sqliteTable('wallets', {
  id: text('id').primaryKey(),
  network: text('network', { enum: ['mtn', 'telecel'] }).notNull(),
  msisdn: text('msisdn').notNull(),
  displayName: text('display_name'),
  manualBalancePesewas: integer('manual_balance_pesewas'),
  manualBalanceUpdatedAt: text('manual_balance_updated_at'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
});

export const transactions = sqliteTable('transactions', {
  id: text('id').primaryKey(),
  clientRef: text('client_ref').notNull().unique(),
  network: text('network', { enum: ['mtn', 'telecel'] }).notNull(),
  sourceWalletId: text('source_wallet_id').notNull(),
  flowId: text('flow_id').notNull(),
  recipientMsisdn: text('recipient_msisdn').notNull(),
  recipientName: text('recipient_name'),
  amountPesewas: integer('amount_pesewas').notNull(),
  status: text('status', { enum: ['pending', 'success', 'failed', 'cancelled'] }).notNull(),
  ussdCodeDialed: text('ussd_code_dialed').notNull(),
  failureReasonCode: text('failure_reason_code'),
  failureReasonText: text('failure_reason_text'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  completedAt: text('completed_at'),
});

export const ussdSessions = sqliteTable('ussd_sessions', {
  id: text('id').primaryKey(),
  transactionId: text('transaction_id').notNull(),
  startedAt: text('started_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  endedAt: text('ended_at'),
  outcome: text('outcome', { enum: ['success', 'failed', 'cancelled', 'unknown'] }).notNull(),
});

export const settings = sqliteTable('settings', {
  id: integer('id').primaryKey(),
  biometricLock: integer('biometric_lock', { mode: 'boolean' }).notNull().default(false),
  defaultNetwork: text('default_network', { enum: ['mtn', 'telecel'] }),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
});
