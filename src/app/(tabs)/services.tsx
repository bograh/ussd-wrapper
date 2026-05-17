import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  Pressable,
  ToastAndroid,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { t } from '@/i18n/en';

type Tile = { label: string; emoji: string; enabled: boolean; onPress?: () => void };

export default function Services() {
  const router = useRouter();
  const toast = (msg: string) => {
    if (Platform.OS === 'android') ToastAndroid.show(msg, ToastAndroid.SHORT);
  };

  const tiles: Tile[] = [
    { label: 'Send Money', emoji: '💸', enabled: true, onPress: () => router.push('/send-money') },
    { label: 'Buy Airtime', emoji: '📱', enabled: false },
    { label: 'Pay Bill', emoji: '🧾', enabled: false },
    { label: 'Cash Out', emoji: '🏧', enabled: false },
    { label: 'Bundles', emoji: '📶', enabled: false },
    { label: 'My Approvals', emoji: '✅', enabled: false },
  ];

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#FFFFFF' }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text className="text-lg font-bold mb-4" style={{ color: '#1A1A1A' }}>
          All Services
        </Text>
        <View className="flex-row flex-wrap gap-3">
          {tiles.map((tile) => (
            <Pressable
              key={tile.label}
              onPress={() =>
                tile.enabled ? tile.onPress?.() : toast(t.dashboard.comingSoon)
              }
              className={`rounded-2xl px-3 py-4 items-center ${
                tile.enabled ? 'active:opacity-80' : 'opacity-70'
              }`}
              style={{ backgroundColor: '#F5F5F7', width: '31%' }}
            >
              <Text className="text-2xl">{tile.emoji}</Text>
              <Text
                className="text-xs mt-1 text-center"
                style={{ color: '#1A1A1A' }}
              >
                {tile.label}
              </Text>
              {!tile.enabled && (
                <Text className="text-[10px] mt-0.5" style={{ color: '#6B6B70' }}>
                  {t.dashboard.comingSoon}
                </Text>
              )}
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
