import React, { useState } from 'react';
import { Modal, View, Text, TextInput, Pressable } from 'react-native';
import type { Wallet } from '@/domain/wallet';
import { NETWORKS } from '@/constants/networks';

export function BalanceEditSheet({
  wallet,
  open,
  onClose,
  onSave,
}: {
  wallet: Wallet | null;
  open: boolean;
  onClose: () => void;
  onSave: (walletId: string, pesewas: number) => Promise<void>;
}) {
  const [value, setValue] = useState<string>('');
  if (!wallet) return null;
  const meta = NETWORKS[wallet.network];
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}>
        <View className="rounded-t-3xl p-6 gap-3" style={{ backgroundColor: '#FFFFFF' }}>
          <Text className="text-xs uppercase opacity-60" style={{ color: '#1A1A1A' }}>
            {meta.label}
          </Text>
          <Text className="text-lg font-semibold" style={{ color: '#1A1A1A' }}>
            Update balance
          </Text>
          <Text className="text-xs" style={{ color: '#6B6B70' }}>
            In cedis. Decimals are stored as pesewas.
          </Text>
          <TextInput
            keyboardType="decimal-pad"
            placeholder="e.g. 1240.50"
            value={value}
            onChangeText={setValue}
            className="rounded-xl px-4 py-3 text-lg"
            style={{ borderWidth: 1, borderColor: '#E5E5EA', color: '#1A1A1A' }}
          />
          <View className="flex-row gap-2 mt-2">
            <Pressable
              onPress={onClose}
              className="flex-1 rounded-xl py-3 items-center"
              style={{ borderWidth: 1, borderColor: '#E5E5EA' }}
            >
              <Text style={{ color: '#1A1A1A' }}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={async () => {
                const cedis = parseFloat(value);
                if (!Number.isFinite(cedis) || cedis < 0) return;
                const pesewas = Math.round(cedis * 100);
                await onSave(wallet.id, pesewas);
                onClose();
              }}
              className="flex-1 rounded-xl py-3 items-center"
              style={{ backgroundColor: meta.baseColor }}
            >
              <Text style={{ color: meta.inkColor }} className="font-semibold">
                Save
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
