import React from 'react';
import { View, Text, Pressable } from 'react-native';

export function QuickActionTile({
  label,
  emoji,
  onPress,
  disabled,
}: {
  label: string;
  emoji: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      className={`items-center justify-center flex-1 rounded-2xl px-2 py-4 ${
        disabled ? 'opacity-50' : 'active:opacity-80'
      }`}
      style={{ backgroundColor: '#F5F5F7' }}
    >
      <View
        className="w-10 h-10 rounded-full items-center justify-center mb-2"
        style={{ backgroundColor: '#FFCC00' }}
      >
        <Text className="text-lg">{emoji}</Text>
      </View>
      <Text className="text-xs font-medium text-center" style={{ color: '#1A1A1A' }}>
        {label}
      </Text>
    </Pressable>
  );
}
