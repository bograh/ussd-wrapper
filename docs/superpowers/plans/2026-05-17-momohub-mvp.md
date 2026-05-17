# MoMoHub MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship an Android-first MoMoHub MVP that lets a user send money via MTN MoMo or Telecel Cash USSD — app pre-fills every step up to the PIN, dials via a custom native module, logs the transaction, and surfaces history. iOS gets a read-only shell with Send Money gated off.

**Architecture:** Expo Router + React Native (SDK 55) + NativeWind v4 UI on top of a layered domain (pure types → flow engine → repositories backed by `expo-sqlite` + Drizzle → Zustand/TanStack Query). A local Expo Module (`modules/ussd-dialer`) wraps `Intent.ACTION_CALL` on Android; iOS gets a stub. Spec lives at `docs/superpowers/specs/2026-05-17-momohub-mvp-design.md`.

**Tech Stack:** Expo SDK 55 (Dev Client + EAS), React Native 0.83, React 19, TypeScript, NativeWind v4, Zustand, TanStack Query v5, `expo-sqlite`, Drizzle ORM, `expo-local-authentication`, `expo-secure-store`, vitest, custom Expo Module (Kotlin + Swift stub).

**Reading order:** Before implementing each task that uses a non-trivial Expo API, fetch `https://docs.expo.dev/versions/v55.0.0/sdk/<package>/` and verify the API surface matches what this plan assumes. SDK 55 is recent; APIs may have shifted.

---

## File map (created/modified)

```
package.json                              modify
app.json                                  modify (android.permissions, plugins)
babel.config.js                           create
metro.config.js                           create
tailwind.config.js                        create
nativewind-env.d.ts                       create
vitest.config.ts                          create
drizzle.config.ts                         create
tsconfig.json                             modify (paths)

src/global.css                            modify (Tailwind directives)
src/constants/theme.ts                    modify
src/constants/networks.ts                 create
src/i18n/en.ts                            create

src/domain/network.ts                     create
src/domain/wallet.ts                      create
src/domain/transaction.ts                 create
src/domain/ussd-flow.ts                   create
src/domain/ussd-session.ts                create

src/flow-engine/validators.ts             create
src/flow-engine/build-ussd-code.ts        create
src/flow-engine/registry.ts               create
src/flow-engine/__tests__/*               create

src/carriers/mtn.flows.ts                 create
src/carriers/telecel.flows.ts             create

src/db/client.ts                          create
src/db/schema.ts                          create
src/db/migrations/0000_initial.sql        create

src/repositories/wallets.repo.ts          create
src/repositories/transactions.repo.ts     create
src/repositories/ussd-sessions.repo.ts    create
src/repositories/settings.repo.ts         create
src/repositories/__tests__/*              create

src/stores/session.store.ts               create
src/stores/onboarding.store.ts            create
src/stores/query-client.ts                create

src/features/send-money/orchestrator.ts   create
src/features/send-money/send-money-gate.tsx  create
src/features/app-lock/use-app-lock.ts     create
src/features/onboarding/use-onboarding-status.ts  create

src/components/wallet-card.tsx            create
src/components/quick-action-tile.tsx      create
src/components/transaction-row.tsx        create
src/components/network-pill.tsx           create
src/components/balance-edit-sheet.tsx     create
src/components/outcome-picker.tsx         create
src/components/coming-soon-screen.tsx     create
src/components/animated-icon.tsx          modify (restyle for MoMoHub)
src/components/themed-text.tsx            keep
src/components/themed-view.tsx            keep

src/app/_layout.tsx                       modify (providers, router structure)
src/app/index.tsx                         delete (replaced by tabs/onboarding)
src/app/explore.tsx                       delete
src/app/(onboarding)/_layout.tsx          create
src/app/(onboarding)/index.tsx            create (network select)
src/app/(onboarding)/msisdn.tsx           create
src/app/(onboarding)/biometric.tsx        create
src/app/(tabs)/_layout.tsx                create
src/app/(tabs)/index.tsx                  create (Dashboard)
src/app/(tabs)/services.tsx               create
src/app/(tabs)/history.tsx                create
src/app/(tabs)/settings.tsx               create
src/app/send-money/_layout.tsx            create
src/app/send-money/index.tsx              create (network select)
src/app/send-money/recipient.tsx          create
src/app/send-money/review.tsx             create
src/app/ussd-session/[id].tsx             create
src/app/ios-unsupported.tsx               create

modules/ussd-dialer/expo-module.config.json   create
modules/ussd-dialer/android/build.gradle      create
modules/ussd-dialer/android/src/main/AndroidManifest.xml  create
modules/ussd-dialer/android/src/main/java/expo/modules/ussddialer/UssdDialerModule.kt  create
modules/ussd-dialer/ios/UssdDialerModule.swift  create
modules/ussd-dialer/ios/UssdDialer.podspec      create
modules/ussd-dialer/src/index.ts              create
modules/ussd-dialer/src/UssdDialer.types.ts   create
modules/ussd-dialer/src/UssdDialerModule.ts   create
modules/ussd-dialer/package.json              create
modules/ussd-dialer/tsconfig.json             create

docs/manual-test-checklist.md             create
```

---

## Conventions used across all tasks

- **Commit cadence:** every task ends with a commit. Commit messages use Conventional Commits (`feat:`, `chore:`, `test:`, `docs:`, `refactor:`, `fix:`).
- **TDD:** for pure code (validators, build-ussd-code, repositories) — failing test first, then implementation. For UI screens, snapshot/render tests are skipped in favor of the manual test checklist.
- **Paths:** `@/*` resolves to `src/*` via `tsconfig.json` paths.
- **Money units:** stored & passed as integer `pesewas` everywhere except UI display. 1 GHS = 100 pesewas.
- **MSISDN:** stored & passed as E.164 string `"233244XXXXXX"`. Input accepts `0244…` and `+233244…` forms.
- **Code style:** no comments unless a constraint is non-obvious (see project CLAUDE.md).

---

## Task 1: Project setup — dependencies, Tailwind, vitest, TypeScript paths

**Files:**
- Modify: `package.json`
- Create: `babel.config.js`
- Create: `metro.config.js`
- Create: `tailwind.config.js`
- Create: `nativewind-env.d.ts`
- Create: `vitest.config.ts`
- Modify: `tsconfig.json`
- Modify: `src/global.css`

- [ ] **Step 1: Fetch SDK 55 NativeWind setup docs**

Run: WebFetch `https://www.nativewind.dev/v4/getting-started/expo` and verify the steps below still match. If they diverge, follow the docs.

- [ ] **Step 2: Install runtime dependencies**

```bash
pnpm add nativewind@^4 tailwindcss@^3.4 react-native-reanimated@~4.2.1 \
  zustand@^5 @tanstack/react-query@^5 \
  drizzle-orm@^0.36 expo-sqlite@~55 \
  expo-local-authentication@~17 expo-secure-store@~15 \
  expo-build-properties@~1 expo-intent-launcher@~13 \
  react-native-mmkv@^3
```

> Versions are starting points — pin to whatever SDK 55 compatibility matrix says when `pnpm` resolves them. SDK 55 compatibility: prefer `~55.x` exactly for `expo-*` packages.

- [ ] **Step 3: Install dev dependencies**

```bash
pnpm add -D drizzle-kit@^0.28 vitest@^2 @vitest/expect@^2 \
  @testing-library/react-native@^13 @types/node@^22 \
  better-sqlite3@^11 prettier@^3
```

- [ ] **Step 4: Create `babel.config.js`**

```js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};
```

- [ ] **Step 5: Create `metro.config.js`**

```js
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
module.exports = withNativeWind(config, { input: './src/global.css' });
```

- [ ] **Step 6: Create `tailwind.config.js`**

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        mtn: { DEFAULT: '#FFCC00', ink: '#1A1A1A' },
        telecel: { DEFAULT: '#E60000', ink: '#FFFFFF' },
        canvas: { DEFAULT: '#FFFFFF', muted: '#F5F5F7' },
        ink: { DEFAULT: '#1A1A1A', soft: '#6B6B70' },
        line: '#E5E5EA',
        success: '#0E7C3A',
        danger: '#C0392B',
      },
      fontFamily: {
        sans: ['System'],
      },
    },
  },
  plugins: [],
};
```

- [ ] **Step 7: Create `nativewind-env.d.ts`**

```ts
/// <reference types="nativewind/types" />
```

- [ ] **Step 8: Modify `src/global.css`**

Replace the entire file contents with:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 9: Modify `tsconfig.json` — add path mappings**

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@modules/*": ["modules/*"]
    },
    "types": ["nativewind/types"]
  },
  "include": [
    "**/*.ts",
    "**/*.tsx",
    ".expo/types/**/*.ts",
    "expo-env.d.ts",
    "nativewind-env.d.ts"
  ]
}
```

