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
