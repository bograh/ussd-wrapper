import React, { useState } from 'react';
import { SafeAreaView, View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { NETWORKS } from '@/constants/networks';
import { normalizeMsisdnGh, validateMsisdnGh } from '@/flow-engine/validators';
import { repos } from '@/repositories';
import { t } from '@/i18n/en';
import { useQueryClient } from '@tanstack/react-query';

export default function MsisdnEntry() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { selectedNetworks, msisdnByNetwork, setMsisdn } = useOnboardingStore();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const canContinue = selectedNetworks.every((n) => {
    const v = msisdnByNetwork[n];
    return Boolean(v) && validateMsisdnGh(v!).ok;
  });

  const onSave = async () => {
    for (const n of selectedNetworks) {
      const raw = msisdnByNetwork[n] ?? '';
      const norm = normalizeMsisdnGh(raw);
      if (!norm) {
        setErrors({ ...errors, [n]: t.errors.invalidPhone });
        return;
      }
      await repos().wallets.upsert({ network: n, msisdn: norm, displayName: null });
    }
    await queryClient.invalidateQueries({ queryKey: ['onboarding-status'] });
    router.push('/(onboarding)/biometric');
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#FFFFFF' }}>
      <ScrollView
        className="flex-1 px-6 pt-10"
        contentContainerStyle={{ gap: 24, paddingBottom: 32 }}
      >
        <Text className="text-2xl font-bold" style={{ color: '#1A1A1A' }}>
          {t.onboarding.enterPhone}
        </Text>
        {selectedNetworks.map((n) => {
          const meta = NETWORKS[n];
          return (
            <View key={n} className="gap-2">
              <Text className="text-xs uppercase" style={{ color: '#6B6B70' }}>
                {meta.label}
              </Text>
              <TextInput
                placeholder="0244 123 456"
                keyboardType="phone-pad"
                value={msisdnByNetwork[n] ?? ''}
                onChangeText={(v) => {
                  setMsisdn(n, v.replace(/\s/g, ''));
                  setErrors((e) => ({ ...e, [n]: '' }));
                }}
                className="rounded-xl px-4 py-3 text-base"
                style={{ borderWidth: 1, borderColor: '#E5E5EA', color: '#1A1A1A' }}
              />
              {errors[n] ? (
                <Text className="text-xs" style={{ color: '#C0392B' }}>
                  {errors[n]}
                </Text>
              ) : null}
            </View>
          );
        })}
        <Pressable
          disabled={!canContinue}
          onPress={onSave}
          className="rounded-xl py-4 items-center"
          style={{ backgroundColor: canContinue ? '#1A1A1A' : '#E5E5EA' }}
        >
          <Text className="text-white font-semibold">{t.onboarding.continue}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
