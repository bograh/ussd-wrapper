import React, { useEffect } from 'react';
import { SafeAreaView, View, Text, Pressable } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { repos } from '@/repositories';
import { NETWORKS } from '@/constants/networks';
import { t } from '@/i18n/en';

export default function SendMoneyEntry() {
  const router = useRouter();
  const wallets = useQuery({
    queryKey: ['wallets'],
    queryFn: () => repos().wallets.list(),
  });

  useEffect(() => {
    if (wallets.data && wallets.data.length === 1) {
      router.replace({
        pathname: '/send-money/recipient',
        params: { walletId: wallets.data[0].id },
      });
    }
  }, [wallets.data, router]);

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#FFFFFF' }}>
      <View className="flex-1 px-6 pt-10 gap-6">
        <Text className="text-2xl font-bold" style={{ color: '#1A1A1A' }}>
          {t.sendMoney.title}
        </Text>
        <Text className="text-sm" style={{ color: '#6B6B70' }}>
          {t.sendMoney.sourceWallet}
        </Text>
        <View className="gap-3">
          {(wallets.data ?? []).map((w) => {
            const meta = NETWORKS[w.network];
            return (
              <Pressable
                key={w.id}
                onPress={() =>
                  router.push({
                    pathname: '/send-money/recipient',
                    params: { walletId: w.id },
                  })
                }
                className="rounded-2xl px-4 py-5 flex-row items-center justify-between"
                style={{ backgroundColor: meta.baseColor }}
              >
                <View>
                  <Text className="font-semibold" style={{ color: meta.inkColor }}>
                    {meta.label}
                  </Text>
                  <Text className="text-xs mt-1 opacity-70" style={{ color: meta.inkColor }}>
                    {w.msisdn.replace(/^233/, '0')}
                  </Text>
                </View>
                <Text className="text-2xl" style={{ color: meta.inkColor }}>
                  →
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}
