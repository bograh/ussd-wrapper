import type { UssdFlow } from '@/domain/ussd-flow';
import type { NetworkProvider } from '@/domain/network';
import { MTN_FLOWS } from '@/carriers/mtn.flows';
import { TELECEL_FLOWS } from '@/carriers/telecel.flows';

const ALL_FLOWS: readonly UssdFlow[] = [...MTN_FLOWS, ...TELECEL_FLOWS];

export function getFlowById(id: string): UssdFlow | undefined {
  return ALL_FLOWS.find((f) => f.id === id);
}

export function getFlowsByNetwork(network: NetworkProvider): UssdFlow[] {
  return ALL_FLOWS.filter((f) => f.network === network);
}

export function getSendMoneyFlow(network: NetworkProvider): UssdFlow {
  const id = network === 'mtn' ? 'mtn.send-to-momo-user' : 'telecel.send-to-telecel-user';
  const flow = getFlowById(id);
  if (!flow) throw new Error(`Send-money flow missing for network ${network}`);
  return flow;
}
