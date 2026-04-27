/**
 * ConfettiEffect.tsx
 * 
 * Celebration confetti animation using React Native Animated API.
 * Shows falling confetti particles when bias is reduced to LOW risk.
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CONFETTI_COUNT = 40;
const CONFETTI_COLORS = [
  '#6c63ff', '#00c853', '#ffd600', '#ff6d00',
  '#e040fb', '#448aff', '#ff1744', '#69f0ae',
  '#fff176', '#b388ff',
];

interface ConfettiPiece {
  x: Animated.Value;
  y: Animated.Value;
  rotation: Animated.Value;
  opacity: Animated.Value;
  color: string;
  size: number;
  startX: number;
}

interface ConfettiEffectProps {
  active: boolean;
  onComplete?: () => void;
}

export default function ConfettiEffect({ active, onComplete }: ConfettiEffectProps) {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);
  const hasTriggered = useRef(false);

  useEffect(() => {
    if (active && !hasTriggered.current) {
      hasTriggered.current = true;
      launchConfetti();
    }
    if (!active) {
      hasTriggered.current = false;
    }
  }, [active]);

  const launchConfetti = () => {
    const newPieces: ConfettiPiece[] = [];

    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const startX = Math.random() * SCREEN_WIDTH;
      newPieces.push({
        x: new Animated.Value(startX),
        y: new Animated.Value(-50),
        rotation: new Animated.Value(0),
        opacity: new Animated.Value(1),
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        size: 6 + Math.random() * 8,
        startX,
      });
    }

    setPieces(newPieces);

    const animations = newPieces.map((piece, i) => {
      const duration = 2000 + Math.random() * 2000;
      const delay = Math.random() * 800;
      const drift = (Math.random() - 0.5) * 120;

      return Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(piece.y, {
            toValue: SCREEN_HEIGHT + 50,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(piece.x, {
            toValue: piece.startX + drift,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(piece.rotation, {
            toValue: 360 * (1 + Math.random() * 3),
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(piece.opacity, {
            toValue: 0,
            duration,
            delay: duration * 0.6,
            useNativeDriver: true,
          }),
        ]),
      ]);
    });

    Animated.parallel(animations).start(() => {
      setPieces([]);
      onComplete?.();
    });
  };

  if (pieces.length === 0) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      {pieces.map((piece, i) => (
        <Animated.View
          key={i}
          style={[
            styles.confetti,
            {
              width: piece.size,
              height: piece.size * 1.4,
              backgroundColor: piece.color,
              borderRadius: piece.size * 0.2,
              opacity: piece.opacity,
              transform: [
                { translateX: piece.x },
                { translateY: piece.y },
                {
                  rotate: piece.rotation.interpolate({
                    inputRange: [0, 360],
                    outputRange: ['0deg', '360deg'],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
  confetti: {
    position: 'absolute',
  },
});
