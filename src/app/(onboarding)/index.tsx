import React from 'react';
import { View, Text, Pressable, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { NETWORKS, NETWORK_IDS } from '@/constants/networks';
import { t } from '@/i18n/en';

export default function NetworkSelect() {
  const router = useRouter();
  const { selectedNetworks, toggleNetwork } = useOnboardingStore();

  const canContinue = selectedNetworks.length > 0;

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#FFFFFF' }}>
      <View className="flex-1 px-6 pt-10 gap-6">
        <View>
          <Text className="text-2xl font-bold" style={{ color: '#1A1A1A' }}>
            {t.onboarding.title}
          </Text>
          <Text className="text-sm mt-1" style={{ color: '#6B6B70' }}>
            {t.onboarding.chooseNetwork}
          </Text>
        </View>
        <View className="gap-3">
          {NETWORK_IDS.map((id) => {
            const meta = NETWORKS[id];
            const selected = selectedNetworks.includes(id);
            return (
              <Pressable
                key={id}
                onPress={() => toggleNetwork(id)}
                className="rounded-2xl px-4 py-5 flex-row items-center justify-between"
                style={{
                  backgroundColor: meta.baseColor,
                  borderWidth: 1,
                  borderColor: selected ? '#1A1A1A' : 'transparent',
                }}
              >
                <Text className="text-base font-semibold" style={{ color: meta.inkColor }}>
                  {meta.label}
                </Text>
                <Text className="text-xs" style={{ color: meta.inkColor }}>
                  {selected ? '✓ Selected' : 'Tap to select'}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          disabled={!canContinue}
          onPress={() => router.push('/(onboarding)/msisdn')}
          className="rounded-xl py-4 items-center"
          style={{ backgroundColor: canContinue ? '#1A1A1A' : '#E5E5EA' }}
        >
          <Text className="text-white font-semibold">{t.onboarding.continue}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
