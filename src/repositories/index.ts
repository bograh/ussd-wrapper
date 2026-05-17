import { getDb } from '@/db/client';
import { makeWalletsRepo } from './wallets.repo';
import { makeTransactionsRepo } from './transactions.repo';
import { makeUssdSessionsRepo } from './ussd-sessions.repo';
import { makeSettingsRepo } from './settings.repo';

let _repos: ReturnType<typeof buildRepos> | null = null;

function buildRepos() {
  const db = getDb();
  return {
    wallets: makeWalletsRepo(db),
    transactions: makeTransactionsRepo(db),
    sessions: makeUssdSessionsRepo(db),
    settings: makeSettingsRepo(db),
  };
}

export function repos() {
  if (!_repos) _repos = buildRepos();
  return _repos;
}

export type Repos = ReturnType<typeof repos>;
