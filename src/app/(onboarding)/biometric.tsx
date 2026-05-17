import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { repos } from '@/repositories';
import { t } from '@/i18n/en';

export default function BiometricOptIn() {
  const router = useRouter();
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    (async () => {
      const hw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setAvailable(hw && enrolled);
    })();
  }, []);

  const enable = async () => {
    if (!available) {
      router.replace('/(tabs)');
      return;
    }
    const auth = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Set up app lock',
    });
    if (auth.success) await repos().settings.update({ biometricLock: true });
    router.replace('/(tabs)');
  };

  const skip = async () => {
    await repos().settings.update({ biometricLock: false });
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#FFFFFF' }}>
      <View className="flex-1 px-6 pt-10 gap-6">
        <Text className="text-2xl font-bold" style={{ color: '#1A1A1A' }}>
          {t.onboarding.biometricTitle}
        </Text>
        <Text className="text-sm" style={{ color: '#6B6B70' }}>
          {t.onboarding.biometricBody}
        </Text>
        <View className="gap-3">
          <Pressable
            onPress={enable}
            className="rounded-xl py-4 items-center"
            style={{ backgroundColor: '#1A1A1A' }}
          >
            <Text className="text-white font-semibold">
              {available ? 'Enable lock' : t.onboarding.notNow}
            </Text>
          </Pressable>
          <Pressable
            onPress={skip}
            className="rounded-xl py-4 items-center"
            style={{ borderWidth: 1, borderColor: '#E5E5EA' }}
          >
            <Text style={{ color: '#1A1A1A' }}>{t.onboarding.skip}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
