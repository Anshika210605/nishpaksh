/**
 * ExplainCard.tsx
 * 
 * Displays feature contribution explanations for individual decisions.
 * Shows which features drove the decision and proxy warnings.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FeatureContribution, ComparisonResult } from '../utils/explainer';

interface ExplainCardProps {
  contributions: FeatureContribution[];
  comparison: ComparisonResult | null;
  overallExplanation: string;
  proxyWarning: string | null;
}

function FeatureBar({ contribution }: { contribution: FeatureContribution }) {
  const weight = contribution.weight;
  const absWeight = Math.abs(weight);
  const barWidth = `${Math.min(absWeight * 100, 100)}%`;

  let barColor = '#555';
  if (contribution.impact === 'positive') barColor = '#00c853';
  if (contribution.impact === 'negative') barColor = '#ff1744';

  return (
    <View style={styles.featureRow}>
      <View style={styles.featureHeader}>
        <View style={styles.featureNameRow}>
          <Text style={styles.featureName}>{contribution.feature}</Text>
          {contribution.isProxy && (
            <View style={styles.proxyTag}>
              <Ionicons name="warning" size={10} color="#ffd600" />
              <Text style={styles.proxyTagText}>PROXY</Text>
            </View>
          )}
        </View>
        <Text style={[styles.featureValue, { color: barColor }]}>
          {contribution.value}
        </Text>
      </View>
      
      <View style={styles.featureBarTrack}>
        <View
          style={[
            styles.featureBarFill,
            {
              width: barWidth as any,
              backgroundColor: barColor,
            },
          ]}
        />
      </View>

      <Text style={styles.featureExplanation}>{contribution.explanation}</Text>
    </View>
  );
}

export default function ExplainCard({
  contributions,
  comparison,
  overallExplanation,
  proxyWarning,
}: ExplainCardProps) {
  return (
    <View style={styles.container}>
      {/* Overall Explanation */}
      <View style={styles.overallCard}>
        <Ionicons name="bulb-outline" size={24} color="#6c63ff" />
        <Text style={styles.overallText}>{overallExplanation}</Text>
      </View>

      {/* Proxy Warning */}
      {proxyWarning && (
        <View style={styles.warningCard}>
          <Ionicons name="alert-circle" size={24} color="#ff1744" />
          <Text style={styles.warningText}>{proxyWarning}</Text>
        </View>
      )}

      {/* Feature Contributions */}
      <Text style={styles.sectionTitle}>Feature Impact Analysis</Text>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#00c853' }]} />
          <Text style={styles.legendText}>Helped approval</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#ff1744' }]} />
          <Text style={styles.legendText}>Hurt approval</Text>
        </View>
      </View>

      {contributions.map((c, i) => (
        <FeatureBar key={i} contribution={c} />
      ))}

      {/* Comparison with similar person */}
      {comparison && (
        <View style={styles.comparisonCard}>
          <Text style={styles.comparisonTitle}>
            <Ionicons name="git-compare-outline" size={18} color="#6c63ff" /> Counterfactual Comparison
          </Text>
          <Text style={styles.comparisonText}>{comparison.explanation}</Text>

          <View style={styles.comparisonGrid}>
            <View style={styles.comparisonColumn}>
              <Text style={styles.compColumnTitle}>Original</Text>
              {Object.entries(comparison.originalPerson)
                .filter(([key]) => key !== 'id')
                .map(([key, val]) => (
                  <View key={key} style={styles.compRow}>
                    <Text style={styles.compKey}>{key}</Text>
                    <Text style={[
                      styles.compVal,
                      comparison.differingFeatures.includes(key) && styles.compValDiff
                    ]}>
                      {String(val)}
                    </Text>
                  </View>
                ))}
            </View>

            <View style={styles.comparisonDivider} />

            <View style={styles.comparisonColumn}>
              <Text style={styles.compColumnTitle}>Similar Person</Text>
              {Object.entries(comparison.comparisonPerson)
                .filter(([key]) => key !== 'id')
                .map(([key, val]) => (
                  <View key={key} style={styles.compRow}>
                    <Text style={styles.compKey}>{key}</Text>
                    <Text style={[
                      styles.compVal,
                      comparison.differingFeatures.includes(key) && styles.compValDiff
                    ]}>
                      {String(val)}
                    </Text>
                  </View>
                ))}
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  overallCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#6c63ff15',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#6c63ff30',
    marginBottom: 12,
  },
  overallText: {
    flex: 1,
    color: '#ddd',
    fontSize: 14,
    lineHeight: 22,
  },
  warningCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#ff174415',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ff174430',
    marginBottom: 16,
  },
  warningText: {
    flex: 1,
    color: '#ff8a80',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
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
    fontSize: 12,
  },
  featureRow: {
    backgroundColor: '#1a1a2e',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2a2a4a',
  },
  featureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  proxyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ffd60020',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  proxyTagText: {
    color: '#ffd600',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  featureValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  featureBarTrack: {
    height: 6,
    backgroundColor: '#0f0f25',
    borderRadius: 3,
    marginBottom: 8,
    overflow: 'hidden',
  },
  featureBarFill: {
    height: '100%',
    borderRadius: 3,
    minWidth: 3,
  },
  featureExplanation: {
    color: '#888',
    fontSize: 12,
    lineHeight: 18,
  },
  comparisonCard: {
    backgroundColor: '#1a1a2e',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#6c63ff30',
    marginTop: 16,
  },
  comparisonTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  comparisonText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 16,
  },
  comparisonGrid: {
    flexDirection: 'row',
    gap: 0,
  },
  comparisonColumn: {
    flex: 1,
  },
  comparisonDivider: {
    width: 1,
    backgroundColor: '#333',
    marginHorizontal: 10,
  },
  compColumnTitle: {
    color: '#6c63ff',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  compRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  compKey: {
    color: '#888',
    fontSize: 11,
  },
  compVal: {
    color: '#ddd',
    fontSize: 11,
    fontWeight: '600',
  },
  compValDiff: {
    color: '#ffd600',
  },
});
