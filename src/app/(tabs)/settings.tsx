import React from 'react';
import { SafeAreaView, ScrollView, View, Text, Switch } from 'react-native';
import Constants from 'expo-constants';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { repos } from '@/repositories';
import { NetworkPill } from '@/components/network-pill';
import { t } from '@/i18n/en';

export default function Settings() {
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: ['settings'], queryFn: () => repos().settings.get() });
  const wallets = useQuery({ queryKey: ['wallets'], queryFn: () => repos().wallets.list() });

  const toggle = async (value: boolean) => {
    await repos().settings.update({ biometricLock: value });
    queryClient.invalidateQueries({ queryKey: ['settings'] });
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#FFFFFF' }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Text className="text-lg font-bold" style={{ color: '#1A1A1A' }}>
          {t.settings.title}
        </Text>

        <View className="rounded-2xl p-4" style={{ backgroundColor: '#F5F5F7' }}>
          <Text className="text-sm font-semibold mb-3" style={{ color: '#1A1A1A' }}>
            {t.settings.wallets}
          </Text>
          <View className="gap-2">
            {(wallets.data ?? []).map((w) => (
              <View key={w.id} className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <NetworkPill network={w.network} />
                  <Text className="text-sm" style={{ color: '#1A1A1A' }}>
                    {w.msisdn.replace(/^233/, '0')}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View
          className="rounded-2xl p-4 flex-row items-center justify-between"
          style={{ backgroundColor: '#F5F5F7' }}
        >
          <Text className="text-sm" style={{ color: '#1A1A1A' }}>
            {t.settings.biometric}
          </Text>
          <Switch value={settings.data?.biometricLock ?? false} onValueChange={toggle} />
        </View>

        <View className="rounded-2xl p-4" style={{ backgroundColor: '#F5F5F7' }}>
          <Text className="text-xs uppercase" style={{ color: '#6B6B70' }}>
            {t.settings.appVersion}
          </Text>
          <Text className="text-sm mt-1" style={{ color: '#1A1A1A' }}>
            {Constants.expoConfig?.version ?? '0.0.0'}
          </Text>
        </View>

        <View className="rounded-2xl p-4" style={{ backgroundColor: '#F5F5F7' }}>
          <Text className="text-xs" style={{ color: '#6B6B70' }}>
            {t.settings.privacy}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
