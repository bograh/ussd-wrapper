import React from 'react';
import { Platform, View, Text } from 'react-native';
import { t } from '@/i18n/en';

export function SendMoneyGate({ children }: { children: React.ReactNode }) {
  if (Platform.OS === 'android') return <>{children}</>;
  return (
    <View
      className="flex-1 items-center justify-center px-8"
      style={{ backgroundColor: '#FFFFFF' }}
    >
      <Text className="text-3xl mb-3">📱</Text>
      <Text className="text-lg font-semibold text-center" style={{ color: '#1A1A1A' }}>
        Android required
      </Text>
      <Text className="text-sm mt-2 text-center" style={{ color: '#6B6B70' }}>
        {t.sendMoney.iosUnsupported}
      </Text>
    </View>
  );
}
