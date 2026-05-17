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
