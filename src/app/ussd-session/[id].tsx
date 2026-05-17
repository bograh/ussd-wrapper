import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  Pressable,
  Alert,
  AppState,
  type AppStateStatus,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { repos } from '@/repositories';
import { dial, recordOutcome } from '@/features/send-money/orchestrator';
import { OutcomePicker } from '@/components/outcome-picker';
import { useSessionStore } from '@/stores/session.store';
import type { FailureReasonCode } from '@/domain/transaction';
import { t } from '@/i18n/en';

type Phase = 'ready' | 'dialing' | 'awaiting-outcome' | 'done';

export default function UssdSession() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id, code } = useLocalSearchParams<{ id: string; code?: string }>();
  const sessionStore = useSessionStore();
  const [phase, setPhase] = useState<Phase>('ready');

  const tx = useQuery({
    queryKey: ['tx', id],
    queryFn: () => repos().transactions.findById(id!),
    enabled: !!id,
  });

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s: AppStateStatus) => {
      if (s === 'active' && phase === 'dialing') setPhase('awaiting-outcome');
    });
    return () => sub.remove();
  }, [phase]);

  const onStart = async () => {
    if (!code || !id) return;
    setPhase('dialing');
    const result = await dial(id, code);
    if (!result.ok) {
      Alert.alert('Could not dial', result.result.kind);
      setPhase('ready');
    }
  };

  const onOutcome = async (
    o:
      | { status: 'success' }
      | { status: 'cancelled' }
      | {
          status: 'failed';
          failureReasonCode: FailureReasonCode;
          failureReasonText: string | null;
        },
  ) => {
    if (!id) return;
    await recordOutcome(id, o);
    sessionStore.clear();
    await queryClient.invalidateQueries({ queryKey: ['transactions'] });
    setPhase('done');
    router.replace('/(tabs)/history');
  };

  if (!tx.data) return null;

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#FFFFFF' }}>
      <View className="flex-1 px-6 pt-10 gap-6">
        <View className="rounded-2xl p-5" style={{ backgroundColor: '#F5F5F7' }}>
          <Text className="text-xs uppercase" style={{ color: '#6B6B70' }}>
            {t.session.sessionActive}
          </Text>
          <Text className="text-base mt-2" style={{ color: '#1A1A1A' }}>
            {t.session.instructions}
          </Text>
        </View>

        <View
          className="rounded-2xl p-5 gap-2"
          style={{ borderWidth: 1, borderColor: '#E5E5EA' }}
        >
          <Text className="text-xs uppercase" style={{ color: '#6B6B70' }}>
            Reference
          </Text>
          <Text className="text-base" style={{ color: '#1A1A1A', fontFamily: 'monospace' }}>
            {tx.data.clientRef}
          </Text>
          <Text className="text-xs uppercase mt-2" style={{ color: '#6B6B70' }}>
            Recipient
          </Text>
          <Text className="text-base" style={{ color: '#1A1A1A' }}>
            {tx.data.recipientMsisdn.replace(/^233/, '0')}
          </Text>
          <Text className="text-xs uppercase mt-2" style={{ color: '#6B6B70' }}>
            Amount
          </Text>
          <Text className="text-base" style={{ color: '#1A1A1A' }}>
            GHS {(tx.data.amountPesewas / 100).toFixed(2)}
          </Text>
        </View>

        {phase === 'ready' ? (
          <Pressable
            onPress={onStart}
            className="rounded-xl py-4 items-center"
            style={{ backgroundColor: '#1A1A1A' }}
          >
            <Text className="text-white font-semibold">{t.session.startSession}</Text>
          </Pressable>
        ) : phase === 'dialing' ? (
          <View className="items-center">
            <Text className="text-sm" style={{ color: '#6B6B70' }}>
              Dialing…
            </Text>
          </View>
        ) : phase === 'awaiting-outcome' ? (
          <OutcomePicker onSubmit={onOutcome} />
        ) : null}
      </View>
    </SafeAreaView>
  );
}
