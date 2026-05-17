# MoMoHub MVP — Design

**Date:** 2026-05-17
**Status:** Approved, ready for plan
**Scope:** First sub-project of the broader MoMoHub product. Subsequent sub-projects (airtime, bills, cash-out, multi-account, Accessibility-Service automation, Go backend + sync) get their own design docs.

---

## 1. Product summary

MoMoHub is an offline-first Android-primary mobile money assistant that wraps USSD flows for MTN MoMo and Telecel Cash in Ghana. The MVP delivers a single end-to-end transaction (Send Money), local transaction history, and the foundational architecture that every later feature plugs into.

The MoMo PIN is **never** entered into MoMoHub. The app pre-fills every step of a USSD code *up to* the PIN prompt; the user types the PIN into the carrier's native USSD dialog. This is non-negotiable for security and Play Store approval.

## 2. Decisions (locked)

| Area | Decision | Rationale |
|---|---|---|
| First sub-project | MVP: Send Money + History, chained USSD, no automation | Ships fast, survives Play review, foundation for later |
| Platforms | Android primary; iOS as read-only shell | USSD is fundamentally Android; iOS shell adds minimal cost when feature-gated |
| Build workflow | Expo Dev Client + EAS Build | Needed for `CALL_PHONE`, custom native module, NativeWind v4 |
| State management | Zustand + TanStack Query | Zustand for UI/session state; TanStack Query over the local repo for cached reactive reads |
| Persistence | `expo-sqlite` + Drizzle ORM | Type-safe queries, easy migrations, suits filterable lists |
| Styling | NativeWind v4 (Tailwind) | Matches reference image's tight visual rhythm; works on SDK 55 with Dev Client |
| Backend | None in MVP | Offline-first means local-only is the actual goal |
| Accounts | One wallet per network maximum | Data model still uses `wallets[]` so multi-account is additive later |
| App lock | Optional biometric via `expo-local-authentication` | Protects local history/recipients; never the MoMo PIN |
| USSD pre-fill | Chain every step up to PIN | One tap + PIN entry per transaction |
| USSD execution | Custom Expo native module wrapping `Intent.ACTION_CALL` | Auto-dial in one tap; foundation for Phase 2 automation |
| Services tab | Wire-framed grid; only Send Money tile functional | Visual breadth without scope creep |
| Animated splash | Restyle existing `AnimatedSplashOverlay` with MoMoHub mark | Component already scaffolded |

## 3. Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  UI Layer (Expo Router + React Native + NativeWind)             │
│                                                                  │
│  app/                                                            │
│   ├─ (onboarding)/   network-select, msisdn-entry, biometric    │
│   ├─ (tabs)/         home, services, history, settings          │
│   ├─ send-money/     network, recipient, amount, review         │
│   └─ ussd-session/   session-active screen, outcome confirm     │
└─────────────────────────────────────────────────────────────────┘
            │ Zustand stores  /  TanStack Query hooks
            ▼
┌─────────────────────────────────────────────────────────────────┐
│  Application Layer                                              │
│                                                                  │
│  features/send-money/     orchestrator: validate → build code   │
│                           → start session → log → handle outcome│
│  features/history/        query/filter transactions             │
│  features/onboarding/     wallet & biometric setup              │
│  features/app-lock/       biometric prompt on launch            │
└─────────────────────────────────────────────────────────────────┘
            │
            ▼
┌─────────────────────────────────────────────────────────────────┐
│  Domain & Service Layer                                         │
│                                                                  │
│  domain/                  Transaction, Wallet, NetworkProvider, │
│                           UssdSession, UssdFlow (pure types)    │
│  flow-engine/             buildUssdCode(flow, inputs)           │
│                           validators, interpolation, registry   │
│  carriers/                mtn-momo.flows.ts, telecel.flows.ts   │
│                           (JSON configs, no logic)              │
│  services/                ussd.service.ts, transactions.repo.ts,│
│                           wallets.repo.ts, settings.repo.ts     │
└─────────────────────────────────────────────────────────────────┘
            │
            ▼
