/**
 * FeatureImportanceChart.tsx
 * 
 * Horizontal bar chart showing which features contributed most
 * to an individual's decision outcome.
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FeatureBar {
  feature: string;
  weight: number;      // -1 to 1
  impact: 'positive' | 'negative' | 'neutral';
  isProxy: boolean;
}

interface FeatureImportanceChartProps {
  contributions: FeatureBar[];
  animate?: boolean;
}

export default function FeatureImportanceChart({
  contributions,
  animate = true,
}: FeatureImportanceChartProps) {
  const animValues = useRef(contributions.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (animate) {
      const animations = animValues.map((val, i) =>
        Animated.timing(val, {
          toValue: 1,
          duration: 600,
          delay: i * 100,
          useNativeDriver: false,
        })
      );
      Animated.stagger(80, animations).start();
    } else {
      animValues.forEach(v => v.setValue(1));
    }
  }, [contributions]);

  const maxWeight = Math.max(...contributions.map(c => Math.abs(c.weight)), 0.01);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="bar-chart" size={20} color="#6c63ff" />
        <Text style={styles.title}>Feature Importance</Text>
      </View>

      {contributions.map((item, i) => {
        const barWidth = (Math.abs(item.weight) / maxWeight) * 100;
        const isPositive = item.impact === 'positive';
        const barColor = item.isProxy
          ? '#ff6d00'
          : isPositive
            ? '#00c853'
            : item.impact === 'negative'
              ? '#ff1744'
              : '#6c63ff';

        const animatedWidth = (animValues[i] || new Animated.Value(1)).interpolate({
          inputRange: [0, 1],
          outputRange: ['0%', `${Math.max(barWidth, 5)}%`],
        });

        return (
          <View key={item.feature} style={styles.barRow}>
            <View style={styles.labelContainer}>
              <Text style={styles.featureLabel} numberOfLines={1}>
                {item.feature}
              </Text>
              {item.isProxy && (
                <View style={styles.proxyBadge}>
                  <Text style={styles.proxyText}>PROXY</Text>
                </View>
              )}
            </View>

            <View style={styles.barContainer}>
              <Animated.View
                style={[
                  styles.bar,
                  {
                    width: animatedWidth,
                    backgroundColor: barColor,
                  },
                ]}
              />
            </View>

            <Text style={[styles.weightText, { color: barColor }]}>
              {item.weight > 0 ? '+' : ''}{item.weight.toFixed(2)}
            </Text>
          </View>
        );
      })}

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#00c853' }]} />
          <Text style={styles.legendText}>Positive</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#ff1744' }]} />
          <Text style={styles.legendText}>Negative</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#ff6d00' }]} />
          <Text style={styles.legendText}>Proxy ⚠️</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#2a2a4a',
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  title: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  labelContainer: {
    width: 90,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featureLabel: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  proxyBadge: {
    backgroundColor: '#ff6d0020',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  proxyText: {
    color: '#ff6d00',
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  barContainer: {
    flex: 1,
    height: 20,
    backgroundColor: '#0f0f25',
    borderRadius: 6,
    overflow: 'hidden',
  },
  bar: {
    height: 20,
    borderRadius: 6,
    minWidth: 4,
  },
  weightText: {
    width: 45,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2a2a4a',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    color: '#888',
    fontSize: 11,
    fontWeight: '500',
  },
});
