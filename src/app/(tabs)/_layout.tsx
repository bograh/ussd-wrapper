import React from 'react';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';

function tabIcon(symbol: string) {
  return ({ color }: { color: string }) => (
    <Text style={{ color, fontSize: 20 }}>{symbol}</Text>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#1A1A1A',
        tabBarInactiveTintColor: '#6B6B70',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('🏠') }} />
      <Tabs.Screen name="services" options={{ title: 'Services', tabBarIcon: tabIcon('🧩') }} />
      <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: tabIcon('🧾') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('⚙️') }} />
    </Tabs>
  );
}