┌─────────────────────────────────────────────────────────────────┐
│  Platform Adapters                                              │
│                                                                  │
│  modules/ussd-dialer/     Kotlin (Android), Swift stub (iOS),   │
│                           TS wrapper                            │
│  db/                      expo-sqlite + Drizzle schemas         │
│  secure-store/            biometric token, settings flags       │
└─────────────────────────────────────────────────────────────────┘
```

### Boundaries

- **Domain types are pure.** No React, SQLite, or Expo imports. Trivially unit-testable.
- **`flow-engine`** owns USSD-string interpolation. Knows nothing about Android or React. New flows = new JSON; no engine changes.
- **`carriers/`** = JSON-only configs. Each file holds one flow per service (`mtn.send-to-momo-user`, etc.). Easy to OTA-ship new flows later.
- **`services/`** = repository pattern. UI never touches SQLite directly. Lets us swap in a remote sync adapter later without changing UI.
- **`modules/ussd-dialer`** = local Expo Module in the repo. Android implementation is real; iOS is a stub that throws so the iOS shell compiles but Send Money is feature-gated off.

## 4. Data model (SQLite via Drizzle)

```ts
wallets {
  id: uuid (pk)
  network: 'mtn' | 'telecel'
  msisdn: text                                  // E.164, '233244XXXXXX'
  display_name: text | null
  manual_balance: integer | null                // pesewas, user-entered
  manual_balance_updated_at: timestamp | null
  created_at, updated_at
}

transactions {
  id: uuid (pk)
  client_ref: text (unique)                     // app-generated reference
  network: 'mtn' | 'telecel'
  source_wallet_id: uuid (fk → wallets.id)
  flow_id: text                                 // 'mtn.send-to-momo-user'
  recipient_msisdn: text
  recipient_name: text | null
  amount_pesewas: integer
  status: 'pending' | 'success' | 'failed' | 'cancelled'
  ussd_code_dialed: text                        // PIN never present
  failure_reason: text | null                   // user-selected enum + free text
  created_at, completed_at | null
}

ussd_sessions {
  id: uuid (pk)
  transaction_id: uuid (fk → transactions.id)
  started_at, ended_at | null
  outcome: 'success' | 'failed' | 'cancelled' | 'unknown'
}

settings { id (=1), biometric_lock: bool, default_network: text | null, ... }
```

**No `pin_hash` anywhere.** The MoMo PIN is typed into the carrier's native USSD dialog, never observed by MoMoHub.

## 5. USSD flow config

```ts
// carriers/mtn.flows.ts
export const MTN_SEND_TO_MOMO_USER: UssdFlow = {
  id: 'mtn.send-to-momo-user',
  network: 'mtn',
  label: 'Send to MoMo User',
  baseCode: '*170',
  steps: [
    { kind: 'menu',  value: '1' },                                    // Transfer Money
    { kind: 'menu',  value: '1' },                                    // MoMo User
    { kind: 'input', token: 'recipient_msisdn', validator: 'msisdn-gh' },
    { kind: 'input', token: 'amount_pesewas',   validator: 'amount-pesewas' },
    { kind: 'input', token: 'reference',        validator: 'reference', optional: true },
  ],
  terminator: 'pin-prompt',  // chain stops here; user handles PIN in native dialog
};
```

Build: `buildUssdCode(flow, inputs)` → `*170*1*1*0244XXXXXX*50*rent#` → URL-encode `#` as `%23` → hand to native module.

Validators are a small lookup table (`msisdn-gh`, `amount-pesewas`, `reference`). New carriers/flows require new JSON + existing validators.

## 6. Send Money data flow

