import React from 'react';
import { View, Text } from 'react-native';
import { t } from '@/i18n/en';

export function ComingSoonScreen({ label }: { label: string }) {
  return (
    <View className="flex-1 items-center justify-center px-6" style={{ backgroundColor: '#FFFFFF' }}>
      <Text className="text-4xl mb-4">🛠️</Text>
      <Text className="text-xl font-bold" style={{ color: '#1A1A1A' }}>
        {label}
      </Text>
      <Text className="text-sm mt-2 text-center" style={{ color: '#6B6B70' }}>
        {t.dashboard.comingSoon}
      </Text>
    </View>
  );
}
