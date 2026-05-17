import React from 'react';
import { View, Text } from 'react-native';
import type { NetworkProvider } from '@/domain/network';
import { NETWORKS } from '@/constants/networks';

export function NetworkPill({
  network,
  size = 'sm',
}: {
  network: NetworkProvider;
  size?: 'sm' | 'md';
}) {
  const meta = NETWORKS[network];
  const padX = size === 'sm' ? 'px-2.5' : 'px-3';
  const padY = size === 'sm' ? 'py-1' : 'py-1.5';
  const text = size === 'sm' ? 'text-xs' : 'text-sm';
  return (
    <View
      className={`flex-row items-center rounded-full ${padX} ${padY}`}
      style={{ backgroundColor: meta.baseColor }}
    >
      <Text className={`font-semibold ${text}`} style={{ color: meta.inkColor }}>
        {meta.shortLabel}
      </Text>
    </View>
  );
}
