import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, View, StyleSheet } from 'react-native';

export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    const seq = Animated.sequence([
      Animated.timing(scale, {
        toValue: 1,
        duration: 350,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.delay(550),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 350,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]);
    seq.start(({ finished }) => {
      if (finished) setVisible(false);
    });
  }, [opacity, scale]);

  if (!visible) return null;

  return (
    <Animated.View pointerEvents="none" style={[styles.overlay, { opacity }]}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <View style={styles.mark}>
          <Text style={styles.markText}>M</Text>
        </View>
      </Animated.View>
      <Text style={styles.brand}>MoMoHub</Text>
      <Text style={styles.tag}>Your Offline Money Management App</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFCC00',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  mark: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: '#E60000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: {
    color: 'white',
    fontWeight: '800',
    fontSize: 36,
  },
  brand: {
    marginTop: 16,
    fontWeight: '700',
    fontSize: 22,
    color: '#1A1A1A',
  },
  tag: {
    marginTop: 4,
    fontSize: 12,
    color: '#1A1A1A',
    opacity: 0.7,
  },
});

export function AnimatedIcon() {
  return null;
}
