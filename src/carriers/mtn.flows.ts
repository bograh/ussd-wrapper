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
