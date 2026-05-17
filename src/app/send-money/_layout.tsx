import React from 'react';
import { Stack } from 'expo-router';
import { SendMoneyGate } from '@/features/send-money/send-money-gate';

export default function SendMoneyLayout() {
  return (
    <SendMoneyGate>
      <Stack screenOptions={{ headerShown: false }} />
    </SendMoneyGate>
  );
}
