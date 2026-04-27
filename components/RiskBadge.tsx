/**
 * RiskBadge.tsx
 * 
 * Color-coded risk indicator badge.
 * Green = Low Risk, Yellow = Moderate Risk, Red = High Risk
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface RiskBadgeProps {
  risk: 'green' | 'yellow' | 'red';
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
}

const RISK_CONFIG = {
  green: {
    label: 'Low Risk',
    icon: 'checkmark-circle' as const,
    color: '#00c853',
    bg: '#00c85315',
    border: '#00c85330',
  },
  yellow: {
    label: 'Moderate Risk',
    icon: 'warning' as const,
    color: '#ffd600',
    bg: '#ffd60015',
    border: '#ffd60030',
  },
  red: {
    label: 'High Risk',
    icon: 'alert-circle' as const,
    color: '#ff1744',
    bg: '#ff174415',
    border: '#ff174430',
  },
};

const SIZE_CONFIG = {
  small: { fontSize: 11, iconSize: 14, paddingH: 10, paddingV: 4 },
  medium: { fontSize: 13, iconSize: 18, paddingH: 14, paddingV: 6 },
  large: { fontSize: 16, iconSize: 22, paddingH: 20, paddingV: 10 },
};

export default function RiskBadge({
  risk,
  size = 'medium',
  showLabel = true,
}: RiskBadgeProps) {
  const config = RISK_CONFIG[risk];
  const sizeConfig = SIZE_CONFIG[size];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: config.bg,
          borderColor: config.border,
          paddingHorizontal: sizeConfig.paddingH,
          paddingVertical: sizeConfig.paddingV,
        },
      ]}
    >
      <Ionicons name={config.icon} size={sizeConfig.iconSize} color={config.color} />
      {showLabel && (
        <Text
          style={[
            styles.label,
            { color: config.color, fontSize: sizeConfig.fontSize },
          ]}
        >
          {config.label}
        </Text>
      )}
    </View>
  );
}

/**
 * Large risk indicator with summary text.
 */
export function RiskSummaryCard({
  risk,
  summary,
}: {
  risk: 'green' | 'yellow' | 'red';
  summary: string;
}) {
  const config = RISK_CONFIG[risk];

  return (
    <View style={[styles.summaryCard, { borderColor: config.border, backgroundColor: config.bg }]}>
      <View style={styles.summaryHeader}>
        <Ionicons name={config.icon} size={32} color={config.color} />
        <Text style={[styles.summaryRisk, { color: config.color }]}>
          {config.label.toUpperCase()}
        </Text>
      </View>
      <Text style={styles.summaryText}>{summary}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    fontWeight: '700',
  },
  summaryCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  summaryRisk: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },
  summaryText: {
    color: '#ccc',
    fontSize: 15,
    lineHeight: 22,
  },
});
