import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { t } from '@/i18n/en';
import type { FailureReasonCode } from '@/domain/transaction';

type OutcomeSubmit =
  | { status: 'success' }
  | { status: 'cancelled' }
  | { status: 'failed'; failureReasonCode: FailureReasonCode; failureReasonText: string | null };

export function OutcomePicker({ onSubmit }: { onSubmit: (o: OutcomeSubmit) => void }) {
  const [mode, setMode] = useState<'pick' | 'fail-reason'>('pick');
  const [reasonCode, setReasonCode] = useState<FailureReasonCode | null>(null);
  const [reasonText, setReasonText] = useState('');

  if (mode === 'fail-reason') {
    return (
      <View className="gap-3 p-4">
        <Text className="text-base font-semibold" style={{ color: '#1A1A1A' }}>
          {t.session.reasonPrompt}
        </Text>
        {(['network-busy', 'wrong-pin', 'insufficient-balance', 'other'] as const).map((r) => (
          <Pressable
            key={r}
            onPress={() => setReasonCode(r)}
            className="rounded-xl px-4 py-3"
            style={{
              borderWidth: 1,
              borderColor: reasonCode === r ? '#C0392B' : '#E5E5EA',
            }}
          >
            <Text className="text-sm" style={{ color: '#1A1A1A' }}>
              {labelForReason(r)}
            </Text>
          </Pressable>
        ))}
        <TextInput
          placeholder={t.session.reasonDetail}
          value={reasonText}
          onChangeText={setReasonText}
          multiline
          className="rounded-xl px-4 py-3"
          style={{ borderWidth: 1, borderColor: '#E5E5EA', minHeight: 80, color: '#1A1A1A' }}
        />
        <Pressable
          disabled={!reasonCode}
          onPress={() =>
            reasonCode &&
            onSubmit({
              status: 'failed',
              failureReasonCode: reasonCode,
              failureReasonText: reasonText || null,
            })
          }
          className="rounded-xl px-4 py-3 items-center"
          style={{ backgroundColor: reasonCode ? '#C0392B' : '#E5E5EA' }}
        >
          <Text className="text-white font-semibold">{t.session.confirmOutcome}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="gap-3 p-4">
      <Pressable
        onPress={() => onSubmit({ status: 'success' })}
        className="rounded-xl px-4 py-4 items-center"
        style={{ backgroundColor: '#0E7C3A' }}
      >
        <Text className="text-white font-semibold">{t.session.success}</Text>
      </Pressable>
      <Pressable
        onPress={() => setMode('fail-reason')}
        className="rounded-xl px-4 py-4 items-center"
        style={{ borderWidth: 1, borderColor: '#C0392B' }}
      >
        <Text className="font-semibold" style={{ color: '#C0392B' }}>
          {t.session.failed}
        </Text>
      </Pressable>
      <Pressable
        onPress={() => onSubmit({ status: 'cancelled' })}
        className="rounded-xl px-4 py-4 items-center"
        style={{ borderWidth: 1, borderColor: '#E5E5EA' }}
      >
        <Text className="font-semibold" style={{ color: '#6B6B70' }}>
          {t.session.cancelled}
        </Text>
      </Pressable>
    </View>
  );
}

function labelForReason(r: FailureReasonCode): string {
  switch (r) {
    case 'network-busy':
      return t.session.reasonNetworkBusy;
    case 'wrong-pin':
      return t.session.reasonWrongPin;
    case 'insufficient-balance':
      return t.session.reasonInsufficient;
    case 'other':
    case 'permission-denied':
    case 'chained-not-supported':
    default:
      return t.session.reasonOther;
  }
}