1. User picks network, types `0244…` and `50.00`, taps **Proceed**.
2. UI calls `SendMoneyOrchestrator.submitSendMoney(form)`.
3. Orchestrator validates inputs, resolves flow id, calls `FlowEngine.buildUssdCode(...)`.
4. Orchestrator inserts a `transactions` row with `status='pending'` and a generated `client_ref`. **Row is created before dialing** so an OS-killed app still surfaces an unresolved tx on next launch.
5. Orchestrator opens a `ussd_sessions` row linked to the tx.
6. Router pushes `/ussd-session/<txId>`. The Session screen says "Ready to dial — tap Start session".
7. User taps **Start session** → orchestrator calls `UssdDialer.dial(encodedCode)`.
8. Native module checks `CALL_PHONE` permission (requesting if needed), fires `Intent.ACTION_CALL` with `tel:<encoded>` URI.
9. System dialer takes over; carrier returns the PIN prompt in its native USSD dialog. User types PIN, sees confirmation, returns to MoMoHub.
10. On the Session screen, user taps **Confirm outcome** and selects Success / Failed / Cancelled (plus reason picker for failures).
11. Orchestrator updates the tx and session rows, TanStack Query invalidates `tx-history`, router replaces to `/history`.

**Outcome is user-confirmed, not inferred.** We do not scrape the carrier dialog. Honest, robust across OEMs, Play-Store-safe.

## 7. Native module — `modules/ussd-dialer`

```ts
export type DialResult =
  | { kind: 'dialed' }
  | { kind: 'permission-denied' }
  | { kind: 'unsupported-platform' }
  | { kind: 'no-sim' }
  | { kind: 'unknown-error', message: string };

export interface UssdDialer {
  isAvailable(): Promise<boolean>;                  // false on iOS/web
  ensureCallPermission(): Promise<'granted' | 'denied'>;
  dial(ussdCode: string): Promise<DialResult>;
}
```

- **Android (Kotlin):** URL-encodes `#` as `%23`; `Intent(Intent.ACTION_CALL, Uri.parse("tel:$encoded"))` + `FLAG_ACTIVITY_NEW_TASK`. Manifest: `<uses-permission android:name="android.permission.CALL_PHONE"/>`.
- **iOS (Swift stub):** All methods return `unsupported-platform` / `false`.

iOS shell gates Send Money:

```ts
if (Platform.OS !== 'android') return <SendMoneyUnsupportedScreen />;
```

iOS Onboarding/Dashboard/History/Settings render normally; Services grid + Send Money tile show a banner explaining the platform limitation.

## 8. Error handling

| Source | Detection | UX |
|---|---|---|
| No `CALL_PHONE` permission | Native module returns `permission-denied` | Inline explainer + "Open settings" button. Tx → `cancelled`, reason `permission-denied`. |
| No SIM / no signal | `TelephonyManager` check before dial | Block dial, show "Insert an MTN/Telecel SIM to continue." Tx not created. |
| Wrong-network SIM | Read `MccMnc` (best-effort) | Soft warning, don't block. |
| USSD failure (`Connection problem`, wrong PIN, etc.) | User confirms `failed` on Session screen | Tx → `failed`, reason picker (`network-busy`, `wrong-pin`, `insufficient-balance`, `other`) + free text. |
| App backgrounded mid-USSD | `AppState` listener on Session screen | Tx stays `pending`; banner on resume offers to confirm outcome. |
| Chained code rejected by carrier | User reports `chained-not-supported` | Flow config gets a `fallbackMode: 'stepwise'` flag flippable via OTA later. |
| Dual SIM ambiguity | Android shows native SIM picker | We don't override OS behaviour. Onboarding mentions it. |
| Invalid MSISDN / amount | `flow-engine` validators | Inline field errors; submit disabled. |
| iOS user opens Send Money | `Platform.OS !== 'android'` gate | `SendMoneyUnsupportedScreen` with explainer. |

User-facing copy lives in `src/i18n/en.ts` (English only in MVP).

### Background/foreground transitions

The Session screen subscribes to `AppState`. On foreground, it queries `transactions WHERE status='pending' AND created_at > now - 10min` and surfaces the most recent unresolved tx so the user can confirm or cancel.

## 9. Testing

- **Pure functions:** `vitest`.
  - `flow-engine/buildUssdCode.test.ts` — every flow × validator edge cases.
  - `flow-engine/validators.test.ts` — Ghana MSISDN formats (`0244…`, `233244…`, `+233244…`), pesewas amounts, references.
