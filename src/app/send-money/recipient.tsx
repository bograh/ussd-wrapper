import React, { useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, TextInput, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { repos } from '@/repositories';
import {
  normalizeMsisdnGh,
  validateMsisdnGh,
  validateAmountPesewas,
} from '@/flow-engine/validators';
import { NETWORKS } from '@/constants/networks';
import { t } from '@/i18n/en';

export default function Recipient() {
  const router = useRouter();
  const { walletId } = useLocalSearchParams<{ walletId: string }>();
  const wallet = useQuery({
    queryKey: ['wallet', walletId],
    queryFn: () => repos().wallets.findById(walletId!),
    enabled: !!walletId,
  });

  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [reference, setReference] = useState('');
  const [phoneErr, setPhoneErr] = useState('');
  const [amountErr, setAmountErr] = useState('');

  const onProceed = () => {
    const norm = normalizeMsisdnGh(phone);
    if (!norm || !validateMsisdnGh(phone).ok) {
      setPhoneErr(t.errors.invalidPhone);
      return;
    }
    const cedis = parseFloat(amountText);
    if (!Number.isFinite(cedis) || cedis <= 0) {
      setAmountErr(t.errors.invalidAmount);
      return;
    }
    if (Math.round(cedis * 100) % 100 !== 0) {
      setAmountErr(t.errors.fractionalNotSupported);
      return;
    }
    const pesewas = Math.round(cedis * 100);
    if (!validateAmountPesewas(pesewas).ok) {
      setAmountErr(t.errors.invalidAmount);
      return;
    }
    router.push({
      pathname: '/send-money/review',
      params: {
        walletId: walletId!,
        recipient: norm,
        recipientName: name,
        amountPesewas: String(pesewas),
        reference,
      },
    });
  };

  if (!wallet.data) return null;
  const meta = NETWORKS[wallet.data.network];

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#FFFFFF' }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 24, gap: 20, paddingBottom: 48 }}
      >
        <View
          className="rounded-2xl px-4 py-3"
          style={{ backgroundColor: meta.baseColor }}
        >
          <Text className="text-xs opacity-70" style={{ color: meta.inkColor }}>
            {meta.label}
          </Text>
          <Text className="font-semibold" style={{ color: meta.inkColor }}>
            {wallet.data.msisdn.replace(/^233/, '0')}
          </Text>
        </View>

        <Text className="text-2xl font-bold" style={{ color: '#1A1A1A' }}>
          {t.sendMoney.enterReceiver}
        </Text>

        <View className="gap-2">
          <Text className="text-xs uppercase" style={{ color: '#6B6B70' }}>
            {t.sendMoney.recipient}
          </Text>
          <TextInput
            placeholder="0244 123 456"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={(v) => {
              setPhone(v.replace(/\s/g, ''));
              setPhoneErr('');
            }}
            className="rounded-xl px-4 py-3 text-base"
            style={{ borderWidth: 1, borderColor: '#E5E5EA', color: '#1A1A1A' }}
          />
          {phoneErr ? (
            <Text className="text-xs" style={{ color: '#C0392B' }}>
              {phoneErr}
            </Text>
          ) : null}
        </View>

        <View className="gap-2">
          <Text className="text-xs uppercase" style={{ color: '#6B6B70' }}>
            Name (optional)
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            className="rounded-xl px-4 py-3 text-base"
            style={{ borderWidth: 1, borderColor: '#E5E5EA', color: '#1A1A1A' }}
          />
        </View>

        <View className="gap-2">
          <Text className="text-xs uppercase" style={{ color: '#6B6B70' }}>
            {t.sendMoney.amount}
          </Text>
          <TextInput
            placeholder="50"
            keyboardType="number-pad"
            value={amountText}
            onChangeText={(v) => {
              setAmountText(v);
              setAmountErr('');
            }}
            className="rounded-xl px-4 py-3 text-base"
            style={{ borderWidth: 1, borderColor: '#E5E5EA', color: '#1A1A1A' }}
          />
          {amountErr ? (
            <Text className="text-xs" style={{ color: '#C0392B' }}>
              {amountErr}
            </Text>
          ) : null}
        </View>

        <View className="gap-2">
          <Text className="text-xs uppercase" style={{ color: '#6B6B70' }}>
            {t.sendMoney.reference}
          </Text>
          <TextInput
            value={reference}
            onChangeText={setReference}
            className="rounded-xl px-4 py-3 text-base"
            style={{ borderWidth: 1, borderColor: '#E5E5EA', color: '#1A1A1A' }}
          />
        </View>

        <Pressable
          onPress={onProceed}
          className="rounded-xl py-4 items-center mt-4"
          style={{ backgroundColor: '#1A1A1A' }}
        >
          <Text className="text-white font-semibold">{t.sendMoney.proceed}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
