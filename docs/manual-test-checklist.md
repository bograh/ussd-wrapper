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
