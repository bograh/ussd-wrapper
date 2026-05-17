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
    expect(result.raw).toBe('*170*1*1*233244123456*50*rent#');
    expect(result.encoded).toBe('*170*1*1*233244123456*50*rent%23');
  });

  it('converts amount to whole-cedi format expected by MTN (pesewas → cedi)', () => {
    const result = buildUssdCode(MTN_SEND, {
      recipient_msisdn: '233244123456',
      amount_pesewas: 5000,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.raw).toMatch(/\*50[*#]/);
  });

  it('rejects fractional cedi amounts (USSD has no decimal support)', () => {
    const result = buildUssdCode(MTN_SEND, {
      recipient_msisdn: '233244123456',
      amount_pesewas: 5050,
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

  it('normalizes 0244 form to 233244 in the dialed code', () => {
    const result = buildUssdCode(MTN_SEND, {
      recipient_msisdn: '0244123456',
      amount_pesewas: 5000,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.raw).toContain('*233244123456*');
  });
});
