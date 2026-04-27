/**
 * BiasRiskMeter.tsx
 * 
 * Circular gauge component (0-100) that animates when bias scan completes.
 * Uses react-native-svg for the arc and state-driven animation for reliability.
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface BiasRiskMeterProps {
  score: number;             // 0-100 bias score
  riskLevel: 'green' | 'yellow' | 'red';
  size?: number;
  animate?: boolean;
}

export default function BiasRiskMeter({
  score,
  riskLevel,
  size = 200,
  animate = true,
}: BiasRiskMeterProps) {
  const [displayScore, setDisplayScore] = useState(0);
  const [currentOffset, setCurrentOffset] = useState(0);
  const animRef = useRef<Animated.Value>(new Animated.Value(0));

  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // The filled portion: score% of the arc
  const targetOffset = circumference - (circumference * Math.min(score, 100)) / 100;

  useEffect(() => {
    if (animate) {
      animRef.current.setValue(0);

      const listener = animRef.current.addListener(({ value }) => {
        const progress = value;
        setDisplayScore(Math.round(progress * score));
        setCurrentOffset(circumference - (circumference * progress * Math.min(score, 100)) / 100);
      });

      Animated.timing(animRef.current, {
        toValue: 1,
        duration: 1500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();

      return () => {
        animRef.current.removeListener(listener);
      };
    } else {
      setDisplayScore(score);
      setCurrentOffset(targetOffset);
    }
  }, [score, animate]);

  const riskColors = {
    green: { primary: '#00c853', secondary: '#69f0ae' },
    yellow: { primary: '#ffd600', secondary: '#fff176' },
    red: { primary: '#ff1744', secondary: '#ff8a80' },
  };

  const colors = riskColors[riskLevel];
  const riskLabel = riskLevel === 'green' ? 'LOW RISK' : riskLevel === 'yellow' ? 'MEDIUM RISK' : 'HIGH RISK';

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        {/* Background circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#1a1a2e"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={currentOffset}
          strokeLinecap="round"
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
        {/* Glow effect */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.secondary}
          strokeWidth={2}
          fill="none"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={currentOffset}
          strokeLinecap="round"
          opacity={0.4}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>

      {/* Center content */}
      <View style={styles.centerContent}>
        <Text style={[styles.scoreText, { color: colors.primary }]}>
          {displayScore}
        </Text>
        <Text style={[styles.riskLabel, { color: colors.primary }]}>{riskLabel}</Text>
        <Text style={styles.outOf}>out of 100</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginVertical: 16,
  },
  centerContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: {
    fontSize: 48,
    fontWeight: '800',
  },
  riskLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 2,
  },
  outOf: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
});
