import { describe, it, expect } from 'vitest';
import {
  validateMsisdnGh,
  validateAmountPesewas,
  validateReference,
  normalizeMsisdnGh,
} from '@/flow-engine/validators';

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
  it('accepts 1', () => {
    expect(validateAmountPesewas(1).ok).toBe(true);
  });
  it('accepts 100000000', () => {
    expect(validateAmountPesewas(100000000).ok).toBe(true);
  });
  it('rejects 0', () => {
    expect(validateAmountPesewas(0).ok).toBe(false);
  });
  it('rejects negative', () => {
    expect(validateAmountPesewas(-1).ok).toBe(false);
  });
  it('rejects non-integer', () => {
    expect(validateAmountPesewas(1.5).ok).toBe(false);
  });
  it('rejects NaN', () => {
    expect(validateAmountPesewas(NaN).ok).toBe(false);
  });
});

describe('validateReference', () => {
  it('accepts empty (optional)', () => {
    expect(validateReference('').ok).toBe(true);
  });
  it('accepts alphanumeric up to 20 chars', () => {
    expect(validateReference('rent-may').ok).toBe(true);
  });
  it('rejects > 20 chars', () => {
    expect(validateReference('x'.repeat(21)).ok).toBe(false);
  });
  it('rejects USSD-significant chars', () => {
    expect(validateReference('a*b').ok).toBe(false);
    expect(validateReference('a#b').ok).toBe(false);
  });
});