- **Repositories vs in-memory SQLite** (Drizzle `:memory:`).
  - `transactions.repo.test.ts` — insert pending, update outcome, filter by network/date.
- **Native module mocked at JS boundary.** No Kotlin tests in MVP; device matrix below covers it.
- **Manual device matrix** documented in `docs/manual-test-checklist.md`:
  - Samsung A-series (One UI)
  - Tecno Spark (HiOS)
  - Pixel (stock Android)
  - 12 scripted manual flows run before each release.
- **CI:** GitHub Actions runs `tsc --noEmit`, `expo lint`, and the unit/repo tests on PRs. EAS Build produces nightly Android dev-client builds for device install.
- **No Detox in MVP.** Setup cost too high; manual checklist is the deliverable.

## 10. Screen inventory (MVP scope)

In scope, fully implemented:

- Onboarding: network select → MSISDN entry per network → optional biometric setup.
- Dashboard: total balance (sum of manual balances), per-network breakdown, last-sync timestamp, quick actions grid (only Send Money wired up; others toast "Coming soon"). Tapping a wallet card opens a small sheet to edit its manual balance — this also stamps `manual_balance_updated_at`, which feeds the "last sync" label.
- Send Money: network select → recipient form → amount → review → Session screen → outcome confirm.
- USSD Session: "Ready to dial" → "Session active" → outcome picker (Success/Failed/Cancelled + reason).
- History: list grouped by day, filter by network and date range, pull-to-refresh, tap row → detail.
- Settings: manage wallets, biometric toggle, app version, privacy note.
- Services tab: wire-framed grid matching reference image; only Send Money tile functional, others show "Coming soon" screen.

Animated splash: restyle existing `AnimatedSplashOverlay` with MoMoHub mark (red-on-yellow).

## 11. Out of scope (explicit deferral)

These are not silent gaps — each gets its own follow-up sub-project:

- Buy Airtime, Pay Bill, Cash Out flows
- Multi-account per network
- Accessibility Service / fully automated USSD
- Go backend + sync
- Contact picker
- Smart suggestions / recent recipients
- Twi/Ewe localization
- Push notifications, OTA updates pipeline
- Agent mode
- QR fallback
- iOS Send Money (will always be unsupported; not in any future scope)

## 12. Success criteria

- An Android user can complete a Send Money flow in ≤ 10 seconds of app-time (excluding the time spent in the native USSD dialog typing the PIN).
- USSD codes are never memorised by the user.
- The app boots and renders Dashboard offline on a low-end Android device (e.g., Tecno Spark, 2 GB RAM).
- iOS shell installs, opens, and shows History/Settings without crashing; Send Money is cleanly gated.
- Local DB survives app force-close: a pending tx is recoverable on next launch.

## 13. Open questions for implementation

These are not blockers for the plan — they get resolved during implementation by reading docs or device-testing.

- Exact `*170#` menu numbering for "Send to other network" (MTN → Telecel). MVP only ships `mtn.send-to-momo-user` and `telecel.send-to-telecel-user`; cross-network sends are not in MVP. To verify on a real device before adding to a later sub-project.
- Telecel Cash base code: `*110#` vs `*124#` vs both — to confirm against current Telecel Ghana docs at implementation time. (Telecel Ghana was formerly Vodafone Cash; menu structure may have changed.)
- Whether `Intent.ACTION_CALL` reliably dials USSD on Android 14+ MIUI / HiOS — to be verified on the device matrix.

## 14. References

- Expo SDK 55 docs: https://docs.expo.dev/versions/v55.0.0/ — must be read before writing any code (per project `AGENTS.md`).
- Drizzle ORM with `expo-sqlite`: https://orm.drizzle.team/docs/connect-expo-sqlite
- NativeWind v4 setup for Expo: https://www.nativewind.dev/v4/getting-started/expo
- Reference image (provided by user): `MoMoHub` mock with bright yellow / red accents, bottom-tab nav.
