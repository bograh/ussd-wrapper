import type { UssdFlow, UssdStep, FlowInputs, ValidatorId } from '@/domain/ussd-flow';
import {
  validateMsisdnGh,
  validateAmountPesewas,
  validateReference,
  normalizeMsisdnGh,
} from './validators';

export type BuildResult =
  | { ok: true; raw: string; encoded: string }
  | { ok: false; reason: string };

type RenderOk = { ok: true; rendered: string };
type RenderFail = { ok: false; reason: string };

function validate(
  token: string,
  value: string | number,
  validator: ValidatorId,
): RenderOk | RenderFail {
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

type StepResult =
  | { ok: true; rendered: string; skip?: false }
  | { ok: true; skip: true; rendered?: undefined }
  | { ok: false; reason: string };

function renderStep(step: UssdStep, inputs: FlowInputs): StepResult {
  if (step.kind === 'menu') return { ok: true, rendered: step.value };
  const raw = inputs[step.token];
  const isMissing = raw === undefined || raw === null || raw === '';
  if (isMissing) {
    if (step.optional) return { ok: true, skip: true };
    return { ok: false, reason: `missing input: ${step.token}` };
  }
  return validate(step.token, raw, step.validator);
}

export function buildUssdCode(flow: UssdFlow, inputs: FlowInputs): BuildResult {
  const segments: string[] = [];
  const base = flow.baseCode.replace(/^\*/, '').replace(/#$/, '');
  segments.push(base);

  for (const step of flow.steps) {
    const s = renderStep(step, inputs);
    if (!s.ok) return { ok: false, reason: s.reason };
    if ('skip' in s && s.skip) continue;
    segments.push(s.rendered!);
  }

  const raw = '*' + segments.join('*') + '#';
  const encoded = raw.replace(/#/g, '%23');
  return { ok: true, raw, encoded };
}
