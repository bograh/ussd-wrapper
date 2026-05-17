import React, { useState } from 'react';
import { SafeAreaView, View, Text, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { repos } from '@/repositories';
import { prepare } from '@/features/send-money/orchestrator';
import { NETWORKS } from '@/constants/networks';
import { useSessionStore } from '@/stores/session.store';
import { t } from '@/i18n/en';

export default function Review() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    walletId: string;
    recipient: string;
    recipientName: string;
    amountPesewas: string;
    reference: string;
  }>();
  const setActive = useSessionStore((s) => s.setActive);
  const [submitting, setSubmitting] = useState(false);

  const wallet = useQuery({
    queryKey: ['wallet', params.walletId],
    queryFn: () => repos().wallets.findById(params.walletId!),
    enabled: !!params.walletId,
  });

  const onConfirm = async () => {
    if (!wallet.data) return;
    setSubmitting(true);
    const result = await prepare({
      network: wallet.data.network,
      sourceWalletId: wallet.data.id,
      recipientMsisdn: params.recipient!,
      recipientName: params.recipientName || null,
      amountPesewas: Number(params.amountPesewas),
      reference: params.reference || null,
    });
    setSubmitting(false);
    if (!result.ok) {
      Alert.alert('Could not prepare transfer', result.reason);
      return;
    }
    setActive(result.transaction.id);
    router.replace({
      pathname: '/ussd-session/[id]',
      params: { id: result.transaction.id, code: result.encodedCode },
    });
  };

  if (!wallet.data) return null;
  const meta = NETWORKS[wallet.data.network];
  const cedi = (Number(params.amountPesewas) / 100).toFixed(2);

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#FFFFFF' }}>
      <View className="flex-1 px-6 pt-10 gap-5">
        <Text className="text-2xl font-bold" style={{ color: '#1A1A1A' }}>
          {t.sendMoney.review}
        </Text>

        <View className="rounded-2xl p-5 gap-3" style={{ backgroundColor: '#F5F5F7' }}>
          <Row
            label="From"
            value={`${meta.label} • ${wallet.data.msisdn.replace(/^233/, '0')}`}
          />
          <Row
            label="To"
            value={(params.recipient ?? '').replace(/^233/, '0')}
          />
          {params.recipientName ? (
            <Row label="Recipient name" value={params.recipientName} />
          ) : null}
          <Row label="Amount" value={`GHS ${cedi}`} />
          {params.reference ? <Row label="Reference" value={params.reference} /> : null}
        </View>

        <Pressable
          disabled={submitting}
          onPress={onConfirm}
          className="rounded-xl py-4 items-center"
          style={{ backgroundColor: submitting ? '#E5E5EA' : '#1A1A1A' }}
        >
          <Text className="text-white font-semibold">
            {submitting ? '…' : t.sendMoney.proceed}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between">
      <Text className="text-xs uppercase" style={{ color: '#6B6B70' }}>
        {label}
      </Text>
      <Text className="text-sm font-medium" style={{ color: '#1A1A1A' }}>
        {value}
      </Text>
    </View>
  );
}
