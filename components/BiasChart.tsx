/**
 * BiasChart.tsx
 * 
 * Displays bias analysis results using bar charts with color-coded risk.
 * Uses react-native-chart-kit for visualization.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ScrollView,
} from 'react-native';
import { FairnessResult } from '../utils/fairnessMetrics';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface BiasChartProps {
  metrics: FairnessResult[];
  protectedAttribute: string;
}

function getRiskColor(risk: 'green' | 'yellow' | 'red'): string {
  switch (risk) {
    case 'green': return '#00c853';
    case 'yellow': return '#ffd600';
    case 'red': return '#ff1744';
  }
}

function BarChart({ metric }: { metric: FairnessResult }) {
  const maxRate = Math.max(metric.groupA.rate, metric.groupB.rate, 1);

  // For Individual Fairness, display differently
  if (metric.metricName === 'Individual Fairness') {
    const fairPercent = 100 - metric.disparityPercent;
    return (
      <View style={styles.chartContainer}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitle}>{metric.metricName}</Text>
          <View style={[styles.riskDot, { backgroundColor: getRiskColor(metric.riskLevel) }]} />
        </View>
        <View style={styles.barGroup}>
          <View style={styles.barRow}>
            <Text style={styles.barLabel}>Fair Pairs</Text>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${fairPercent}%`,
                    backgroundColor: '#00c853',
                  },
                ]}
              />
            </View>
            <Text style={[styles.barValue, { color: '#00c853' }]}>{fairPercent}%</Text>
          </View>
          <View style={styles.barRow}>
            <Text style={styles.barLabel}>Unfair Pairs</Text>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${Math.min(metric.disparityPercent, 100)}%`,
                    backgroundColor: getRiskColor(metric.riskLevel),
                  },
                ]}
              />
            </View>
            <Text style={[styles.barValue, { color: getRiskColor(metric.riskLevel) }]}>
              {metric.disparityPercent}%
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.chartContainer}>
      <View style={styles.chartHeader}>
        <Text style={styles.chartTitle}>{metric.metricName}</Text>
        <View style={[styles.riskDot, { backgroundColor: getRiskColor(metric.riskLevel) }]} />
      </View>
      <View style={styles.barGroup}>
        <View style={styles.barRow}>
          <Text style={styles.barLabel}>{metric.groupA.name}</Text>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${(metric.groupA.rate / maxRate) * 100}%`,
                  backgroundColor: '#6c63ff',
                },
              ]}
            />
          </View>
          <Text style={styles.barValue}>
            {metric.metricName === 'Predictive Parity' ? metric.groupA.rate : `${metric.groupA.rate}%`}
          </Text>
        </View>
        <View style={styles.barRow}>
          <Text style={styles.barLabel}>{metric.groupB.name}</Text>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${(metric.groupB.rate / maxRate) * 100}%`,
                  backgroundColor: getRiskColor(metric.riskLevel),
                },
              ]}
            />
          </View>
          <Text style={styles.barValue}>
            {metric.metricName === 'Predictive Parity' ? metric.groupB.rate : `${metric.groupB.rate}%`}
          </Text>
        </View>
      </View>
    </View>
  );
}

function HeatmapCell({ value, label }: { value: number; label: string }) {
  const absVal = Math.abs(value);
  let bg = '#00c85320';
  let color = '#00c853';
  if (absVal > 25) { bg = '#ff174420'; color = '#ff1744'; }
  else if (absVal > 10) { bg = '#ffd60020'; color = '#ffd600'; }

  return (
    <View style={[styles.heatmapCell, { backgroundColor: bg }]}>
      <Text style={[styles.heatmapValue, { color }]}>{value}%</Text>
      <Text style={styles.heatmapLabel} numberOfLines={1}>{label}</Text>
    </View>
  );
}

export default function BiasChart({ metrics, protectedAttribute }: BiasChartProps) {
  return (
    <View style={styles.container}>
      {/* Disparity Heatmap */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>📊 Disparity Heatmap</Text>
        <Text style={styles.sectionSubtitle}>Based on "{protectedAttribute}" attribute</Text>
      </View>
      <View style={styles.heatmapGrid}>
        {metrics.map((m, i) => (
          <HeatmapCell key={i} value={m.disparityPercent} label={m.metricName} />
        ))}
      </View>

      {/* Individual Bar Charts */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>📈 Metric Breakdown</Text>
      </View>
      {metrics.map((m, i) => (
        <BarChart key={i} metric={m} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  sectionHeader: {
    marginTop: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#888',
    marginTop: 4,
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 8,
  },
  heatmapCell: {
    flex: 1,
    minWidth: (SCREEN_WIDTH - 80) / 2 - 10,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatmapValue: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 4,
  },
  heatmapLabel: {
    fontSize: 11,
    color: '#aaa',
    textAlign: 'center',
  },
  chartContainer: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a2a4a',
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  riskDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  barGroup: {
    gap: 10,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  barLabel: {
    width: 32,
    fontSize: 13,
    color: '#aaa',
    fontWeight: '600',
  },
  barTrack: {
    flex: 1,
    height: 24,
    backgroundColor: '#0f0f25',
    borderRadius: 12,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 12,
    minWidth: 4,
  },
  barValue: {
    width: 50,
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'right',
  },
});
