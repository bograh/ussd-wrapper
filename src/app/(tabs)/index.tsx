import React, { useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, Platform } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { repos } from '@/repositories';
import { WalletCard } from '@/components/wallet-card';
import { QuickActionTile } from '@/components/quick-action-tile';
import { BalanceEditSheet } from '@/components/balance-edit-sheet';
import { t } from '@/i18n/en';
import type { Wallet } from '@/domain/wallet';

export default function Dashboard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Wallet | null>(null);

  const wallets = useQuery({
    queryKey: ['wallets'],
    queryFn: () => repos().wallets.list(),
  });

  const total = (wallets.data ?? []).reduce(
    (acc, w) => acc + (w.manualBalancePesewas ?? 0),
    0,
  );

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#FFFFFF' }}>
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="px-4 pt-4 pb-2">
          <Text className="text-xs" style={{ color: '#6B6B70' }}>
            {t.dashboard.welcomeBack()}
          </Text>
        </View>

        <View className="mx-4 rounded-3xl p-5" style={{ backgroundColor: '#F5F5F7' }}>
          <Text
            className="text-xs font-semibold tracking-wider"
            style={{ color: '#6B6B70' }}
          >
            {t.dashboard.totalBalance}
          </Text>
          <Text className="text-3xl font-bold mt-1" style={{ color: '#1A1A1A' }}>
            GHS {(total / 100).toFixed(2)}
          </Text>
          <View className="flex-row gap-3 mt-4">
            {(wallets.data ?? []).map((w) => (
              <WalletCard key={w.id} wallet={w} onPress={setEditing} />
            ))}
          </View>
        </View>

        <View className="px-4 mt-6">
          <Text className="text-sm font-semibold mb-3" style={{ color: '#1A1A1A' }}>
            {t.dashboard.quickActions}
          </Text>
          <View className="flex-row gap-3">
            <QuickActionTile
              label="Send"
              emoji="💸"
              onPress={() => router.push('/send-money')}
            />
            <QuickActionTile label="Airtime" emoji="📱" disabled />
            <QuickActionTile label="Pay Bill" emoji="🧾" disabled />
            <QuickActionTile label="Cash Out" emoji="🏧" disabled />
          </View>
        </View>
        {Platform.OS !== 'android' ? (
          <View
            className="mx-4 mt-4 px-3 py-2 rounded-xl"
            style={{ backgroundColor: '#F5F5F7' }}
          >
            <Text className="text-xs" style={{ color: '#6B6B70' }}>
              {t.sendMoney.iosUnsupported}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <BalanceEditSheet
        wallet={editing}
        open={!!editing}
        onClose={() => setEditing(null)}
        onSave={async (id, pesewas) => {
          await repos().wallets.setManualBalance(id, pesewas);
          await queryClient.invalidateQueries({ queryKey: ['wallets'] });
        }}
      />
    </SafeAreaView>
  );
}
