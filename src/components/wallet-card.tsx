import React from 'react';
import { Text, Pressable } from 'react-native';
import type { Wallet } from '@/domain/wallet';
import { NETWORKS } from '@/constants/networks';

function formatCedi(pesewas: number | null): string {
  if (pesewas == null) return '—';
  return (pesewas / 100).toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function WalletCard({
  wallet,
  onPress,
}: {
  wallet: Wallet;
  onPress?: (w: Wallet) => void;
}) {
  const meta = NETWORKS[wallet.network];
  return (
    <Pressable
      onPress={() => onPress?.(wallet)}
      className="rounded-2xl px-4 py-4 flex-1 active:opacity-80"
      style={{ backgroundColor: meta.baseColor }}
    >
      <Text className="text-xs font-medium opacity-70" style={{ color: meta.inkColor }}>
        {meta.label}
      </Text>
      <Text className="text-2xl font-bold mt-1" style={{ color: meta.inkColor }}>
        GHS {formatCedi(wallet.manualBalancePesewas)}
      </Text>
      <Text className="text-xs mt-2 opacity-70" style={{ color: meta.inkColor }}>
        {wallet.msisdn.replace(/^233/, '0')}
      </Text>
    </Pressable>
  );
}