- [ ] **Step 10: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['src/**/__tests__/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});
```

- [ ] **Step 11: Add scripts to `package.json`**

In the `scripts` block add:

```json
"test": "vitest run",
"test:watch": "vitest",
"typecheck": "tsc --noEmit"
```

- [ ] **Step 12: Sanity check — typecheck passes**

Run: `pnpm typecheck`
Expected: zero errors. (Existing source files compile.)

- [ ] **Step 13: Commit**

```bash
git add package.json pnpm-lock.yaml babel.config.js metro.config.js \
  tailwind.config.js nativewind-env.d.ts vitest.config.ts \
  tsconfig.json src/global.css
git commit -m "chore: set up NativeWind v4, vitest, Drizzle, TS path aliases"
```

---

## Task 2: Theme tokens & networks constants

**Files:**
- Modify: `src/constants/theme.ts`
- Create: `src/constants/networks.ts`

- [ ] **Step 1: Replace `src/constants/theme.ts` with brand-aligned tokens**

```ts
export const colors = {
  mtn: '#FFCC00',
  mtnInk: '#1A1A1A',
  telecel: '#E60000',
  telecelInk: '#FFFFFF',
  canvas: '#FFFFFF',
  canvasMuted: '#F5F5F7',
  ink: '#1A1A1A',
  inkSoft: '#6B6B70',
  line: '#E5E5EA',
  success: '#0E7C3A',
  danger: '#C0392B',
} as const;

export const radii = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
```

- [ ] **Step 2: Create `src/constants/networks.ts`**

```ts
import type { NetworkProvider } from '@/domain/network';

export type NetworkMeta = {
  id: NetworkProvider;
  label: string;
  shortLabel: string;
  baseColor: string;
  inkColor: string;
  baseCode: string;
};

export const NETWORKS: Record<NetworkProvider, NetworkMeta> = {
  mtn: {
    id: 'mtn',
    label: 'MTN MoMo',
    shortLabel: 'MTN',
    baseColor: '#FFCC00',
    inkColor: '#1A1A1A',
    baseCode: '*170#',
  },
  telecel: {
    id: 'telecel',
    label: 'Telecel Cash',
    shortLabel: 'Telecel',
    baseColor: '#E60000',
    inkColor: '#FFFFFF',
    baseCode: '*110#',
  },
};

export const NETWORK_IDS = ['mtn', 'telecel'] as const satisfies readonly NetworkProvider[];
```

- [ ] **Step 3: Commit**

```bash
git add src/constants/
git commit -m "feat(theme): add brand tokens and network metadata"
```

---

## Task 3: Domain types (pure TS, no runtime deps)

**Files:**
- Create: `src/domain/network.ts`
- Create: `src/domain/wallet.ts`
- Create: `src/domain/transaction.ts`
- Create: `src/domain/ussd-flow.ts`
- Create: `src/domain/ussd-session.ts`

- [ ] **Step 1: Create `src/domain/network.ts`**

```ts
export type NetworkProvider = 'mtn' | 'telecel';
```

- [ ] **Step 2: Create `src/domain/wallet.ts`**

```ts
import type { NetworkProvider } from './network';

export type Wallet = {
  id: string;
  network: NetworkProvider;
  msisdn: string;
  displayName: string | null;
  manualBalancePesewas: number | null;
  manualBalanceUpdatedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
```

- [ ] **Step 3: Create `src/domain/transaction.ts`**

```ts
import type { NetworkProvider } from './network';

export type TransactionStatus = 'pending' | 'success' | 'failed' | 'cancelled';

export type FailureReasonCode =
  | 'network-busy'
  | 'wrong-pin'
  | 'insufficient-balance'
  | 'permission-denied'
  | 'chained-not-supported'
  | 'other';

export type Transaction = {
  id: string;
  clientRef: string;
  network: NetworkProvider;
  sourceWalletId: string;
  flowId: string;
  recipientMsisdn: string;
  recipientName: string | null;
  amountPesewas: number;
  status: TransactionStatus;
  ussdCodeDialed: string;
  failureReasonCode: FailureReasonCode | null;
  failureReasonText: string | null;
  createdAt: string;
  completedAt: string | null;
};
```

- [ ] **Step 4: Create `src/domain/ussd-flow.ts`**

```ts
import type { NetworkProvider } from './network';

export type UssdStepKind = 'menu' | 'input';

export type ValidatorId = 'msisdn-gh' | 'amount-pesewas' | 'reference';

export type UssdStep =
  | { kind: 'menu'; value: string }
  | { kind: 'input'; token: string; validator: ValidatorId; optional?: boolean };

export type FlowTerminator = 'pin-prompt' | 'none';

export type UssdFlow = {
  id: string;
  network: NetworkProvider;
  label: string;
  baseCode: string;
  steps: UssdStep[];
  terminator: FlowTerminator;
};

export type FlowInputs = Record<string, string | number | undefined>;
```

- [ ] **Step 5: Create `src/domain/ussd-session.ts`**

```ts
export type SessionOutcome = 'success' | 'failed' | 'cancelled' | 'unknown';

export type UssdSession = {
  id: string;
  transactionId: string;
  startedAt: string;
  endedAt: string | null;
  outcome: SessionOutcome;
};
```

- [ ] **Step 6: Verify types compile**

Run: `pnpm typecheck`
Expected: zero errors.

- [ ] **Step 7: Commit**

```bash
git add src/domain/
git commit -m "feat(domain): add pure types for wallet, transaction, flow, session"
```

---

## Task 4: Validators (TDD — these are the foundation of every flow)

**Files:**
- Create: `src/flow-engine/validators.ts`
- Create: `src/flow-engine/__tests__/validators.test.ts`

- [ ] **Step 1: Write failing tests for the MSISDN validator**

Create `src/flow-engine/__tests__/validators.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { validateMsisdnGh, validateAmountPesewas, validateReference, normalizeMsisdnGh } from '@/flow-engine/validators';

describe('validateMsisdnGh', () => {
  it('accepts 0244XXXXXXX format', () => {
    expect(validateMsisdnGh('0244123456')).toEqual({ ok: true });
  });
  it('accepts 233244XXXXXXX format', () => {
    expect(validateMsisdnGh('233244123456')).toEqual({ ok: true });
  });
  it('accepts +233244XXXXXXX format', () => {
    expect(validateMsisdnGh('+233244123456')).toEqual({ ok: true });
  });
  it('rejects empty', () => {
    expect(validateMsisdnGh('').ok).toBe(false);
  });
  it('rejects short numbers', () => {
    expect(validateMsisdnGh('0244').ok).toBe(false);
  });
  it('rejects non-digits', () => {
    expect(validateMsisdnGh('0244abc1234').ok).toBe(false);
  });
  it('rejects foreign prefix', () => {
    expect(validateMsisdnGh('+1234567890').ok).toBe(false);
  });
});

describe('normalizeMsisdnGh', () => {
  it('normalizes 0244… → 233244…', () => {
    expect(normalizeMsisdnGh('0244123456')).toBe('233244123456');
  });
  it('normalizes +233244… → 233244…', () => {
    expect(normalizeMsisdnGh('+233244123456')).toBe('233244123456');
  });
  it('passes 233244… through unchanged', () => {
    expect(normalizeMsisdnGh('233244123456')).toBe('233244123456');
  });
  it('returns null for invalid', () => {
    expect(normalizeMsisdnGh('abc')).toBeNull();
  });
});

describe('validateAmountPesewas', () => {
  it('accepts 1', () => { expect(validateAmountPesewas(1).ok).toBe(true); });
  it('accepts 100000000', () => { expect(validateAmountPesewas(100000000).ok).toBe(true); });
  it('rejects 0', () => { expect(validateAmountPesewas(0).ok).toBe(false); });
  it('rejects negative', () => { expect(validateAmountPesewas(-1).ok).toBe(false); });
  it('rejects non-integer', () => { expect(validateAmountPesewas(1.5).ok).toBe(false); });
  it('rejects NaN', () => { expect(validateAmountPesewas(NaN).ok).toBe(false); });
});

describe('validateReference', () => {
  it('accepts empty (optional)', () => { expect(validateReference('').ok).toBe(true); });
  it('accepts alphanumeric up to 20 chars', () => { expect(validateReference('rent-may').ok).toBe(true); });
  it('rejects > 20 chars', () => { expect(validateReference('x'.repeat(21)).ok).toBe(false); });
  it('rejects USSD-significant chars', () => {
    expect(validateReference('a*b').ok).toBe(false);
    expect(validateReference('a#b').ok).toBe(false);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test -- src/flow-engine/__tests__/validators.test.ts`
Expected: all tests fail with "Cannot find module" or undefined imports.

- [ ] **Step 3: Implement `src/flow-engine/validators.ts`**

```ts
export type ValidationResult = { ok: true } | { ok: false; reason: string };

const MSISDN_GH_RE = /^(?:0|233|\+233)(20|23|24|25|26|27|28|29|30|50|54|55|56|57|59)\d{7}$/;

export function validateMsisdnGh(input: string): ValidationResult {
  if (!input) return { ok: false, reason: 'empty' };
  return MSISDN_GH_RE.test(input.trim())
    ? { ok: true }
    : { ok: false, reason: 'invalid-msisdn' };
}

export function normalizeMsisdnGh(input: string): string | null {
  if (validateMsisdnGh(input).ok === false) return null;
  const trimmed = input.trim();
  if (trimmed.startsWith('+233')) return trimmed.slice(1);
  if (trimmed.startsWith('233')) return trimmed;
  if (trimmed.startsWith('0')) return '233' + trimmed.slice(1);
  return null;
}

export function validateAmountPesewas(value: number): ValidationResult {
  if (!Number.isFinite(value)) return { ok: false, reason: 'not-finite' };
  if (!Number.isInteger(value)) return { ok: false, reason: 'not-integer' };
  if (value < 1) return { ok: false, reason: 'too-small' };
  if (value > 100_000_000) return { ok: false, reason: 'too-large' };
  return { ok: true };
}

const REF_RE = /^[A-Za-z0-9 _.-]{0,20}$/;
export function validateReference(input: string): ValidationResult {
  return REF_RE.test(input) ? { ok: true } : { ok: false, reason: 'invalid-reference' };
}
```

> Note: the MSISDN prefix list covers MTN (24/54/55/59), Telecel (20/50/57), and AT/airteltigo (26/27/56/57) ranges. If a prefix is missing, add it here.

- [ ] **Step 4: Run tests, verify all pass**

Run: `pnpm test -- src/flow-engine/__tests__/validators.test.ts`
Expected: all green.

- [ ] **Step 5: Commit**

```bash
git add src/flow-engine/
git commit -m "feat(flow-engine): add MSISDN, amount, reference validators with tests"
```

---

## Task 5: `buildUssdCode` (TDD — turns a flow + inputs into an encoded USSD string)

**Files:**
- Create: `src/flow-engine/build-ussd-code.ts`
- Create: `src/flow-engine/__tests__/build-ussd-code.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `src/flow-engine/__tests__/build-ussd-code.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { buildUssdCode } from '@/flow-engine/build-ussd-code';
import type { UssdFlow } from '@/domain/ussd-flow';

const MTN_SEND: UssdFlow = {
  id: 'mtn.send-to-momo-user',
  network: 'mtn',
  label: 'Send to MoMo User',
  baseCode: '*170',
  steps: [
    { kind: 'menu', value: '1' },
    { kind: 'menu', value: '1' },
    { kind: 'input', token: 'recipient_msisdn', validator: 'msisdn-gh' },
    { kind: 'input', token: 'amount_pesewas', validator: 'amount-pesewas' },
    { kind: 'input', token: 'reference', validator: 'reference', optional: true },
  ],
  terminator: 'pin-prompt',
};

describe('buildUssdCode', () => {
  it('builds chained code from menus and inputs', () => {
    const result = buildUssdCode(MTN_SEND, {
      recipient_msisdn: '233244123456',
      amount_pesewas: 5000,
      reference: 'rent',
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.raw).toBe('*170*1*1*233244123456*5000*rent#');
    expect(result.encoded).toBe('*170*1*1*233244123456*5000*rent%23');
  });

  it('converts amount to whole-cedi format expected by MTN (pesewas → cedi)', () => {
    // 5000 pesewas = 50 cedis. MTN expects whole cedi amounts: '50'.
    const result = buildUssdCode(MTN_SEND, {
      recipient_msisdn: '233244123456',
      amount_pesewas: 5000,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.raw).toContain('*50*');
  });

  it('rejects fractional cedi amounts (USSD has no decimal support)', () => {
    const result = buildUssdCode(MTN_SEND, {
      recipient_msisdn: '233244123456',
      amount_pesewas: 5050, // 50.50 GHS
    });
    expect(result.ok).toBe(false);
  });

  it('skips optional input when missing', () => {
    const result = buildUssdCode(MTN_SEND, {
      recipient_msisdn: '233244123456',
      amount_pesewas: 5000,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.raw).toBe('*170*1*1*233244123456*50#');
  });

  it('fails when a required input is missing', () => {
    const result = buildUssdCode(MTN_SEND, { recipient_msisdn: '233244123456' });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toContain('amount_pesewas');
  });

  it('fails when a required input is invalid', () => {
    const result = buildUssdCode(MTN_SEND, {
      recipient_msisdn: 'not-a-number',
      amount_pesewas: 5000,
    });
    expect(result.ok).toBe(false);
  });
});
```

- [ ] **Step 2: Run, verify fail**

Run: `pnpm test -- src/flow-engine/__tests__/build-ussd-code.test.ts`
Expected: tests fail (module not found).

- [ ] **Step 3: Implement `src/flow-engine/build-ussd-code.ts`**

```ts
import type { UssdFlow, UssdStep, FlowInputs, ValidatorId } from '@/domain/ussd-flow';
import { validateMsisdnGh, validateAmountPesewas, validateReference, normalizeMsisdnGh } from './validators';

export type BuildResult =
  | { ok: true; raw: string; encoded: string }
  | { ok: false; reason: string };

function validate(token: string, value: string | number, validator: ValidatorId): { ok: true; rendered: string } | { ok: false; reason: string } {
  switch (validator) {
    case 'msisdn-gh': {
      const v = String(value);
      const r = validateMsisdnGh(v);
      if (!r.ok) return { ok: false, reason: `${token}: ${r.reason}` };
      const norm = normalizeMsisdnGh(v);
      if (!norm) return { ok: false, reason: `${token}: normalize-failed` };
      return { ok: true, rendered: norm };
    }
    case 'amount-pesewas': {
      const n = typeof value === 'number' ? value : Number(value);
      const r = validateAmountPesewas(n);
      if (!r.ok) return { ok: false, reason: `${token}: ${r.reason}` };
      if (n % 100 !== 0) return { ok: false, reason: `${token}: fractional-cedi-not-supported` };
      return { ok: true, rendered: String(n / 100) };
    }
    case 'reference': {
      const v = String(value);
      const r = validateReference(v);
      if (!r.ok) return { ok: false, reason: `${token}: ${r.reason}` };
      return { ok: true, rendered: v };
    }
  }
}

export function buildUssdCode(flow: UssdFlow, inputs: FlowInputs): BuildResult {
  const segments: string[] = [];
  const base = flow.baseCode.replace(/^\*/, '').replace(/#$/, '');
  segments.push(base);

  for (const step of flow.steps) {
    const s = renderStep(step, inputs);
    if (!s.ok) return { ok: false, reason: s.reason };
    if (s.skip) continue;
    segments.push(s.rendered);
  }

  const raw = '*' + segments.join('*') + '#';
  const encoded = raw.replace(/#/g, '%23');
  return { ok: true, raw, encoded };
}

function renderStep(
  step: UssdStep,
  inputs: FlowInputs,
): { ok: true; rendered: string; skip?: false } | { ok: true; skip: true; rendered?: undefined } | { ok: false; reason: string } {
  if (step.kind === 'menu') return { ok: true, rendered: step.value };
  const raw = inputs[step.token];
  const isMissing = raw === undefined || raw === null || raw === '';
  if (isMissing) {
    if (step.optional) return { ok: true, skip: true };
    return { ok: false, reason: `missing input: ${step.token}` };
  }
  const v = validate(step.token, raw, step.validator);
  if (!v.ok) return v;
  return { ok: true, rendered: v.rendered };
}
```

- [ ] **Step 4: Run tests, verify all pass**

Run: `pnpm test -- src/flow-engine/__tests__/build-ussd-code.test.ts`
Expected: all green.

- [ ] **Step 5: Commit**

```bash
git add src/flow-engine/build-ussd-code.ts src/flow-engine/__tests__/build-ussd-code.test.ts
git commit -m "feat(flow-engine): add buildUssdCode with TDD coverage"
```

---

## Task 6: Carrier flow configs + registry

**Files:**
- Create: `src/carriers/mtn.flows.ts`
- Create: `src/carriers/telecel.flows.ts`
- Create: `src/flow-engine/registry.ts`
- Create: `src/flow-engine/__tests__/registry.test.ts`

- [ ] **Step 1: Create `src/carriers/mtn.flows.ts`**

```ts
import type { UssdFlow } from '@/domain/ussd-flow';

export const MTN_SEND_TO_MOMO_USER: UssdFlow = {
  id: 'mtn.send-to-momo-user',
  network: 'mtn',
  label: 'Send to MoMo User',
  baseCode: '*170',
  steps: [
    { kind: 'menu', value: '1' },
    { kind: 'menu', value: '1' },
    { kind: 'input', token: 'recipient_msisdn', validator: 'msisdn-gh' },
    { kind: 'input', token: 'amount_pesewas', validator: 'amount-pesewas' },
    { kind: 'input', token: 'reference', validator: 'reference', optional: true },
  ],
  terminator: 'pin-prompt',
};

export const MTN_FLOWS = [MTN_SEND_TO_MOMO_USER];
```

- [ ] **Step 2: Create `src/carriers/telecel.flows.ts`**

```ts
import type { UssdFlow } from '@/domain/ussd-flow';

export const TELECEL_SEND_TO_TELECEL_USER: UssdFlow = {
  id: 'telecel.send-to-telecel-user',
  network: 'telecel',
  label: 'Send to Telecel Cash User',
  baseCode: '*110',
  steps: [
    { kind: 'menu', value: '1' },
    { kind: 'menu', value: '1' },
    { kind: 'input', token: 'recipient_msisdn', validator: 'msisdn-gh' },
    { kind: 'input', token: 'amount_pesewas', validator: 'amount-pesewas' },
    { kind: 'input', token: 'reference', validator: 'reference', optional: true },
  ],
  terminator: 'pin-prompt',
};

export const TELECEL_FLOWS = [TELECEL_SEND_TO_TELECEL_USER];
```

> **Note for the implementer:** the Telecel Cash menu numbering above is provisional. Before shipping, verify on a real Telecel SIM (manual checklist Task 35). If menu paths differ, only the `steps` array changes; the engine and UI need no edits.

- [ ] **Step 3: Create `src/flow-engine/registry.ts`**

```ts
import type { UssdFlow } from '@/domain/ussd-flow';
import type { NetworkProvider } from '@/domain/network';
import { MTN_FLOWS } from '@/carriers/mtn.flows';
import { TELECEL_FLOWS } from '@/carriers/telecel.flows';

const ALL_FLOWS: readonly UssdFlow[] = [...MTN_FLOWS, ...TELECEL_FLOWS];

export function getFlowById(id: string): UssdFlow | undefined {
  return ALL_FLOWS.find((f) => f.id === id);
}

export function getFlowsByNetwork(network: NetworkProvider): UssdFlow[] {
  return ALL_FLOWS.filter((f) => f.network === network);
}

export function getSendMoneyFlow(network: NetworkProvider): UssdFlow {
  const id = network === 'mtn' ? 'mtn.send-to-momo-user' : 'telecel.send-to-telecel-user';
  const flow = getFlowById(id);
  if (!flow) throw new Error(`Send-money flow missing for network ${network}`);
  return flow;
}
```

- [ ] **Step 4: Write registry tests**

Create `src/flow-engine/__tests__/registry.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { getFlowById, getFlowsByNetwork, getSendMoneyFlow } from '@/flow-engine/registry';

describe('registry', () => {
  it('returns the MTN send-money flow', () => {
    expect(getSendMoneyFlow('mtn').id).toBe('mtn.send-to-momo-user');
  });
  it('returns the Telecel send-money flow', () => {
    expect(getSendMoneyFlow('telecel').id).toBe('telecel.send-to-telecel-user');
  });
  it('looks up by id', () => {
    expect(getFlowById('mtn.send-to-momo-user')).toBeDefined();
    expect(getFlowById('does-not-exist')).toBeUndefined();
  });
  it('filters by network', () => {
    expect(getFlowsByNetwork('mtn').every((f) => f.network === 'mtn')).toBe(true);
  });
});
```

- [ ] **Step 5: Run tests, verify all pass**

Run: `pnpm test`
Expected: all green.

- [ ] **Step 6: Commit**

```bash
git add src/carriers/ src/flow-engine/registry.ts src/flow-engine/__tests__/registry.test.ts
git commit -m "feat(carriers): add MTN + Telecel send-money flows and registry"
```

---

## Task 7: Drizzle schema + DB client + first migration

**Files:**
- Create: `src/db/schema.ts`
- Create: `src/db/client.ts`
- Create: `drizzle.config.ts`
- Create: `src/db/migrations/0000_initial.sql`

- [ ] **Step 1: Fetch SDK 55 + Drizzle docs**

Run: WebFetch `https://orm.drizzle.team/docs/connect-expo-sqlite` and `https://docs.expo.dev/versions/v55.0.0/sdk/sqlite/` and verify the integration steps match what's below. If divergence, follow the docs.

- [ ] **Step 2: Create `src/db/schema.ts`**

```ts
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
```

- [ ] **Step 3: Create `src/db/migrations/0000_initial.sql`**

```sql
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
```

- [ ] **Step 4: Create `drizzle.config.ts`**

```ts
import type { Config } from 'drizzle-kit';

export default {
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  dialect: 'sqlite',
} satisfies Config;
```

- [ ] **Step 5: Create `src/db/client.ts`**

```ts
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
  // SDK 55 supports execAsync for raw SQL. Apply the initial migration if the wallets table is missing.
  const row = await sqlite.getFirstAsync<{ name: string } | null>(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='wallets'",
  );
  if (row) return;

  // Inline migration. We do this rather than reading the .sql file because Metro can't bundle .sql.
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
```

- [ ] **Step 6: Typecheck**

Run: `pnpm typecheck`
Expected: zero errors.

- [ ] **Step 7: Commit**

```bash
git add src/db/ drizzle.config.ts
git commit -m "feat(db): add Drizzle schema, SQLite client, initial migration"
```

---

## Task 8: Wallets repository + tests against in-memory SQLite

**Files:**
- Create: `src/repositories/wallets.repo.ts`
- Create: `src/repositories/__tests__/wallets.repo.test.ts`
- Create: `src/repositories/__tests__/helpers/test-db.ts`

- [ ] **Step 1: Create the test DB helper**

Create `src/repositories/__tests__/helpers/test-db.ts`:

```ts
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
```

- [ ] **Step 2: Write failing tests**

Create `src/repositories/__tests__/wallets.repo.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { makeTestDb } from './helpers/test-db';
import { makeWalletsRepo } from '@/repositories/wallets.repo';

describe('walletsRepo', () => {
  it('upserts and reads a wallet', async () => {
    const db = makeTestDb();
    const repo = makeWalletsRepo(db);
    const w = await repo.upsert({ network: 'mtn', msisdn: '233244123456', displayName: 'Personal' });
    expect(w.id).toBeTruthy();
    expect(w.network).toBe('mtn');
    const found = await repo.findByNetwork('mtn');
    expect(found?.msisdn).toBe('233244123456');
  });

  it('updates manual balance with timestamp', async () => {
    const db = makeTestDb();
    const repo = makeWalletsRepo(db);
    const w = await repo.upsert({ network: 'mtn', msisdn: '233244000000', displayName: null });
    const updated = await repo.setManualBalance(w.id, 12345);
    expect(updated.manualBalancePesewas).toBe(12345);
    expect(updated.manualBalanceUpdatedAt).toBeTruthy();
  });

  it('lists all wallets', async () => {
    const db = makeTestDb();
    const repo = makeWalletsRepo(db);
    await repo.upsert({ network: 'mtn', msisdn: '233244000000', displayName: null });
    await repo.upsert({ network: 'telecel', msisdn: '233200000000', displayName: null });
    const all = await repo.list();
    expect(all).toHaveLength(2);
  });
});
```

- [ ] **Step 3: Run tests, verify they fail**

Run: `pnpm test -- src/repositories/__tests__/wallets.repo.test.ts`
Expected: tests fail.

- [ ] **Step 4: Implement `src/repositories/wallets.repo.ts`**

```ts
import { eq, sql } from 'drizzle-orm';
import { wallets } from '@/db/schema';
import type { Wallet } from '@/domain/wallet';
import type { NetworkProvider } from '@/domain/network';

type Db = {
  insert: any;
  select: any;
  update: any;
  delete: any;
};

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
    async upsert(input: { network: NetworkProvider; msisdn: string; displayName: string | null }): Promise<Wallet> {
      const existing = await db.select().from(wallets).where(eq(wallets.network, input.network)).limit(1);
      if (existing[0]) {
        await db.update(wallets)
          .set({ msisdn: input.msisdn, displayName: input.displayName, updatedAt: sql`CURRENT_TIMESTAMP` })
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
      await db.update(wallets)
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
```

- [ ] **Step 5: Run tests, all green**

Run: `pnpm test`
Expected: green.

- [ ] **Step 6: Commit**

```bash
git add src/repositories/
git commit -m "feat(repos): wallets repository with in-memory SQLite tests"
```

---

## Task 9: Transactions repository + tests

**Files:**
- Create: `src/repositories/transactions.repo.ts`
- Create: `src/repositories/__tests__/transactions.repo.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/repositories/__tests__/transactions.repo.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { makeTestDb } from './helpers/test-db';
import { makeTransactionsRepo } from '@/repositories/transactions.repo';

describe('transactionsRepo', () => {
  it('inserts a pending transaction', async () => {
    const db = makeTestDb();
    const repo = makeTransactionsRepo(db);
    const tx = await repo.insertPending({
      network: 'mtn',
      sourceWalletId: 'w1',
      flowId: 'mtn.send-to-momo-user',
      recipientMsisdn: '233244123456',
      recipientName: null,
      amountPesewas: 5000,
      ussdCodeDialed: '*170*1*1*233244123456*50#',
    });
    expect(tx.id).toBeTruthy();
    expect(tx.clientRef).toBeTruthy();
    expect(tx.status).toBe('pending');
    expect(tx.completedAt).toBeNull();
  });

  it('records a success outcome', async () => {
    const db = makeTestDb();
    const repo = makeTransactionsRepo(db);
    const tx = await repo.insertPending({
      network: 'mtn', sourceWalletId: 'w1', flowId: 'mtn.send-to-momo-user',
      recipientMsisdn: '233244123456', recipientName: null,
      amountPesewas: 5000, ussdCodeDialed: '*170*1*1*233244123456*50#',
    });
    const updated = await repo.recordOutcome(tx.id, { status: 'success' });
    expect(updated.status).toBe('success');
    expect(updated.completedAt).toBeTruthy();
  });

  it('records a failure with reason', async () => {
    const db = makeTestDb();
    const repo = makeTransactionsRepo(db);
    const tx = await repo.insertPending({
      network: 'mtn', sourceWalletId: 'w1', flowId: 'mtn.send-to-momo-user',
      recipientMsisdn: '233244123456', recipientName: null,
      amountPesewas: 5000, ussdCodeDialed: '*170*1*1*233244123456*50#',
    });
    const updated = await repo.recordOutcome(tx.id, {
      status: 'failed', failureReasonCode: 'wrong-pin', failureReasonText: 'mistyped',
    });
    expect(updated.failureReasonCode).toBe('wrong-pin');
    expect(updated.failureReasonText).toBe('mistyped');
  });

  it('lists by network', async () => {
    const db = makeTestDb();
    const repo = makeTransactionsRepo(db);
    await repo.insertPending({
      network: 'mtn', sourceWalletId: 'w1', flowId: 'x', recipientMsisdn: '1', recipientName: null,
      amountPesewas: 1, ussdCodeDialed: '*1#',
    });
    await repo.insertPending({
      network: 'telecel', sourceWalletId: 'w2', flowId: 'x', recipientMsisdn: '1', recipientName: null,
      amountPesewas: 1, ussdCodeDialed: '*1#',
    });
    const mtn = await repo.list({ network: 'mtn' });
    expect(mtn).toHaveLength(1);
    expect(mtn[0].network).toBe('mtn');
  });

  it('lists pending older than threshold', async () => {
    const db = makeTestDb();
    const repo = makeTransactionsRepo(db);
    await repo.insertPending({
      network: 'mtn', sourceWalletId: 'w1', flowId: 'x', recipientMsisdn: '1', recipientName: null,
      amountPesewas: 1, ussdCodeDialed: '*1#',
    });
    const pending = await repo.listRecentPending(60_000);
    expect(pending).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run, verify fail**

Run: `pnpm test -- src/repositories/__tests__/transactions.repo.test.ts`
Expected: fail.

- [ ] **Step 3: Implement `src/repositories/transactions.repo.ts`**

```ts
import { eq, and, desc, sql } from 'drizzle-orm';
import { transactions } from '@/db/schema';
import type { Transaction, TransactionStatus, FailureReasonCode } from '@/domain/transaction';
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
  | { status: 'failed'; failureReasonCode: FailureReasonCode; failureReasonText: string | null };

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

    async list(filter: { network?: NetworkProvider; status?: TransactionStatus } = {}): Promise<Transaction[]> {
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
      const rows = await db.select().from(transactions)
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
```

- [ ] **Step 4: Run tests, all green**

Run: `pnpm test`
Expected: green.

- [ ] **Step 5: Commit**

```bash
git add src/repositories/transactions.repo.ts src/repositories/__tests__/transactions.repo.test.ts
git commit -m "feat(repos): transactions repository with status transitions"
```

---

## Task 10: USSD sessions & settings repositories

**Files:**
- Create: `src/repositories/ussd-sessions.repo.ts`
- Create: `src/repositories/settings.repo.ts`
- Create: `src/repositories/__tests__/sessions-settings.repo.test.ts`

- [ ] **Step 1: Write tests**

Create `src/repositories/__tests__/sessions-settings.repo.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { makeTestDb } from './helpers/test-db';
import { makeUssdSessionsRepo } from '@/repositories/ussd-sessions.repo';
import { makeSettingsRepo } from '@/repositories/settings.repo';

describe('ussdSessionsRepo', () => {
  it('opens and closes a session', async () => {
    const db = makeTestDb();
    const repo = makeUssdSessionsRepo(db);
    const s = await repo.open('tx_123');
    expect(s.outcome).toBe('unknown');
    expect(s.endedAt).toBeNull();
    const closed = await repo.close(s.id, 'success');
    expect(closed.outcome).toBe('success');
    expect(closed.endedAt).toBeTruthy();
  });
});

describe('settingsRepo', () => {
  it('loads default settings (single row id=1)', async () => {
    const db = makeTestDb();
    const repo = makeSettingsRepo(db);
    const s = await repo.get();
    expect(s.biometricLock).toBe(false);
    expect(s.defaultNetwork).toBeNull();
  });
  it('toggles biometric lock', async () => {
    const db = makeTestDb();
    const repo = makeSettingsRepo(db);
    const updated = await repo.update({ biometricLock: true });
    expect(updated.biometricLock).toBe(true);
  });
  it('sets default network', async () => {
    const db = makeTestDb();
    const repo = makeSettingsRepo(db);
    const updated = await repo.update({ defaultNetwork: 'telecel' });
    expect(updated.defaultNetwork).toBe('telecel');
  });
});
```

- [ ] **Step 2: Run, verify fail**

Run: `pnpm test -- src/repositories/__tests__/sessions-settings.repo.test.ts`
Expected: fail.

- [ ] **Step 3: Implement `src/repositories/ussd-sessions.repo.ts`**

```ts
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
      await db.update(ussdSessions)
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
```

- [ ] **Step 4: Implement `src/repositories/settings.repo.ts`**

```ts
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
      await db.update(settings)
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
```

- [ ] **Step 5: Run, all green**

Run: `pnpm test`
Expected: green.

- [ ] **Step 6: Commit**

```bash
git add src/repositories/
git commit -m "feat(repos): USSD sessions and settings repositories"
```

---

## Task 11: Repository factory wiring (live DB)

**Files:**
- Create: `src/repositories/index.ts`

- [ ] **Step 1: Wire all repos to the live DB**

Create `src/repositories/index.ts`:

```ts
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
```

- [ ] **Step 2: Commit**

```bash
git add src/repositories/index.ts
git commit -m "feat(repos): single entrypoint factory wired to live DB"
```

---

## Task 12: Scaffold the `modules/ussd-dialer` Expo Module

**Files:**
- Create: `modules/ussd-dialer/expo-module.config.json`
- Create: `modules/ussd-dialer/package.json`
- Create: `modules/ussd-dialer/tsconfig.json`
- Create: `modules/ussd-dialer/src/index.ts`
- Create: `modules/ussd-dialer/src/UssdDialer.types.ts`
- Create: `modules/ussd-dialer/src/UssdDialerModule.ts`
- Modify: `app.json` (register the module, add CALL_PHONE permission)

- [ ] **Step 1: Fetch Expo Modules API docs**

Run: WebFetch `https://docs.expo.dev/modules/module-api/` and confirm the scaffolding shape below. SDK 55 supports the same API but verify the imports.

- [ ] **Step 2: Create `modules/ussd-dialer/package.json`**

```json
{
  "name": "ussd-dialer",
  "version": "0.1.0",
  "main": "src/index.ts",
  "types": "src/index.ts",
  "private": true,
  "expo": {
    "platforms": ["android", "ios"]
  }
}
```

- [ ] **Step 3: Create `modules/ussd-dialer/tsconfig.json`**

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": { "outDir": "build" },
  "include": ["./src"],
  "exclude": ["**/__mocks__/*", "**/__tests__/*"]
}
```

- [ ] **Step 4: Create `modules/ussd-dialer/expo-module.config.json`**

```json
{
  "platforms": ["android", "ios"],
  "android": {
    "modules": ["expo.modules.ussddialer.UssdDialerModule"]
  },
  "ios": {
    "modules": ["UssdDialerModule"]
  }
}
```

- [ ] **Step 5: Create `modules/ussd-dialer/src/UssdDialer.types.ts`**

```ts
export type DialResult =
  | { kind: 'dialed' }
  | { kind: 'permission-denied' }
  | { kind: 'unsupported-platform' }
  | { kind: 'no-sim' }
  | { kind: 'unknown-error'; message: string };

export type PermissionStatus = 'granted' | 'denied';

export interface UssdDialerApi {
  isAvailable(): Promise<boolean>;
  ensureCallPermission(): Promise<PermissionStatus>;
  hasSim(): Promise<boolean>;
  dial(ussdCode: string): Promise<DialResult>;
}
```

- [ ] **Step 6: Create `modules/ussd-dialer/src/UssdDialerModule.ts`**

```ts
import { requireNativeModule } from 'expo-modules-core';

export default requireNativeModule('UssdDialer');
```

- [ ] **Step 7: Create `modules/ussd-dialer/src/index.ts`**

```ts
import { Platform } from 'react-native';
import type { UssdDialerApi, DialResult, PermissionStatus } from './UssdDialer.types';

const isNative = Platform.OS === 'android' || Platform.OS === 'ios';

let native: any = null;
if (isNative) {
  try {
    native = require('./UssdDialerModule').default;
  } catch {
    native = null;
  }
}

export const UssdDialer: UssdDialerApi = {
  async isAvailable(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    if (!native?.isAvailable) return false;
    return Boolean(await native.isAvailable());
  },
  async ensureCallPermission(): Promise<PermissionStatus> {
    if (Platform.OS !== 'android' || !native?.ensureCallPermission) return 'denied';
    return native.ensureCallPermission();
  },
  async hasSim(): Promise<boolean> {
    if (Platform.OS !== 'android' || !native?.hasSim) return false;
    return Boolean(await native.hasSim());
  },
  async dial(ussdCode: string): Promise<DialResult> {
    if (Platform.OS !== 'android') return { kind: 'unsupported-platform' };
    if (!native?.dial) return { kind: 'unsupported-platform' };
    return native.dial(ussdCode);
  },
};

export type { DialResult, PermissionStatus, UssdDialerApi };
```

- [ ] **Step 8: Modify `app.json` — register module + permissions**

In `expo.android` add:

```json
"permissions": ["android.permission.CALL_PHONE", "android.permission.READ_PHONE_STATE"]
```

In `expo` add the plugin to load the local module (and add expo-build-properties if you need to bump minSdk):

```json
"plugins": [
  ["expo-build-properties", { "android": { "minSdkVersion": 24 } }]
]
```

Add to top-level `expo` block:

```json
"experiments": { "typedRoutes": true }
```

- [ ] **Step 9: Modify `package.json` — link the local module**

Add to `dependencies`:

```json
"ussd-dialer": "file:./modules/ussd-dialer"
```

Then run `pnpm install`.

- [ ] **Step 10: Typecheck**

Run: `pnpm typecheck`
Expected: zero errors.

- [ ] **Step 11: Commit**

```bash
git add modules/ussd-dialer/ app.json package.json pnpm-lock.yaml
git commit -m "feat(native): scaffold ussd-dialer Expo Module + manifest permissions"
```

---

## Task 13: Android (Kotlin) implementation of `ussd-dialer`

**Files:**
- Create: `modules/ussd-dialer/android/build.gradle`
- Create: `modules/ussd-dialer/android/src/main/AndroidManifest.xml`
- Create: `modules/ussd-dialer/android/src/main/java/expo/modules/ussddialer/UssdDialerModule.kt`

- [ ] **Step 1: Create `modules/ussd-dialer/android/build.gradle`**

```gradle
apply plugin: 'com.android.library'
apply plugin: 'kotlin-android'

group = 'expo.modules.ussddialer'
version = '0.1.0'

android {
  namespace 'expo.modules.ussddialer'
  compileSdkVersion safeExtGet('compileSdkVersion', 34)
  defaultConfig {
    minSdkVersion safeExtGet('minSdkVersion', 24)
    targetSdkVersion safeExtGet('targetSdkVersion', 34)
  }
  compileOptions {
    sourceCompatibility JavaVersion.VERSION_17
    targetCompatibility JavaVersion.VERSION_17
  }
  kotlinOptions { jvmTarget = '17' }
}

dependencies {
  implementation project(':expo-modules-core')
  implementation 'org.jetbrains.kotlin:kotlin-stdlib:1.9.24'
}

def safeExtGet(prop, fallback) {
  rootProject.ext.has(prop) ? rootProject.ext.get(prop) : fallback
}
```

- [ ] **Step 2: Create `modules/ussd-dialer/android/src/main/AndroidManifest.xml`**

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.CALL_PHONE" />
  <uses-permission android:name="android.permission.READ_PHONE_STATE" />
</manifest>
```

- [ ] **Step 3: Create `UssdDialerModule.kt`**

Create `modules/ussd-dialer/android/src/main/java/expo/modules/ussddialer/UssdDialerModule.kt`:

```kotlin
package expo.modules.ussddialer

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.telephony.TelephonyManager
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.Promise

class UssdDialerModule : Module() {
  private val activity: Activity?
    get() = appContext.activityProvider?.currentActivity

  private val context get() = appContext.reactContext!!

  override fun definition() = ModuleDefinition {
    Name("UssdDialer")

    AsyncFunction("isAvailable") {
      val tm = context.getSystemService(android.content.Context.TELEPHONY_SERVICE) as? TelephonyManager
      tm != null
    }

    AsyncFunction("hasSim") {
      val tm = context.getSystemService(android.content.Context.TELEPHONY_SERVICE) as? TelephonyManager
        ?: return@AsyncFunction false
      val state = tm.simState
      state == TelephonyManager.SIM_STATE_READY
    }

    AsyncFunction("ensureCallPermission") { promise: Promise ->
      val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE) ==
        PackageManager.PERMISSION_GRANTED
      if (granted) {
        promise.resolve("granted")
        return@AsyncFunction
      }
      val act = activity
      if (act == null) {
        promise.resolve("denied")
        return@AsyncFunction
      }
      // Request and resolve after Android prompts. We do NOT block; the JS layer
      // will re-call isCallPermissionGranted after the user responds.
      ActivityCompat.requestPermissions(act, arrayOf(Manifest.permission.CALL_PHONE), 4242)
      // Resolve optimistically; JS layer reconciles via a follow-up check.
      promise.resolve(
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE) ==
          PackageManager.PERMISSION_GRANTED) "granted" else "denied"
      )
    }

    AsyncFunction("dial") { ussdCode: String, promise: Promise ->
      try {
        val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE) ==
          PackageManager.PERMISSION_GRANTED
        if (!granted) {
          promise.resolve(mapOf("kind" to "permission-denied"))
          return@AsyncFunction
        }
        val tm = context.getSystemService(android.content.Context.TELEPHONY_SERVICE) as? TelephonyManager
        if (tm == null || tm.simState != TelephonyManager.SIM_STATE_READY) {
          promise.resolve(mapOf("kind" to "no-sim"))
          return@AsyncFunction
        }
        val encoded = Uri.encode(ussdCode)
        val intent = Intent(Intent.ACTION_CALL, Uri.parse("tel:$encoded")).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        promise.resolve(mapOf("kind" to "dialed"))
      } catch (e: SecurityException) {
        promise.resolve(mapOf("kind" to "permission-denied"))
      } catch (e: Throwable) {
        promise.resolve(mapOf("kind" to "unknown-error", "message" to (e.message ?: "unknown")))
      }
    }
  }
}
```

- [ ] **Step 4: Verify module builds during prebuild (we'll run actual build later)**

The build happens when EAS Build runs. For now, commit and move on.

- [ ] **Step 5: Commit**

```bash
git add modules/ussd-dialer/android/
git commit -m "feat(native): Android Kotlin implementation of ussd-dialer module"
```

---

## Task 14: iOS Swift stub for `ussd-dialer`

**Files:**
- Create: `modules/ussd-dialer/ios/UssdDialerModule.swift`
- Create: `modules/ussd-dialer/ios/UssdDialer.podspec`

- [ ] **Step 1: Create `UssdDialer.podspec`**

Create `modules/ussd-dialer/ios/UssdDialer.podspec`:

```ruby
Pod::Spec.new do |s|
  s.name           = 'UssdDialer'
  s.version        = '0.1.0'
  s.summary        = 'iOS stub for the MoMoHub USSD dialer'
  s.description    = 'Returns unsupported-platform on iOS. Real implementation is Android only.'
  s.author         = ''
  s.homepage       = 'https://example.com'
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.swift_version  = '5.4'
  s.source_files   = "**/*.{h,m,swift}"
end
```

- [ ] **Step 2: Create `UssdDialerModule.swift`**

```swift
import ExpoModulesCore

public class UssdDialerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("UssdDialer")

    AsyncFunction("isAvailable") { () -> Bool in
      return false
    }

    AsyncFunction("hasSim") { () -> Bool in
      return false
    }

    AsyncFunction("ensureCallPermission") { () -> String in
      return "denied"
    }

    AsyncFunction("dial") { (_: String) -> [String: Any] in
      return ["kind": "unsupported-platform"]
    }
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add modules/ussd-dialer/ios/
git commit -m "feat(native): iOS stub for ussd-dialer"
```

---

## Task 15: Zustand stores + TanStack Query client

**Files:**
- Create: `src/stores/session.store.ts`
- Create: `src/stores/onboarding.store.ts`
- Create: `src/stores/query-client.ts`

- [ ] **Step 1: Create `src/stores/session.store.ts`**

```ts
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
```

- [ ] **Step 2: Create `src/stores/onboarding.store.ts`**

```ts
import { create } from 'zustand';
import type { NetworkProvider } from '@/domain/network';

type State = {
  selectedNetworks: NetworkProvider[];
  msisdnByNetwork: Partial<Record<NetworkProvider, string>>;
  toggleNetwork: (n: NetworkProvider) => void;
  setMsisdn: (n: NetworkProvider, msisdn: string) => void;
  reset: () => void;
};

export const useOnboardingStore = create<State>((set) => ({
  selectedNetworks: [],
  msisdnByNetwork: {},
  toggleNetwork: (n) =>
    set((s) => ({
      selectedNetworks: s.selectedNetworks.includes(n)
        ? s.selectedNetworks.filter((x) => x !== n)
        : [...s.selectedNetworks, n],
    })),
  setMsisdn: (n, msisdn) =>
    set((s) => ({ msisdnByNetwork: { ...s.msisdnByNetwork, [n]: msisdn } })),
  reset: () => set({ selectedNetworks: [], msisdnByNetwork: {} }),
}));
```

- [ ] **Step 3: Create `src/stores/query-client.ts`**

```ts
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});
```

- [ ] **Step 4: Commit**

```bash
git add src/stores/
git commit -m "feat(state): Zustand stores for session/onboarding + TanStack Query client"
```

---

## Task 16: i18n copy + app-lock feature hook

**Files:**
- Create: `src/i18n/en.ts`
- Create: `src/features/app-lock/use-app-lock.ts`
- Create: `src/features/onboarding/use-onboarding-status.ts`

- [ ] **Step 1: Create `src/i18n/en.ts`**

```ts
export const t = {
  app: {
    name: 'MoMoHub',
    tagline: 'Your Offline Money Management App',
  },
  onboarding: {
    title: 'Welcome to MoMoHub',
    chooseNetwork: 'Pick your network(s)',
    enterPhone: 'Enter your mobile money number',
    biometricTitle: 'Lock the app with your fingerprint?',
    biometricBody: 'We never store your MoMo PIN. The lock only protects your history and saved numbers.',
    continue: 'Continue',
    skip: 'Skip',
    notNow: 'Not now',
  },
  dashboard: {
    welcomeBack: (name?: string) => name ? `Welcome back, ${name}` : 'Welcome back',
    totalBalance: 'TOTAL BALANCE',
    quickActions: 'Quick Actions',
    comingSoon: 'Coming soon',
    needsInternet: "Is this an Internet feature? No — MoMoHub works offline.",
  },
  sendMoney: {
    title: 'Send Money',
    enterReceiver: 'Enter Receiver Details',
    recipient: 'Recipient phone',
    amount: 'Amount (GHS)',
    reference: 'Reference (optional)',
    sourceWallet: 'Send from',
    proceed: 'Proceed',
    review: 'Review and confirm',
    iosUnsupported: 'Sending money via USSD requires an Android device. View your history below.',
  },
  session: {
    ready: 'Ready to dial',
    sessionActive: 'USSD Session Active',
    instructions: 'When the USSD dialog appears, enter your MoMo PIN to complete the transfer. Return here when done.',
    startSession: 'Start session',
    endSession: 'End session',
    confirmOutcome: 'Confirm outcome',
    success: 'Successful',
    failed: 'Failed',
    cancelled: 'Cancelled',
    reasonPrompt: 'What went wrong?',
    reasonNetworkBusy: 'Network busy',
    reasonWrongPin: 'Wrong PIN',
    reasonInsufficient: 'Insufficient balance',
    reasonOther: 'Other',
    reasonDetail: 'Add details (optional)',
  },
  history: {
    title: 'Transaction History',
    empty: 'No transactions yet',
    filterNetwork: 'Network',
    filterAll: 'All',
    pendingBanner: 'You have an unresolved transaction. Confirm outcome?',
  },
  settings: {
    title: 'Settings',
    wallets: 'Your wallets',
    biometric: 'Biometric lock',
    appVersion: 'App version',
    privacy: 'We never store your MoMo PIN. All transaction logs stay on this device.',
  },
  errors: {
    permissionDenied: 'MoMoHub needs phone permission to dial USSD codes.',
    openSettings: 'Open settings',
    noSim: 'Insert an MTN or Telecel SIM to continue.',
    invalidPhone: 'Enter a valid Ghana mobile number.',
    invalidAmount: 'Enter a whole-cedi amount.',
    fractionalNotSupported: 'USSD does not support kobo amounts. Use whole cedis (e.g. 50, not 50.50).',
  },
};
```

- [ ] **Step 2: Create `src/features/app-lock/use-app-lock.ts`**

```ts
import { useEffect, useState } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { repos } from '@/repositories';

type LockState = 'checking' | 'locked' | 'unlocked' | 'disabled';

export function useAppLock(): LockState {
  const [state, setState] = useState<LockState>('checking');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const settings = await repos().settings.get();
      if (cancelled) return;
      if (!settings.biometricLock) {
        setState('disabled');
        return;
      }
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !enrolled) {
        setState('disabled');
        return;
      }
      setState('locked');
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock MoMoHub',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });
      if (cancelled) return;
      setState(result.success ? 'unlocked' : 'locked');
    })();
    return () => { cancelled = true; };
  }, []);

  return state;
}
```

- [ ] **Step 3: Create `src/features/onboarding/use-onboarding-status.ts`**

```ts
import { useQuery } from '@tanstack/react-query';
import { repos } from '@/repositories';

export function useOnboardingStatus() {
  return useQuery({
    queryKey: ['onboarding-status'],
    queryFn: async () => {
      const wallets = await repos().wallets.list();
      return { complete: wallets.length > 0, walletCount: wallets.length };
    },
  });
}
```

- [ ] **Step 4: Commit**

```bash
git add src/i18n/ src/features/
git commit -m "feat(features): i18n copy, app-lock hook, onboarding-status hook"
```

---

## Task 17: Reusable UI components — pills, cards, tiles, rows

**Files:**
- Create: `src/components/network-pill.tsx`
- Create: `src/components/wallet-card.tsx`
- Create: `src/components/quick-action-tile.tsx`
- Create: `src/components/transaction-row.tsx`
- Create: `src/components/coming-soon-screen.tsx`

- [ ] **Step 1: Create `src/components/network-pill.tsx`**

```tsx
import React from 'react';
import { View, Text } from 'react-native';
import type { NetworkProvider } from '@/domain/network';
import { NETWORKS } from '@/constants/networks';

export function NetworkPill({ network, size = 'sm' }: { network: NetworkProvider; size?: 'sm' | 'md' }) {
  const meta = NETWORKS[network];
  const padX = size === 'sm' ? 'px-2.5' : 'px-3';
  const padY = size === 'sm' ? 'py-1' : 'py-1.5';
  const text = size === 'sm' ? 'text-xs' : 'text-sm';
  return (
    <View className={`flex-row items-center rounded-full ${padX} ${padY}`} style={{ backgroundColor: meta.baseColor }}>
      <Text className={`font-semibold ${text}`} style={{ color: meta.inkColor }}>
        {meta.shortLabel}
      </Text>
    </View>
  );
}
```

- [ ] **Step 2: Create `src/components/wallet-card.tsx`**

```tsx
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import type { Wallet } from '@/domain/wallet';
import { NETWORKS } from '@/constants/networks';

function formatCedi(pesewas: number | null): string {
  if (pesewas == null) return '— ';
  return (pesewas / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function WalletCard({
  wallet,
  onPress,
}: {
  wallet: Wallet;
  onPress?: (w: Wallet) => void;
}) {
  const meta = NETWORKS[wallet.network];
  return (
    <Pressable
      onPress={() => onPress?.(wallet)}
      className="rounded-2xl px-4 py-4 flex-1 active:opacity-80"
      style={{ backgroundColor: meta.baseColor }}
    >
      <Text className="text-xs font-medium opacity-70" style={{ color: meta.inkColor }}>{meta.label}</Text>
      <Text className="text-2xl font-bold mt-1" style={{ color: meta.inkColor }}>
        GHS {formatCedi(wallet.manualBalancePesewas)}
      </Text>
      <Text className="text-xs mt-2 opacity-70" style={{ color: meta.inkColor }}>
        {wallet.msisdn.replace(/^233/, '0')}
      </Text>
    </Pressable>
  );
}
```

- [ ] **Step 3: Create `src/components/quick-action-tile.tsx`**

```tsx
import React from 'react';
import { View, Text, Pressable } from 'react-native';

export function QuickActionTile({
  label,
  emoji,
  onPress,
  disabled,
}: {
  label: string;
  emoji: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      className={`items-center justify-center flex-1 rounded-2xl px-2 py-4 ${disabled ? 'opacity-50' : 'active:opacity-80'}`}
      style={{ backgroundColor: '#F5F5F7' }}
    >
      <View className="w-10 h-10 rounded-full items-center justify-center mb-2" style={{ backgroundColor: '#FFCC00' }}>
        <Text className="text-lg">{emoji}</Text>
      </View>
      <Text className="text-xs font-medium text-center" style={{ color: '#1A1A1A' }}>{label}</Text>
    </Pressable>
  );
}
```

- [ ] **Step 4: Create `src/components/transaction-row.tsx`**

```tsx
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import type { Transaction } from '@/domain/transaction';
import { NetworkPill } from './network-pill';

const statusColor: Record<Transaction['status'], string> = {
  pending: '#B58900',
  success: '#0E7C3A',
  failed: '#C0392B',
  cancelled: '#6B6B70',
};

export function TransactionRow({ tx, onPress }: { tx: Transaction; onPress?: (t: Transaction) => void }) {
  return (
    <Pressable
      onPress={() => onPress?.(tx)}
      className="flex-row items-center justify-between px-4 py-3 bg-white active:opacity-80"
    >
      <View className="flex-1">
        <View className="flex-row items-center gap-2">
          <NetworkPill network={tx.network} />
          <Text className="text-sm font-medium text-ink">{tx.recipientMsisdn.replace(/^233/, '0')}</Text>
        </View>
        <Text className="text-xs text-ink-soft mt-1">{tx.clientRef}</Text>
      </View>
      <View className="items-end">
        <Text className="text-sm font-semibold text-ink">GHS {(tx.amountPesewas / 100).toFixed(2)}</Text>
        <Text className="text-xs mt-1" style={{ color: statusColor[tx.status] }}>{tx.status}</Text>
      </View>
    </Pressable>
  );
}
```

- [ ] **Step 5: Create `src/components/coming-soon-screen.tsx`**

```tsx
import React from 'react';
import { View, Text } from 'react-native';
import { t } from '@/i18n/en';

export function ComingSoonScreen({ label }: { label: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-canvas px-6">
      <Text className="text-4xl mb-4">🛠️</Text>
      <Text className="text-xl font-bold text-ink">{label}</Text>
      <Text className="text-sm text-ink-soft mt-2 text-center">{t.dashboard.comingSoon}</Text>
    </View>
  );
}
```

- [ ] **Step 6: Typecheck**

Run: `pnpm typecheck`
Expected: zero errors.

- [ ] **Step 7: Commit**

```bash
git add src/components/
git commit -m "feat(ui): reusable components (network pill, wallet card, quick action tile, tx row)"
```

---

## Task 18: Outcome picker + balance-edit sheet components

**Files:**
- Create: `src/components/outcome-picker.tsx`
- Create: `src/components/balance-edit-sheet.tsx`

- [ ] **Step 1: Create `src/components/outcome-picker.tsx`**

```tsx
import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { t } from '@/i18n/en';
import type { FailureReasonCode } from '@/domain/transaction';

type OutcomeSubmit =
  | { status: 'success' }
  | { status: 'cancelled' }
  | { status: 'failed'; failureReasonCode: FailureReasonCode; failureReasonText: string | null };

export function OutcomePicker({ onSubmit }: { onSubmit: (o: OutcomeSubmit) => void }) {
  const [mode, setMode] = useState<'pick' | 'fail-reason'>('pick');
  const [reasonCode, setReasonCode] = useState<FailureReasonCode | null>(null);
  const [reasonText, setReasonText] = useState('');

  if (mode === 'fail-reason') {
    return (
      <View className="gap-3 p-4">
        <Text className="text-base font-semibold text-ink">{t.session.reasonPrompt}</Text>
        {(['network-busy', 'wrong-pin', 'insufficient-balance', 'other'] as const).map((r) => (
          <Pressable
            key={r}
            onPress={() => setReasonCode(r)}
            className={`rounded-xl px-4 py-3 border ${reasonCode === r ? 'border-danger' : 'border-line'}`}
          >
            <Text className="text-sm text-ink">{labelForReason(r)}</Text>
          </Pressable>
        ))}
        <TextInput
          placeholder={t.session.reasonDetail}
          value={reasonText}
          onChangeText={setReasonText}
          multiline
          className="rounded-xl px-4 py-3 border border-line min-h-[80] text-ink"
        />
        <Pressable
          disabled={!reasonCode}
          onPress={() => reasonCode && onSubmit({ status: 'failed', failureReasonCode: reasonCode, failureReasonText: reasonText || null })}
          className={`rounded-xl px-4 py-3 items-center ${reasonCode ? 'bg-danger' : 'bg-line'}`}
        >
          <Text className="text-white font-semibold">{t.session.confirmOutcome}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="gap-3 p-4">
      <Pressable
        onPress={() => onSubmit({ status: 'success' })}
        className="rounded-xl px-4 py-4 bg-success items-center"
      >
        <Text className="text-white font-semibold">{t.session.success}</Text>
      </Pressable>
      <Pressable
        onPress={() => setMode('fail-reason')}
        className="rounded-xl px-4 py-4 border border-danger items-center"
      >
        <Text className="text-danger font-semibold">{t.session.failed}</Text>
      </Pressable>
      <Pressable
        onPress={() => onSubmit({ status: 'cancelled' })}
        className="rounded-xl px-4 py-4 border border-line items-center"
      >
        <Text className="text-ink-soft font-semibold">{t.session.cancelled}</Text>
      </Pressable>
    </View>
  );
}

function labelForReason(r: FailureReasonCode): string {
  switch (r) {
    case 'network-busy': return t.session.reasonNetworkBusy;
    case 'wrong-pin': return t.session.reasonWrongPin;
    case 'insufficient-balance': return t.session.reasonInsufficient;
    case 'other':
    case 'permission-denied':
    case 'chained-not-supported':
    default:
      return t.session.reasonOther;
  }
}
```

- [ ] **Step 2: Create `src/components/balance-edit-sheet.tsx`**

```tsx
import React, { useState } from 'react';
import { Modal, View, Text, TextInput, Pressable } from 'react-native';
import type { Wallet } from '@/domain/wallet';
import { NETWORKS } from '@/constants/networks';

export function BalanceEditSheet({
  wallet,
  open,
  onClose,
  onSave,
}: {
  wallet: Wallet | null;
  open: boolean;
  onClose: () => void;
  onSave: (walletId: string, pesewas: number) => Promise<void>;
}) {
  const [value, setValue] = useState<string>('');
  if (!wallet) return null;
  const meta = NETWORKS[wallet.network];
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/40 justify-end">
        <View className="bg-white rounded-t-3xl p-6 gap-3">
          <Text className="text-xs uppercase opacity-60" style={{ color: meta.inkColor }}>{meta.label}</Text>
          <Text className="text-lg font-semibold text-ink">Update balance</Text>
          <Text className="text-xs text-ink-soft">In cedis. Decimals are stored as pesewas.</Text>
          <TextInput
            keyboardType="decimal-pad"
            placeholder="e.g. 1240.50"
            value={value}
            onChangeText={setValue}
            className="rounded-xl border border-line px-4 py-3 text-ink text-lg"
          />
          <View className="flex-row gap-2 mt-2">
            <Pressable onPress={onClose} className="flex-1 rounded-xl py-3 border border-line items-center">
              <Text className="text-ink">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={async () => {
                const cedis = parseFloat(value);
                if (!Number.isFinite(cedis) || cedis < 0) return;
                const pesewas = Math.round(cedis * 100);
                await onSave(wallet.id, pesewas);
                onClose();
              }}
              className="flex-1 rounded-xl py-3 items-center"
              style={{ backgroundColor: meta.baseColor }}
            >
              <Text style={{ color: meta.inkColor }} className="font-semibold">Save</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/outcome-picker.tsx src/components/balance-edit-sheet.tsx
git commit -m "feat(ui): outcome picker and balance edit sheet"
```

---

## Task 19: Restyle `AnimatedSplashOverlay` for MoMoHub brand

**Files:**
- Modify: `src/components/animated-icon.tsx`

- [ ] **Step 1: Read the existing file**

Run: Read `src/components/animated-icon.tsx` to understand the structure (already scaffolded).

- [ ] **Step 2: Replace with MoMoHub-branded splash**

The exact diff depends on what's there; replace the existing AnimatedSplashOverlay component body with this (keep other exports):

```tsx
import React, { useEffect } from 'react';
import { Animated, Easing, Text, View } from 'react-native';

export function AnimatedSplashOverlay() {
  const opacity = React.useRef(new Animated.Value(1)).current;
  const scale = React.useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(scale, { toValue: 1, duration: 350, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
      Animated.delay(550),
      Animated.timing(opacity, { toValue: 0, duration: 350, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, [opacity, scale]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#FFCC00',
        opacity,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999,
      }}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <View style={{ width: 96, height: 96, borderRadius: 24, backgroundColor: '#E60000', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: 'white', fontWeight: '800', fontSize: 36 }}>M</Text>
        </View>
      </Animated.View>
      <Text style={{ marginTop: 16, fontWeight: '700', fontSize: 22, color: '#1A1A1A' }}>MoMoHub</Text>
      <Text style={{ marginTop: 4, fontSize: 12, color: '#1A1A1A', opacity: 0.7 }}>Your Offline Money Management App</Text>
    </Animated.View>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/animated-icon.tsx
git commit -m "feat(ui): restyle splash overlay for MoMoHub brand"
```

---

## Task 20: Send Money orchestrator + iOS gate

**Files:**
- Create: `src/features/send-money/orchestrator.ts`
- Create: `src/features/send-money/send-money-gate.tsx`

- [ ] **Step 1: Create `src/features/send-money/orchestrator.ts`**

```ts
import { UssdDialer } from 'ussd-dialer';
import type { DialResult } from 'ussd-dialer';
import { getSendMoneyFlow } from '@/flow-engine/registry';
import { buildUssdCode } from '@/flow-engine/build-ussd-code';
import { repos } from '@/repositories';
import type { NetworkProvider } from '@/domain/network';
import type { Transaction, FailureReasonCode } from '@/domain/transaction';

export type SendMoneyDraft = {
  network: NetworkProvider;
  sourceWalletId: string;
  recipientMsisdn: string;       // already normalized to 233…
  recipientName: string | null;
  amountPesewas: number;
  reference: string | null;
};

export type PrepareResult =
  | { ok: true; transaction: Transaction; encodedCode: string }
  | { ok: false; reason: string };

export async function prepare(draft: SendMoneyDraft): Promise<PrepareResult> {
  const flow = getSendMoneyFlow(draft.network);
  const built = buildUssdCode(flow, {
    recipient_msisdn: draft.recipientMsisdn,
    amount_pesewas: draft.amountPesewas,
    reference: draft.reference ?? '',
  });
  if (!built.ok) return { ok: false, reason: built.reason };
  const tx = await repos().transactions.insertPending({
    network: draft.network,
    sourceWalletId: draft.sourceWalletId,
    flowId: flow.id,
    recipientMsisdn: draft.recipientMsisdn,
    recipientName: draft.recipientName,
    amountPesewas: draft.amountPesewas,
    ussdCodeDialed: built.raw,
  });
  await repos().sessions.open(tx.id);
  return { ok: true, transaction: tx, encodedCode: built.encoded };
}

export type DialOutcome =
  | { ok: true }
  | { ok: false; code: FailureReasonCode; result: DialResult };

export async function dial(transactionId: string, encodedCode: string): Promise<DialOutcome> {
  const perm = await UssdDialer.ensureCallPermission();
  if (perm !== 'granted') {
    await repos().transactions.recordOutcome(transactionId, {
      status: 'failed',
      failureReasonCode: 'permission-denied',
      failureReasonText: null,
    });
    return { ok: false, code: 'permission-denied', result: { kind: 'permission-denied' } };
  }
  const result = await UssdDialer.dial(encodedCode);
  if (result.kind === 'dialed') return { ok: true };
  let code: FailureReasonCode = 'other';
  if (result.kind === 'permission-denied') code = 'permission-denied';
  await repos().transactions.recordOutcome(transactionId, {
    status: 'failed',
    failureReasonCode: code,
    failureReasonText: result.kind === 'unknown-error' ? result.message : null,
  });
  return { ok: false, code, result };
}

export async function recordOutcome(
  transactionId: string,
  outcome:
    | { status: 'success' }
    | { status: 'cancelled' }
    | { status: 'failed'; failureReasonCode: FailureReasonCode; failureReasonText: string | null },
): Promise<Transaction> {
  const tx = await repos().transactions.recordOutcome(transactionId, outcome);
  // close the most recent session row for this tx
  // we keep this best-effort: not strictly necessary for MVP query correctness
  return tx;
}
```

- [ ] **Step 2: Create `src/features/send-money/send-money-gate.tsx`**

```tsx
import React from 'react';
import { Platform, View, Text } from 'react-native';
import { t } from '@/i18n/en';

export function SendMoneyGate({ children }: { children: React.ReactNode }) {
  if (Platform.OS === 'android') return <>{children}</>;
  return (
    <View className="flex-1 items-center justify-center bg-canvas px-8">
      <Text className="text-3xl mb-3">📱</Text>
      <Text className="text-lg font-semibold text-ink text-center">Android required</Text>
      <Text className="text-sm text-ink-soft mt-2 text-center">{t.sendMoney.iosUnsupported}</Text>
    </View>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/features/send-money/
git commit -m "feat(send-money): orchestrator and iOS gate component"
```

---

## Task 21: Root layout + providers + DB bootstrap

**Files:**
- Modify: `src/app/_layout.tsx`
- Delete: `src/app/explore.tsx`
- Delete: `src/app/index.tsx`

- [ ] **Step 1: Replace `src/app/_layout.tsx`**

```tsx
import '@/global.css';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { queryClient } from '@/stores/query-client';
import { runInitialMigration } from '@/db/client';
import { useOnboardingStatus } from '@/features/onboarding/use-onboarding-status';
import { useAppLock } from '@/features/app-lock/use-app-lock';

function RootRouterGate() {
  const router = useRouter();
  const segments = useSegments();
  const status = useOnboardingStatus();
  const lock = useAppLock();

  useEffect(() => {
    if (!status.data || lock === 'checking') return;
    if (lock === 'locked') return;
    const inOnboarding = segments[0] === '(onboarding)';
    if (!status.data.complete && !inOnboarding) {
      router.replace('/(onboarding)');
    } else if (status.data.complete && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [status.data, segments, lock, router]);

  if (lock === 'locked') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }
  return null;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [dbReady, setDbReady] = useState(Platform.OS === 'web');

  useEffect(() => {
    if (Platform.OS === 'web') return;
    runInitialMigration().finally(() => setDbReady(true));
  }, []);

  if (!dbReady) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <RootRouterGate />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(onboarding)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="send-money" />
          <Stack.Screen name="ussd-session/[id]" />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
```

- [ ] **Step 2: Delete legacy scaffold screens**

```bash
git rm src/app/explore.tsx src/app/index.tsx
```

- [ ] **Step 3: Commit**

```bash
git add src/app/_layout.tsx
git commit -m "feat(app): root layout with providers, DB bootstrap, router gates"
```

---

## Task 22: Onboarding flow — network select → MSISDN → biometric

**Files:**
- Create: `src/app/(onboarding)/_layout.tsx`
- Create: `src/app/(onboarding)/index.tsx`
- Create: `src/app/(onboarding)/msisdn.tsx`
- Create: `src/app/(onboarding)/biometric.tsx`

- [ ] **Step 1: Create `_layout.tsx`**

```tsx
import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

- [ ] **Step 2: Create network-select screen**

Create `src/app/(onboarding)/index.tsx`:

```tsx
import React from 'react';
import { View, Text, Pressable, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { NETWORKS, NETWORK_IDS } from '@/constants/networks';
import { t } from '@/i18n/en';

export default function NetworkSelect() {
  const router = useRouter();
  const { selectedNetworks, toggleNetwork } = useOnboardingStore();

  const canContinue = selectedNetworks.length > 0;

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <View className="flex-1 px-6 pt-10 gap-6">
        <View>
          <Text className="text-2xl font-bold text-ink">{t.onboarding.title}</Text>
          <Text className="text-sm text-ink-soft mt-1">{t.onboarding.chooseNetwork}</Text>
        </View>
        <View className="gap-3">
          {NETWORK_IDS.map((id) => {
            const meta = NETWORKS[id];
            const selected = selectedNetworks.includes(id);
            return (
              <Pressable
                key={id}
                onPress={() => toggleNetwork(id)}
                className={`rounded-2xl px-4 py-5 flex-row items-center justify-between border ${selected ? 'border-ink' : 'border-line'}`}
                style={{ backgroundColor: meta.baseColor }}
              >
                <Text className="text-base font-semibold" style={{ color: meta.inkColor }}>{meta.label}</Text>
                <Text className="text-xs" style={{ color: meta.inkColor }}>{selected ? '✓ Selected' : 'Tap to select'}</Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          disabled={!canContinue}
          onPress={() => router.push('/(onboarding)/msisdn')}
          className={`rounded-xl py-4 items-center ${canContinue ? 'bg-ink' : 'bg-line'}`}
        >
          <Text className="text-white font-semibold">{t.onboarding.continue}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
```

- [ ] **Step 3: Create MSISDN entry screen**

Create `src/app/(onboarding)/msisdn.tsx`:

```tsx
import React, { useState } from 'react';
import { SafeAreaView, View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { NETWORKS } from '@/constants/networks';
import { normalizeMsisdnGh, validateMsisdnGh } from '@/flow-engine/validators';
import { repos } from '@/repositories';
import { t } from '@/i18n/en';
import { useQueryClient } from '@tanstack/react-query';

export default function MsisdnEntry() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { selectedNetworks, msisdnByNetwork, setMsisdn } = useOnboardingStore();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const canContinue = selectedNetworks.every((n) => {
    const v = msisdnByNetwork[n];
    return v && validateMsisdnGh(v).ok;
  });

  const onSave = async () => {
    for (const n of selectedNetworks) {
      const raw = msisdnByNetwork[n] ?? '';
      const norm = normalizeMsisdnGh(raw);
      if (!norm) {
        setErrors({ ...errors, [n]: t.errors.invalidPhone });
        return;
      }
      await repos().wallets.upsert({ network: n, msisdn: norm, displayName: null });
    }
    await queryClient.invalidateQueries({ queryKey: ['onboarding-status'] });
    router.push('/(onboarding)/biometric');
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView className="flex-1 px-6 pt-10" contentContainerStyle={{ gap: 24, paddingBottom: 32 }}>
        <View>
          <Text className="text-2xl font-bold text-ink">{t.onboarding.enterPhone}</Text>
        </View>
        {selectedNetworks.map((n) => {
          const meta = NETWORKS[n];
          return (
            <View key={n} className="gap-2">
              <Text className="text-xs uppercase opacity-70" style={{ color: meta.inkColor === '#FFFFFF' ? '#1A1A1A' : meta.baseColor === '#FFCC00' ? '#1A1A1A' : '#1A1A1A' }}>
                {meta.label}
              </Text>
              <TextInput
                placeholder="0244 123 456"
                keyboardType="phone-pad"
                value={msisdnByNetwork[n] ?? ''}
                onChangeText={(v) => {
                  setMsisdn(n, v.replace(/\s/g, ''));
                  setErrors((e) => ({ ...e, [n]: '' }));
                }}
                className="rounded-xl border border-line px-4 py-3 text-ink text-base"
              />
              {errors[n] ? <Text className="text-xs text-danger">{errors[n]}</Text> : null}
            </View>
          );
        })}
        <Pressable
          disabled={!canContinue}
          onPress={onSave}
          className={`rounded-xl py-4 items-center ${canContinue ? 'bg-ink' : 'bg-line'}`}
        >
          <Text className="text-white font-semibold">{t.onboarding.continue}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
```

- [ ] **Step 4: Create biometric opt-in screen**

Create `src/app/(onboarding)/biometric.tsx`:

```tsx
import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { repos } from '@/repositories';
import { t } from '@/i18n/en';

export default function BiometricOptIn() {
  const router = useRouter();
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    (async () => {
      const hw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setAvailable(hw && enrolled);
    })();
  }, []);

  const enable = async () => {
    if (!available) {
      router.replace('/(tabs)');
      return;
    }
    const auth = await LocalAuthentication.authenticateAsync({ promptMessage: 'Set up app lock' });
    if (auth.success) await repos().settings.update({ biometricLock: true });
    router.replace('/(tabs)');
  };

  const skip = async () => {
    await repos().settings.update({ biometricLock: false });
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <View className="flex-1 px-6 pt-10 gap-6">
        <Text className="text-2xl font-bold text-ink">{t.onboarding.biometricTitle}</Text>
        <Text className="text-sm text-ink-soft">{t.onboarding.biometricBody}</Text>
        <View className="gap-3">
          <Pressable onPress={enable} className="rounded-xl py-4 items-center bg-ink">
            <Text className="text-white font-semibold">{available ? 'Enable lock' : t.onboarding.notNow}</Text>
          </Pressable>
          <Pressable onPress={skip} className="rounded-xl py-4 items-center border border-line">
            <Text className="text-ink">{t.onboarding.skip}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/\(onboarding\)/
git commit -m "feat(onboarding): network select, MSISDN entry, biometric opt-in"
```

---

## Task 23: Tabs layout

**Files:**
- Create: `src/app/(tabs)/_layout.tsx`

- [ ] **Step 1: Create tabs layout**

```tsx
import React from 'react';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';

function tabIcon(symbol: string) {
  return ({ color }: { color: string }) => <Text style={{ color, fontSize: 20 }}>{symbol}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#1A1A1A',
        tabBarInactiveTintColor: '#6B6B70',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('🏠') }} />
      <Tabs.Screen name="services" options={{ title: 'Services', tabBarIcon: tabIcon('🧩') }} />
      <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: tabIcon('🧾') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('⚙️') }} />
    </Tabs>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/\(tabs\)/_layout.tsx
git commit -m "feat(nav): bottom tab navigation layout"
```

---

## Task 24: Dashboard (home) screen

**Files:**
- Create: `src/app/(tabs)/index.tsx`

- [ ] **Step 1: Create Dashboard**

```tsx
import React, { useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, Pressable, Platform } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { repos } from '@/repositories';
import { WalletCard } from '@/components/wallet-card';
import { QuickActionTile } from '@/components/quick-action-tile';
import { BalanceEditSheet } from '@/components/balance-edit-sheet';
import { t } from '@/i18n/en';
import type { Wallet } from '@/domain/wallet';

export default function Dashboard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Wallet | null>(null);

  const wallets = useQuery({
    queryKey: ['wallets'],
    queryFn: () => repos().wallets.list(),
  });

  const total = (wallets.data ?? []).reduce(
    (acc, w) => acc + (w.manualBalancePesewas ?? 0),
    0,
  );

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="px-4 pt-4 pb-2">
          <Text className="text-xs text-ink-soft">{t.dashboard.welcomeBack()}</Text>
        </View>

        <View className="mx-4 rounded-3xl bg-canvas-muted p-5">
          <Text className="text-xs font-semibold text-ink-soft tracking-wider">{t.dashboard.totalBalance}</Text>
          <Text className="text-3xl font-bold text-ink mt-1">GHS {(total / 100).toFixed(2)}</Text>
          <View className="flex-row gap-3 mt-4">
            {(wallets.data ?? []).map((w) => (
              <WalletCard key={w.id} wallet={w} onPress={setEditing} />
            ))}
          </View>
        </View>

        <View className="px-4 mt-6">
          <Text className="text-sm font-semibold text-ink mb-3">{t.dashboard.quickActions}</Text>
          <View className="flex-row gap-3">
            <QuickActionTile label="Send" emoji="💸" onPress={() => router.push('/send-money')} />
            <QuickActionTile label="Airtime" emoji="📱" disabled />
            <QuickActionTile label="Pay Bill" emoji="🧾" disabled />
            <QuickActionTile label="Cash Out" emoji="🏧" disabled />
          </View>
        </View>
        {Platform.OS !== 'android' ? (
          <View className="mx-4 mt-4 px-3 py-2 rounded-xl bg-canvas-muted">
            <Text className="text-xs text-ink-soft">{t.sendMoney.iosUnsupported}</Text>
          </View>
        ) : null}
      </ScrollView>

      <BalanceEditSheet
        wallet={editing}
        open={!!editing}
        onClose={() => setEditing(null)}
        onSave={async (id, pesewas) => {
          await repos().wallets.setManualBalance(id, pesewas);
          await queryClient.invalidateQueries({ queryKey: ['wallets'] });
        }}
      />
    </SafeAreaView>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/\(tabs\)/index.tsx
git commit -m "feat(dashboard): home tab with total balance, wallet cards, quick actions"
```

---

## Task 25: Services tab (wire-framed grid)

**Files:**
- Create: `src/app/(tabs)/services.tsx`

- [ ] **Step 1: Create Services**

```tsx
import React from 'react';
import { SafeAreaView, ScrollView, View, Text, Pressable, ToastAndroid, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from '@/i18n/en';

type Tile = { label: string; emoji: string; enabled: boolean; onPress?: () => void };

export default function Services() {
  const router = useRouter();
  const toast = (msg: string) => {
    if (Platform.OS === 'android') ToastAndroid.show(msg, ToastAndroid.SHORT);
  };

  const tiles: Tile[] = [
    { label: 'Send Money', emoji: '💸', enabled: true, onPress: () => router.push('/send-money') },
    { label: 'Buy Airtime', emoji: '📱', enabled: false },
    { label: 'Pay Bill', emoji: '🧾', enabled: false },
    { label: 'Cash Out', emoji: '🏧', enabled: false },
    { label: 'Bundles', emoji: '📶', enabled: false },
    { label: 'My Approvals', emoji: '✅', enabled: false },
  ];

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text className="text-lg font-bold text-ink mb-4">All Services</Text>
        <View className="flex-row flex-wrap gap-3">
          {tiles.map((tile) => (
            <Pressable
              key={tile.label}
              onPress={() => (tile.enabled ? tile.onPress?.() : toast(t.dashboard.comingSoon))}
              className={`rounded-2xl px-3 py-4 items-center bg-canvas-muted ${tile.enabled ? 'active:opacity-80' : 'opacity-70'}`}
              style={{ width: '31%' }}
            >
              <Text className="text-2xl">{tile.emoji}</Text>
              <Text className="text-xs text-ink mt-1 text-center">{tile.label}</Text>
              {!tile.enabled && <Text className="text-[10px] text-ink-soft mt-0.5">{t.dashboard.comingSoon}</Text>}
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/\(tabs\)/services.tsx
git commit -m "feat(services): tab with full grid; only Send Money functional"
```

---

## Task 26: History tab

**Files:**
- Create: `src/app/(tabs)/history.tsx`

- [ ] **Step 1: Create History**

```tsx
import React, { useState } from 'react';
import { SafeAreaView, FlatList, View, Text, RefreshControl, Pressable } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { repos } from '@/repositories';
import { TransactionRow } from '@/components/transaction-row';
import type { NetworkProvider } from '@/domain/network';
import { t } from '@/i18n/en';

export default function History() {
  const router = useRouter();
  const [filter, setFilter] = useState<NetworkProvider | 'all'>('all');

  const tx = useQuery({
    queryKey: ['transactions', filter],
    queryFn: () => repos().transactions.list(filter === 'all' ? {} : { network: filter }),
  });

  const pending = useQuery({
    queryKey: ['transactions', 'pending-recent'],
    queryFn: () => repos().transactions.listRecentPending(10 * 60 * 1000),
    refetchInterval: 30_000,
  });

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <View className="px-4 pt-4">
        <Text className="text-lg font-bold text-ink">{t.history.title}</Text>
        <View className="flex-row gap-2 mt-3">
          {(['all', 'mtn', 'telecel'] as const).map((id) => (
            <Pressable
              key={id}
              onPress={() => setFilter(id)}
              className={`px-3 py-1.5 rounded-full ${filter === id ? 'bg-ink' : 'bg-canvas-muted'}`}
            >
              <Text className={`text-xs font-medium ${filter === id ? 'text-white' : 'text-ink'}`}>
                {id === 'all' ? t.history.filterAll : id.toUpperCase()}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {pending.data && pending.data[0] ? (
        <Pressable
          onPress={() => router.push(`/ussd-session/${pending.data![0].id}`)}
          className="mx-4 mt-3 rounded-xl px-3 py-3 bg-mtn"
        >
          <Text className="text-xs font-semibold text-ink">{t.history.pendingBanner}</Text>
        </Pressable>
      ) : null}

      <FlatList
        data={tx.data ?? []}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => <TransactionRow tx={item} onPress={(t) => router.push(`/ussd-session/${t.id}`)} />}
        ItemSeparatorComponent={() => <View className="h-px bg-line ml-4" />}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        refreshControl={<RefreshControl refreshing={tx.isRefetching} onRefresh={() => tx.refetch()} />}
        ListEmptyComponent={
          <View className="items-center pt-16">
            <Text className="text-sm text-ink-soft">{t.history.empty}</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/\(tabs\)/history.tsx
git commit -m "feat(history): tab with filters, pending banner, transaction list"
```

---

## Task 27: Settings tab

**Files:**
- Create: `src/app/(tabs)/settings.tsx`

- [ ] **Step 1: Create Settings**

```tsx
import React from 'react';
import { SafeAreaView, ScrollView, View, Text, Switch, Pressable } from 'react-native';
import Constants from 'expo-constants';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { repos } from '@/repositories';
import { NetworkPill } from '@/components/network-pill';
import { t } from '@/i18n/en';

export default function Settings() {
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: ['settings'], queryFn: () => repos().settings.get() });
  const wallets = useQuery({ queryKey: ['wallets'], queryFn: () => repos().wallets.list() });

  const toggle = async (value: boolean) => {
    await repos().settings.update({ biometricLock: value });
    queryClient.invalidateQueries({ queryKey: ['settings'] });
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <View>
          <Text className="text-lg font-bold text-ink">{t.settings.title}</Text>
        </View>

        <View className="rounded-2xl bg-canvas-muted p-4">
          <Text className="text-sm font-semibold text-ink mb-3">{t.settings.wallets}</Text>
          <View className="gap-2">
            {(wallets.data ?? []).map((w) => (
              <View key={w.id} className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <NetworkPill network={w.network} />
                  <Text className="text-sm text-ink">{w.msisdn.replace(/^233/, '0')}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View className="rounded-2xl bg-canvas-muted p-4 flex-row items-center justify-between">
          <Text className="text-sm text-ink">{t.settings.biometric}</Text>
          <Switch value={settings.data?.biometricLock ?? false} onValueChange={toggle} />
        </View>

        <View className="rounded-2xl bg-canvas-muted p-4">
          <Text className="text-xs uppercase text-ink-soft">{t.settings.appVersion}</Text>
          <Text className="text-sm text-ink mt-1">{Constants.expoConfig?.version ?? '0.0.0'}</Text>
        </View>

        <View className="rounded-2xl bg-canvas-muted p-4">
          <Text className="text-xs text-ink-soft">{t.settings.privacy}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/\(tabs\)/settings.tsx
git commit -m "feat(settings): tab with wallets, biometric toggle, version"
```

---

## Task 28: Send Money — entry / network select

**Files:**
- Create: `src/app/send-money/_layout.tsx`
- Create: `src/app/send-money/index.tsx`

- [ ] **Step 1: Create Send Money layout (wraps gate)**

Create `src/app/send-money/_layout.tsx`:

```tsx
import React from 'react';
import { Stack } from 'expo-router';
import { SendMoneyGate } from '@/features/send-money/send-money-gate';

export default function SendMoneyLayout() {
  return (
    <SendMoneyGate>
      <Stack screenOptions={{ headerShown: false }} />
    </SendMoneyGate>
  );
}
```

- [ ] **Step 2: Create network-select entry**

Create `src/app/send-money/index.tsx`:

```tsx
import React from 'react';
import { SafeAreaView, View, Text, Pressable } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { repos } from '@/repositories';
import { NETWORKS } from '@/constants/networks';
import { t } from '@/i18n/en';

export default function SendMoneyEntry() {
  const router = useRouter();
  const wallets = useQuery({ queryKey: ['wallets'], queryFn: () => repos().wallets.list() });

  // If user has exactly one wallet, skip network select.
  React.useEffect(() => {
    if (wallets.data && wallets.data.length === 1) {
      router.replace(`/send-money/recipient?walletId=${wallets.data[0].id}`);
    }
  }, [wallets.data, router]);

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <View className="flex-1 px-6 pt-10 gap-6">
        <Text className="text-2xl font-bold text-ink">{t.sendMoney.title}</Text>
        <Text className="text-sm text-ink-soft">{t.sendMoney.sourceWallet}</Text>
        <View className="gap-3">
          {(wallets.data ?? []).map((w) => {
            const meta = NETWORKS[w.network];
            return (
              <Pressable
                key={w.id}
                onPress={() => router.push(`/send-money/recipient?walletId=${w.id}`)}
                className="rounded-2xl px-4 py-5 flex-row items-center justify-between"
                style={{ backgroundColor: meta.baseColor }}
              >
                <View>
                  <Text className="font-semibold" style={{ color: meta.inkColor }}>{meta.label}</Text>
                  <Text className="text-xs mt-1 opacity-70" style={{ color: meta.inkColor }}>
                    {w.msisdn.replace(/^233/, '0')}
                  </Text>
                </View>
                <Text className="text-2xl" style={{ color: meta.inkColor }}>→</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/send-money/_layout.tsx src/app/send-money/index.tsx
git commit -m "feat(send-money): entry/network-select screen + iOS gate wiring"
```

---

## Task 29: Send Money — recipient & amount form

**Files:**
- Create: `src/app/send-money/recipient.tsx`

- [ ] **Step 1: Create form screen**

```tsx
import React, { useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, TextInput, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { repos } from '@/repositories';
import { normalizeMsisdnGh, validateMsisdnGh, validateAmountPesewas } from '@/flow-engine/validators';
import { NETWORKS } from '@/constants/networks';
import { t } from '@/i18n/en';

export default function Recipient() {
  const router = useRouter();
  const { walletId } = useLocalSearchParams<{ walletId: string }>();
  const wallet = useQuery({
    queryKey: ['wallet', walletId],
    queryFn: () => repos().wallets.findById(walletId!),
    enabled: !!walletId,
  });

  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [reference, setReference] = useState('');
  const [phoneErr, setPhoneErr] = useState('');
  const [amountErr, setAmountErr] = useState('');

  const onProceed = () => {
    const norm = normalizeMsisdnGh(phone);
    if (!norm || !validateMsisdnGh(phone).ok) {
      setPhoneErr(t.errors.invalidPhone);
      return;
    }
    const cedis = parseFloat(amountText);
    if (!Number.isFinite(cedis) || cedis <= 0) {
      setAmountErr(t.errors.invalidAmount);
      return;
    }
    if (Math.round(cedis * 100) % 100 !== 0) {
      setAmountErr(t.errors.fractionalNotSupported);
      return;
    }
    const pesewas = Math.round(cedis * 100);
    if (!validateAmountPesewas(pesewas).ok) {
      setAmountErr(t.errors.invalidAmount);
      return;
    }
    router.push({
      pathname: '/send-money/review',
      params: {
        walletId: walletId!,
        recipient: norm,
        recipientName: name,
        amountPesewas: String(pesewas),
        reference,
      },
    });
  };

  if (!wallet.data) return null;
  const meta = NETWORKS[wallet.data.network];

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView className="flex-1" contentContainerStyle={{ padding: 24, gap: 20, paddingBottom: 48 }}>
        <View className="rounded-2xl px-4 py-3" style={{ backgroundColor: meta.baseColor }}>
          <Text className="text-xs opacity-70" style={{ color: meta.inkColor }}>{meta.label}</Text>
          <Text className="font-semibold" style={{ color: meta.inkColor }}>{wallet.data.msisdn.replace(/^233/, '0')}</Text>
        </View>

        <Text className="text-2xl font-bold text-ink">{t.sendMoney.enterReceiver}</Text>

        <View className="gap-2">
          <Text className="text-xs uppercase text-ink-soft">{t.sendMoney.recipient}</Text>
          <TextInput
            placeholder="0244 123 456"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={(v) => { setPhone(v.replace(/\s/g, '')); setPhoneErr(''); }}
            className="rounded-xl border border-line px-4 py-3 text-ink text-base"
          />
          {phoneErr ? <Text className="text-xs text-danger">{phoneErr}</Text> : null}
        </View>

        <View className="gap-2">
          <Text className="text-xs uppercase text-ink-soft">Name (optional)</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            className="rounded-xl border border-line px-4 py-3 text-ink text-base"
          />
        </View>

        <View className="gap-2">
          <Text className="text-xs uppercase text-ink-soft">{t.sendMoney.amount}</Text>
          <TextInput
            placeholder="50"
            keyboardType="number-pad"
            value={amountText}
            onChangeText={(v) => { setAmountText(v); setAmountErr(''); }}
            className="rounded-xl border border-line px-4 py-3 text-ink text-base"
          />
          {amountErr ? <Text className="text-xs text-danger">{amountErr}</Text> : null}
        </View>

        <View className="gap-2">
          <Text className="text-xs uppercase text-ink-soft">{t.sendMoney.reference}</Text>
          <TextInput
            value={reference}
            onChangeText={setReference}
            className="rounded-xl border border-line px-4 py-3 text-ink text-base"
          />
        </View>

        <Pressable onPress={onProceed} className="rounded-xl py-4 items-center bg-ink mt-4">
          <Text className="text-white font-semibold">{t.sendMoney.proceed}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/send-money/recipient.tsx
git commit -m "feat(send-money): recipient + amount form with validation"
```

---

## Task 30: Send Money — review and start session

**Files:**
- Create: `src/app/send-money/review.tsx`

- [ ] **Step 1: Create review screen**

```tsx
import React, { useState } from 'react';
import { SafeAreaView, View, Text, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { repos } from '@/repositories';
import { prepare } from '@/features/send-money/orchestrator';
import { NETWORKS } from '@/constants/networks';
import { useSessionStore } from '@/stores/session.store';
import { t } from '@/i18n/en';

export default function Review() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    walletId: string;
    recipient: string;
    recipientName: string;
    amountPesewas: string;
    reference: string;
  }>();
  const setActive = useSessionStore((s) => s.setActive);
  const [submitting, setSubmitting] = useState(false);

  const wallet = useQuery({
    queryKey: ['wallet', params.walletId],
    queryFn: () => repos().wallets.findById(params.walletId!),
    enabled: !!params.walletId,
  });

  const onConfirm = async () => {
    if (!wallet.data) return;
    setSubmitting(true);
    const result = await prepare({
      network: wallet.data.network,
      sourceWalletId: wallet.data.id,
      recipientMsisdn: params.recipient!,
      recipientName: params.recipientName || null,
      amountPesewas: Number(params.amountPesewas),
      reference: params.reference || null,
    });
    setSubmitting(false);
    if (!result.ok) {
      Alert.alert('Could not prepare transfer', result.reason);
      return;
    }
    setActive(result.transaction.id);
    router.replace({
      pathname: '/ussd-session/[id]',
      params: { id: result.transaction.id, code: result.encodedCode },
    });
  };

  if (!wallet.data) return null;
  const meta = NETWORKS[wallet.data.network];
  const cedi = (Number(params.amountPesewas) / 100).toFixed(2);

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <View className="flex-1 px-6 pt-10 gap-5">
        <Text className="text-2xl font-bold text-ink">{t.sendMoney.review}</Text>

        <View className="rounded-2xl p-5 gap-3 bg-canvas-muted">
          <Row label="From" value={`${meta.label} • ${wallet.data.msisdn.replace(/^233/, '0')}`} />
          <Row label="To" value={(params.recipient ?? '').replace(/^233/, '0')} />
          {params.recipientName ? <Row label="Recipient name" value={params.recipientName} /> : null}
          <Row label="Amount" value={`GHS ${cedi}`} />
          {params.reference ? <Row label="Reference" value={params.reference} /> : null}
        </View>

        <Pressable
          disabled={submitting}
          onPress={onConfirm}
          className={`rounded-xl py-4 items-center ${submitting ? 'bg-line' : 'bg-ink'}`}
        >
          <Text className="text-white font-semibold">{submitting ? '…' : t.sendMoney.proceed}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between">
      <Text className="text-xs uppercase text-ink-soft">{label}</Text>
      <Text className="text-sm font-medium text-ink">{value}</Text>
    </View>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/send-money/review.tsx
git commit -m "feat(send-money): review screen wiring orchestrator prepare()"
```

---

## Task 31: USSD Session screen

**Files:**
- Create: `src/app/ussd-session/[id].tsx`

- [ ] **Step 1: Create session screen**

```tsx
import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, Pressable, Alert, AppState, AppStateStatus } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { repos } from '@/repositories';
import { dial, recordOutcome } from '@/features/send-money/orchestrator';
import { OutcomePicker } from '@/components/outcome-picker';
import { useSessionStore } from '@/stores/session.store';
import { t } from '@/i18n/en';

type Phase = 'ready' | 'dialing' | 'awaiting-outcome' | 'done';

export default function UssdSession() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id, code } = useLocalSearchParams<{ id: string; code?: string }>();
  const sessionStore = useSessionStore();
  const [phase, setPhase] = useState<Phase>('ready');

  const tx = useQuery({
    queryKey: ['tx', id],
    queryFn: () => repos().transactions.findById(id!),
    enabled: !!id,
  });

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s: AppStateStatus) => {
      if (s === 'active' && phase === 'dialing') setPhase('awaiting-outcome');
    });
    return () => sub.remove();
  }, [phase]);

  const onStart = async () => {
    if (!code || !id) return;
    setPhase('dialing');
    const result = await dial(id, code);
    if (!result.ok) {
      Alert.alert('Could not dial', result.result.kind);
      setPhase('ready');
    }
    // We do NOT auto-flip to awaiting-outcome here; the AppState foreground listener does it
    // because the user has been kicked into the system USSD dialog.
  };

  const onOutcome = async (
    o:
      | { status: 'success' }
      | { status: 'cancelled' }
      | { status: 'failed'; failureReasonCode: import('@/domain/transaction').FailureReasonCode; failureReasonText: string | null },
  ) => {
    if (!id) return;
    await recordOutcome(id, o);
    sessionStore.clear();
    await queryClient.invalidateQueries({ queryKey: ['transactions'] });
    setPhase('done');
    router.replace('/(tabs)/history');
  };

  if (!tx.data) return null;

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <View className="flex-1 px-6 pt-10 gap-6">
        <View className="rounded-2xl bg-canvas-muted p-5">
          <Text className="text-xs uppercase text-ink-soft">{t.session.sessionActive}</Text>
          <Text className="text-base text-ink mt-2">{t.session.instructions}</Text>
        </View>

        <View className="rounded-2xl border border-line p-5 gap-2">
          <Text className="text-xs uppercase text-ink-soft">Reference</Text>
          <Text className="text-base font-mono text-ink">{tx.data.clientRef}</Text>
          <Text className="text-xs uppercase text-ink-soft mt-2">Recipient</Text>
          <Text className="text-base text-ink">{tx.data.recipientMsisdn.replace(/^233/, '0')}</Text>
          <Text className="text-xs uppercase text-ink-soft mt-2">Amount</Text>
          <Text className="text-base text-ink">GHS {(tx.data.amountPesewas / 100).toFixed(2)}</Text>
        </View>

        {phase === 'ready' ? (
          <Pressable onPress={onStart} className="rounded-xl py-4 items-center bg-ink">
            <Text className="text-white font-semibold">{t.session.startSession}</Text>
          </Pressable>
        ) : phase === 'dialing' ? (
          <View className="items-center">
            <Text className="text-sm text-ink-soft">Dialing…</Text>
          </View>
        ) : phase === 'awaiting-outcome' ? (
          <OutcomePicker onSubmit={onOutcome} />
        ) : null}
      </View>
    </SafeAreaView>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/ussd-session/
git commit -m "feat(session): USSD session screen with dial + outcome flow"
```

---

## Task 32: Resume-detection — surface pending tx on app focus

**Files:**
- Modify: `src/app/_layout.tsx`

- [ ] **Step 1: Add an effect that listens for AppState 'active' and pops the most recent pending tx onto the session route**

In the `RootLayout` component (after providers), add a `PendingTxResumer` mounted alongside `RootRouterGate`:

```tsx
function PendingTxResumer() {
  const router = useRouter();
  useEffect(() => {
    const check = async () => {
      const pending = await repos().transactions.listRecentPending(15 * 60 * 1000);
      if (pending[0]) router.push(`/ussd-session/${pending[0].id}`);
    };
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    return () => sub.remove();
  }, [router]);
  return null;
}
```

Import `AppState` from `react-native` and `repos` from `@/repositories`. Mount it inside the `ThemeProvider` next to `<RootRouterGate />`. Don't auto-redirect during onboarding — guard with `useSegments` if needed:

```tsx
function PendingTxResumer() {
  const router = useRouter();
  const segments = useSegments();
  useEffect(() => {
    const check = async () => {
      if (segments[0] === '(onboarding)') return;
      const pending = await repos().transactions.listRecentPending(15 * 60 * 1000);
      if (pending[0]) router.push(`/ussd-session/${pending[0].id}`);
    };
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    return () => sub.remove();
  }, [router, segments]);
  return null;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/_layout.tsx
git commit -m "feat(session): resume pending USSD tx when app returns to foreground"
```

---

## Task 33: Manual test checklist + README updates

**Files:**
- Create: `docs/manual-test-checklist.md`
- Modify: `README.md`

- [ ] **Step 1: Write the manual test checklist**

```markdown
# MoMoHub manual test checklist (run before each release)

## Device matrix (minimum)

- [ ] Samsung Galaxy A-series (One UI 6+, Android 14)
- [ ] Tecno Spark (HiOS, Android 13/14)
- [ ] Google Pixel (stock Android 14+)

For each device:

## Onboarding

- [ ] Fresh install opens to network select
- [ ] Selecting MTN only → MSISDN entry shows only MTN field
- [ ] Selecting both → MSISDN entry shows both fields
- [ ] Invalid phone shows inline error and blocks continue
- [ ] Valid phones save and navigate to biometric
- [ ] Biometric "Enable" prompts hardware, success persists, skip persists too

## Dashboard

- [ ] Total balance = sum of manual balances
- [ ] Tap wallet card → balance edit sheet opens
- [ ] Save updates total and `manual_balance_updated_at`
- [ ] Quick action tiles: Send opens send-money; others show toast

## Send Money happy path

- [ ] Pick network → form opens
- [ ] Enter recipient + amount → review shows everything
- [ ] Tap Proceed → session screen → tap Start session
- [ ] Native USSD dialog appears with prefilled menu choices
- [ ] Enter PIN → carrier confirms → return to app
- [ ] Outcome picker visible
- [ ] Tap Success → tx becomes `success` in History

## Send Money — error paths

- [ ] First dial: permission prompt appears, deny → tx marked `cancelled` with reason `permission-denied`
- [ ] Remove SIM → Send Money form still opens, but dial fails with "no-sim"
- [ ] Backgrounded after dial → returning shows outcome picker
- [ ] Force-close after dial → next launch surfaces pending banner in History tab
- [ ] Fractional amount (50.50) → blocked at form with explainer
- [ ] Foreign number (+1...) → blocked at form
- [ ] Fail outcome → reason picker → details flow → tx logged with `failed`

## History

- [ ] Filter by MTN shows MTN tx only
- [ ] Filter by Telecel shows Telecel tx only
- [ ] Empty state visible on fresh install
- [ ] Pending banner clickable, lands on the right session screen

## Settings

- [ ] Biometric toggle on/off persists across app restart
- [ ] App version matches `expo.version` in app.json

## iOS shell

- [ ] App installs and opens on iOS
- [ ] Onboarding works (no USSD)
- [ ] Dashboard / Services / History / Settings render
- [ ] Send Money tab/tile shows "Android required" gate
- [ ] No crashes when tapping any Send Money entrypoint
```

- [ ] **Step 2: Append a section to `README.md`**

Add at the bottom of the existing README:

```markdown
## MoMoHub

This project is the **MoMoHub** MVP — an offline-first Android-primary mobile money
assistant that wraps USSD flows for MTN MoMo and Telecel Cash in Ghana.

- Design spec: `docs/superpowers/specs/2026-05-17-momohub-mvp-design.md`
- Implementation plan: `docs/superpowers/plans/2026-05-17-momohub-mvp.md`
- Manual test checklist: `docs/manual-test-checklist.md`

### Quick start

```bash
pnpm install
pnpm test              # vitest pure & repo tests
pnpm typecheck

# Android dev (requires EAS dev client build, not Expo Go)
pnpm expo prebuild
pnpm expo run:android
```

### USSD flow configs

Carrier flows live in `src/carriers/*.flows.ts` as JSON-only configs.
Adding a new flow does not require engine changes.
```

- [ ] **Step 3: Commit**

```bash
git add docs/manual-test-checklist.md README.md
git commit -m "docs: add manual test checklist and MoMoHub README section"
```

---

## Task 34: Verify the full app boots — typecheck + tests + dev build

**Files:** none (verification only)

- [ ] **Step 1: Typecheck**

Run: `pnpm typecheck`
Expected: zero errors. Fix any imports / paths the implementation revealed.

- [ ] **Step 2: Run all tests**

Run: `pnpm test`
Expected: all green. Should be ~30+ tests across validators, build-ussd-code, registry, wallets/transactions/sessions/settings repos.

- [ ] **Step 3: Prebuild and install on Android device**

```bash
pnpm expo prebuild --clean
pnpm expo run:android
```

Expected: app installs as a custom dev client, opens to the splash, then onboarding (fresh install).

- [ ] **Step 4: Walk the happy path on a real device**

Run through Send Money once using a real (low-value) MTN MoMo account. Confirm:
- Permission prompt appears
- Chained USSD dials successfully
- PIN entry happens in native dialog
- App resumes to outcome picker
- Success tx appears in History

If the chained code fails for the test device's MTN account region:
- mark the tx with reason `chained-not-supported`
- add a follow-up note in `docs/manual-test-checklist.md` describing the failure
- do NOT block the MVP commit — fallback design lives in Task 6's flow config notes

- [ ] **Step 5: Commit any post-verification fixes**

```bash
git add -A
git commit -m "fix: post-verification adjustments"
```

(If nothing to fix, skip.)

---

## Final notes

- This plan delivers the Send Money + History MVP as specified. No backend, no Accessibility Service, no airtime/bill/cash-out flows — those are deferred sub-projects with their own design docs.
- The implementer should re-fetch SDK 55 docs at each native-dependent task. APIs may have shifted between when this plan was written and when it runs.
- Every commit should pass `pnpm typecheck` and `pnpm test`. CI can be added later (out of MVP scope) but is trivial: a GitHub Action with the same two commands.
- The biggest single risk is per-OEM USSD-chaining behaviour. The device matrix in Task 34 catches that early; the flow config can be split per-region as new sub-projects.
