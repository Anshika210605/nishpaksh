/**
 * dashboard.tsx - Bias Detection Screen
 * 
 * Runs 4 fairness metrics with real backend integration.
 * Features: BiasRiskMeter gauge, horizontal bar chart, caste/religion support,
 * haptic feedback on scan completion.
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useStore } from '../hooks/useStore';
import { computeFairnessMetrics } from '../utils/fairnessMetrics';
import { apiDetectBias, checkBackendHealth } from '../utils/api';
import BiasChart from '../components/BiasChart';
import BiasRiskMeter from '../components/BiasRiskMeter';
import RiskBadge, { RiskSummaryCard } from '../components/RiskBadge';

export default function DashboardScreen() {
  const {
    dataset, metadata, isDataLoaded, datasetName,
    biasReport, setBiasReport,
    isAnalyzing, setIsAnalyzing,
    backendAvailable, addScanToHistory,
  } = useStore();
  const [fadeAnim] = useState(new Animated.Value(0));
  const [selectedAttr, setSelectedAttr] = useState<string | null>(null);
  const [biasScore, setBiasScore] = useState(0);
  const [showMeter, setShowMeter] = useState(false);

  useEffect(() => {
    if (metadata?.protectedAttributes.length) {
      setSelectedAttr(metadata.protectedAttributes[0]);
    }
  }, [metadata]);

  const runAnalysis = useCallback(async () => {
    if (!metadata || !selectedAttr) return;

    setIsAnalyzing(true);
    setShowMeter(false);
    Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();

    try {
      let report: any;

      // Try backend first
      if (backendAvailable) {
        try {
          const response = await apiDetectBias(dataset, selectedAttr, metadata.target);
          report = response.report;
        } catch {
          // Fallback to local
          report = computeFairnessMetrics(dataset, metadata.target, selectedAttr);
        }
      } else {
        // Use local computation
        await new Promise(resolve => setTimeout(resolve, 1200));
        report = computeFairnessMetrics(dataset, metadata.target, selectedAttr);
      }

      // Compute bias score if not from backend
      if (!report.biasScore) {
        const avgDisparity = report.metrics.reduce(
          (s: number, m: any) => s + Math.abs(m.disparityPercent), 0
        ) / Math.max(report.metrics.length, 1);
        report.biasScore = Math.min(100, Math.round(avgDisparity * 1.5));
      }

      setBiasReport(report);
      setBiasScore(report.biasScore);
      setShowMeter(true);

      // Haptic feedback
      if (Platform.OS !== 'web') {
        if (report.overallRisk === 'red') {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } else if (report.overallRisk === 'yellow') {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        } else {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      }

      // Save to scan history
      addScanToHistory({
        id: `scan_${Date.now()}`,
        datasetName: datasetName,
        date: new Date().toISOString(),
        protectedAttribute: selectedAttr,
        riskLevel: report.overallRisk,
        biasScore: report.biasScore,
        overallSummary: report.overallSummary,
        metrics: report.metrics,
        fullReport: report,
      });

    } catch (error) {
      console.error('Analysis error:', error);
    }

    setIsAnalyzing(false);
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, [dataset, metadata, selectedAttr, setBiasReport, setIsAnalyzing, fadeAnim, backendAvailable, datasetName]);

  if (!isDataLoaded || !metadata) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.emptyState}>
          <Ionicons name="cloud-upload-outline" size={64} color="#333" />
          <Text style={styles.emptyTitle}>No Dataset Loaded</Text>
          <Text style={styles.emptySubtitle}>
            Go to the Upload tab first to load a dataset.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="document-text" size={20} color="#6c63ff" />
            <Text style={styles.infoText}>
              {metadata.totalRows} records loaded
            </Text>
          </View>
          {biasReport && <RiskBadge risk={biasReport.overallRisk} />}
        </View>

        {/* Protected Attribute Selector */}
        <Text style={styles.sectionLabel}>Select Protected Attribute</Text>
        <View style={styles.attrSelector}>
          {metadata.protectedAttributes.map(attr => (
            <TouchableOpacity
              key={attr}
              style={[
                styles.attrChip,
                selectedAttr === attr && styles.attrChipActive,
              ]}
              onPress={() => setSelectedAttr(attr)}
            >
              <Ionicons
                name="shield"
                size={16}
                color={selectedAttr === attr ? '#fff' : '#6c63ff'}
              />
              <Text
                style={[
                  styles.attrChipText,
                  selectedAttr === attr && styles.attrChipTextActive,
                ]}
              >
                {attr}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Run Analysis Button */}
        <TouchableOpacity
          style={[styles.analyzeButton, isAnalyzing && styles.analyzeButtonDisabled]}
          onPress={runAnalysis}
          disabled={isAnalyzing}
          activeOpacity={0.7}
        >
          {isAnalyzing ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="search" size={22} color="#fff" />
          )}
          <Text style={styles.analyzeButtonText}>
            {isAnalyzing ? 'Analyzing...' : 'Scan for Bias'}
          </Text>
        </TouchableOpacity>

        {/* Results */}
        {biasReport && (
          <Animated.View style={{ opacity: fadeAnim }}>
            {/* Bias Risk Meter */}
            {showMeter && (
              <BiasRiskMeter
                score={biasScore}
                riskLevel={biasReport.overallRisk}
                animate={true}
              />
            )}

            {/* Overall Risk Summary */}
            <RiskSummaryCard
              risk={biasReport.overallRisk}
              summary={biasReport.overallSummary}
            />

            {/* Approval Rate Bar Chart */}
            {biasReport.metrics.length > 0 && (
              <View style={styles.approvalChartCard}>
                <Text style={styles.chartTitle}>📊 Group Approval Rates</Text>
                {biasReport.metrics.slice(0, 1).map((metric, i) => (
                  <View key={i}>
                    {/* Group A bar */}
                    <View style={styles.approvalBarRow}>
                      <Text style={styles.approvalLabel}>{metric.groupA.name}</Text>
                      <View style={styles.approvalBarContainer}>
                        <View
                          style={[
                            styles.approvalBar,
                            {
                              width: `${Math.max(metric.groupA.rate, 3)}%`,
                              backgroundColor: '#6c63ff',
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.approvalValue}>{metric.groupA.rate}%</Text>
                    </View>
                    {/* Group B bar */}
                    <View style={styles.approvalBarRow}>
                      <Text style={styles.approvalLabel}>{metric.groupB.name}</Text>
                      <View style={styles.approvalBarContainer}>
                        <View
                          style={[
                            styles.approvalBar,
                            {
                              width: `${Math.max(metric.groupB.rate, 3)}%`,
                              backgroundColor: metric.riskLevel === 'red' ? '#ff1744' : metric.riskLevel === 'yellow' ? '#ffd600' : '#00c853',
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.approvalValue, {
                        color: metric.riskLevel === 'red' ? '#ff1744' : metric.riskLevel === 'yellow' ? '#ffd600' : '#00c853'
                      }]}>{metric.groupB.rate}%</Text>
                    </View>
                    <Text style={styles.chartCaption}>
                      Difference: {Math.abs(metric.groupA.rate - metric.groupB.rate)} percentage points
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Individual Metric Cards */}
            {biasReport.metrics.map((metric, i) => (
              <View key={i} style={styles.metricCard}>
                <View style={styles.metricHeader}>
                  <Text style={styles.metricName}>{metric.metricName}</Text>
                  <RiskBadge risk={metric.riskLevel} size="small" />
                </View>
                <Text style={styles.metricSummary}>{metric.summary}</Text>
                <View style={styles.metricStats}>
                  <View style={styles.metricStat}>
                    <Text style={styles.metricStatLabel}>{metric.groupA.name}</Text>
                    <Text style={styles.metricStatValue}>
                      {metric.groupA.rate}%
                    </Text>
                  </View>
                  <View style={styles.metricVs}>
                    <Text style={styles.metricVsText}>vs</Text>
                  </View>
                  <View style={styles.metricStat}>
                    <Text style={styles.metricStatLabel}>{metric.groupB.name}</Text>
                    <Text style={[styles.metricStatValue, { color: metric.riskLevel === 'red' ? '#ff1744' : metric.riskLevel === 'yellow' ? '#ffd600' : '#00c853' }]}>
                      {metric.groupB.rate}%
                    </Text>
                  </View>
                </View>
              </View>
            ))}

            {/* Charts */}
            <BiasChart
              metrics={biasReport.metrics}
              protectedAttribute={biasReport.protectedAttribute}
            />

            {/* Action Hint */}
            <View style={styles.actionHint}>
              <Ionicons name="arrow-forward-circle" size={24} color="#6c63ff" />
              <Text style={styles.actionHintText}>
                Navigate to <Text style={styles.highlight}>Explain</Text> to understand individual decisions,{'\n'}
                or to <Text style={styles.highlight}>Fix</Text> to apply bias mitigation.
              </Text>
            </View>
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a0a1a' },
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyTitle: { color: '#666', fontSize: 20, fontWeight: '700', marginTop: 16 },
  emptySubtitle: { color: '#444', fontSize: 14, marginTop: 8, textAlign: 'center' },
  infoCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1a1a2e', padding: 16, borderRadius: 14, marginBottom: 20, borderWidth: 1, borderColor: '#2a2a4a' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoText: { color: '#ccc', fontSize: 14, fontWeight: '500' },
  sectionLabel: { color: '#fff', fontSize: 15, fontWeight: '700', marginBottom: 10 },
  attrSelector: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  attrChip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: '#6c63ff15', borderWidth: 1, borderColor: '#6c63ff30' },
  attrChipActive: { backgroundColor: '#6c63ff', borderColor: '#6c63ff' },
  attrChipText: { color: '#6c63ff', fontSize: 14, fontWeight: '600' },
  attrChipTextActive: { color: '#fff' },
  analyzeButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#6c63ff', padding: 16, borderRadius: 14, marginBottom: 24, shadowColor: '#6c63ff', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  analyzeButtonDisabled: { opacity: 0.7 },
  analyzeButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  approvalChartCard: { backgroundColor: '#1a1a2e', borderRadius: 16, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: '#2a2a4a' },
  chartTitle: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 16 },
  approvalBarRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  approvalLabel: { width: 50, color: '#ccc', fontSize: 13, fontWeight: '600' },
  approvalBarContainer: { flex: 1, height: 28, backgroundColor: '#0f0f25', borderRadius: 8, overflow: 'hidden' },
  approvalBar: { height: 28, borderRadius: 8 },
  approvalValue: { width: 45, color: '#fff', fontSize: 16, fontWeight: '800', textAlign: 'right' },
  chartCaption: { color: '#888', fontSize: 12, textAlign: 'center', marginTop: 4 },
  metricCard: { backgroundColor: '#1a1a2e', borderRadius: 16, padding: 18, marginBottom: 12, borderWidth: 1, borderColor: '#2a2a4a' },
  metricHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  metricName: { color: '#fff', fontSize: 16, fontWeight: '700' },
  metricSummary: { color: '#ccc', fontSize: 14, lineHeight: 22, marginBottom: 14 },
  metricStats: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metricStat: { flex: 1, backgroundColor: '#0f0f25', padding: 12, borderRadius: 10, alignItems: 'center' },
  metricStatLabel: { color: '#888', fontSize: 12, marginBottom: 4, fontWeight: '600' },
  metricStatValue: { color: '#fff', fontSize: 20, fontWeight: '800' },
  metricVs: { padding: 4 },
  metricVsText: { color: '#555', fontSize: 12, fontWeight: '700' },
  actionHint: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#6c63ff10', padding: 16, borderRadius: 14, marginTop: 20, borderWidth: 1, borderColor: '#6c63ff20' },
  actionHintText: { flex: 1, color: '#ccc', fontSize: 14, lineHeight: 22 },
  highlight: { color: '#6c63ff', fontWeight: '700' },
});
