export type ValidationResult = { ok: true } | { ok: false; reason: string };

const MSISDN_GH_RE = /^(?:0|233|\+233)(20|23|24|25|26|27|28|29|30|50|54|55|56|57|59)\d{7}$/;

export function validateMsisdnGh(input: string): ValidationResult {
  if (!input) return { ok: false, reason: 'empty' };
  return MSISDN_GH_RE.test(input.trim())
    ? { ok: true }
    : { ok: false, reason: 'invalid-msisdn' };
}

export function normalizeMsisdnGh(input: string): string | null {
  if (!validateMsisdnGh(input).ok) return null;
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
