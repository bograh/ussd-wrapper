# MoMoHub

**MoMoHub** is an offline-first Android-primary mobile money assistant that wraps USSD flows
for **MTN MoMo** and **Telecel Cash** in Ghana. The app pre-fills every step of a USSD code
up to the PIN prompt, then hands off to the carrier's native USSD dialog. The MoMo PIN is
never typed into MoMoHub.

- **Design spec:** [`docs/superpowers/specs/2026-05-17-momohub-mvp-design.md`](docs/superpowers/specs/2026-05-17-momohub-mvp-design.md)
- **Implementation plan:** [`docs/superpowers/plans/2026-05-17-momohub-mvp.md`](docs/superpowers/plans/2026-05-17-momohub-mvp.md)
- **Manual test checklist:** [`docs/manual-test-checklist.md`](docs/manual-test-checklist.md)

## Architecture

```
UI (Expo Router + RN + NativeWind)
  └─ Application (orchestrators, app-lock, onboarding-status)
      └─ Domain & service layer
          ├─ flow-engine    pure code: buildUssdCode, validators, registry
          ├─ carriers/      MTN + Telecel flow configs (JSON)
          ├─ repositories/  wallets, transactions, sessions, settings
          └─ db/            Drizzle schema + expo-sqlite
      └─ Platform adapters
          └─ modules/ussd-dialer
              ├─ android    Kotlin: Intent.ACTION_CALL with CALL_PHONE
              └─ ios        Swift stub (returns unsupported-platform)
```

## Quick start

```bash
pnpm install
pnpm test              # vitest pure & repo tests
pnpm typecheck

# Android dev (custom dev client — Expo Go cannot run the native module)
pnpm expo prebuild --clean
pnpm expo run:android
```

## USSD flow configs

Carrier flows live in `src/carriers/*.flows.ts` as JSON-only configs. Adding a new flow
does not require engine changes — just append a new flow to the registry.

```ts
export const MTN_SEND_TO_MOMO_USER: UssdFlow = {
  id: 'mtn.send-to-momo-user',
  network: 'mtn',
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
```

## Constraints worth knowing

- **No PIN ever stored.** Carrier asks for it in its native USSD dialog.
- **Android only** for Send Money. iOS shell installs and shows history/settings only.
- **Custom dev client required** — `expo run:android` builds it. Expo Go won't work.
- **Outcome is user-confirmed**, not scraped from the carrier dialog. Honest and survives Play Store review.

## Next sub-projects (not in this MVP)

- Buy Airtime / Pay Bill / Cash Out flows
- Multi-account per network
- Accessibility Service for full USSD automation (Phase 2 research)
- Go backend + cross-device sync
- Twi/Ewe localization
