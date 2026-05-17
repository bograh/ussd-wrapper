import React from 'react';
import { View, Text, Pressable } from 'react-native';
import type { Transaction, TransactionStatus } from '@/domain/transaction';
import { NetworkPill } from './network-pill';

const statusColor: Record<TransactionStatus, string> = {
  pending: '#B58900',
  success: '#0E7C3A',
  failed: '#C0392B',
  cancelled: '#6B6B70',
};

export function TransactionRow({
  tx,
  onPress,
}: {
  tx: Transaction;
  onPress?: (t: Transaction) => void;
}) {
  return (
    <Pressable
      onPress={() => onPress?.(tx)}
      className="flex-row items-center justify-between px-4 py-3 bg-white active:opacity-80"
    >
      <View className="flex-1">
        <View className="flex-row items-center gap-2">
          <NetworkPill network={tx.network} />
          <Text className="text-sm font-medium" style={{ color: '#1A1A1A' }}>
            {tx.recipientMsisdn.replace(/^233/, '0')}
          </Text>
        </View>
        <Text className="text-xs mt-1" style={{ color: '#6B6B70' }}>
          {tx.clientRef}
        </Text>
      </View>
      <View className="items-end">
        <Text className="text-sm font-semibold" style={{ color: '#1A1A1A' }}>
          GHS {(tx.amountPesewas / 100).toFixed(2)}
        </Text>
        <Text className="text-xs mt-1" style={{ color: statusColor[tx.status] }}>
          {tx.status}
        </Text>
      </View>
    </Pressable>
  );
}
