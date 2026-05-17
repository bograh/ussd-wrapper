import type { NetworkProvider } from '@/domain/network';

export type NetworkMeta = {
  id: NetworkProvider;
  label: string;
  shortLabel: string;
  baseColor: string;
  inkColor: string;
  baseCode: string;
};

export const NETWORKS: Record<NetworkProvider, NetworkMeta> = {
  mtn: {
    id: 'mtn',
    label: 'MTN MoMo',
    shortLabel: 'MTN',
    baseColor: '#FFCC00',
    inkColor: '#1A1A1A',
    baseCode: '*170#',
  },
  telecel: {
    id: 'telecel',
    label: 'Telecel Cash',
    shortLabel: 'Telecel',
    baseColor: '#E60000',
    inkColor: '#FFFFFF',
    baseCode: '*110#',
  },
};

export const NETWORK_IDS = ['mtn', 'telecel'] as const satisfies readonly NetworkProvider[];
