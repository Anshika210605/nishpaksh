/**
 * video.tsx - Audit Log Screen (renamed from Record)
 * 
 * Shows a history of all past bias scans with dataset name, date,
 * risk level, and protected attribute. Each entry is tappable to
 * view the full scan report.
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../hooks/useStore';
import { ScanHistoryEntry, clearScanHistory } from '../utils/scanHistory';
import RiskBadge from '../components/RiskBadge';

export default function AuditLogScreen() {
  const { scanHistory, loadScanHistory, setScanHistory } = useStore();
  const [selectedScan, setSelectedScan] = useState<ScanHistoryEntry | null>(null);
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  const handleSelectScan = useCallback((scan: ScanHistoryEntry) => {
    if (selectedScan?.id === scan.id) {
      setSelectedScan(null);
    } else {
      setSelectedScan(scan);
    }
  }, [selectedScan]);

  const handleClearHistory = useCallback(() => {
    Alert.alert(
      'Clear Audit History',
      'Are you sure you want to delete all scan history? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await clearScanHistory();
            setScanHistory([]);
          },
        },
      ]
    );
  }, [setScanHistory]);

  const formatDate = (isoDate: string): string => {
    const d = new Date(isoDate);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getRiskIcon = (risk: string): string => {
    switch (risk) {
      case 'red': return '🚨';
      case 'yellow': return '⚠️';
      default: return '✅';
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fadeAnim }}>
          {/* Header */}
          <View style={styles.headerCard}>
            <View style={styles.headerIcon}>
              <Ionicons name="time" size={40} color="#6c63ff" />
            </View>
            <Text style={styles.headerTitle}>Audit Log</Text>
            <Text style={styles.headerSubtitle}>
              Track all past bias scans and review their results.
              {'\n'}Each entry preserves the complete scan report.
            </Text>
          </View>

          {/* Stats bar */}
          {scanHistory.length > 0 && (
            <View style={styles.statsBar}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{scanHistory.length}</Text>
                <Text style={styles.statLabel}>Total Scans</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#ff1744' }]}>
                  {scanHistory.filter(s => s.riskLevel === 'red').length}
                </Text>
                <Text style={styles.statLabel}>High Risk</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#ffd600' }]}>
                  {scanHistory.filter(s => s.riskLevel === 'yellow').length}
                </Text>
                <Text style={styles.statLabel}>Medium</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#00c853' }]}>
                  {scanHistory.filter(s => s.riskLevel === 'green').length}
                </Text>
                <Text style={styles.statLabel}>Low Risk</Text>
              </View>
            </View>
          )}

          {/* Empty State */}
          {scanHistory.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={64} color="#333" />
              <Text style={styles.emptyTitle}>No Scans Yet</Text>
              <Text style={styles.emptySubtitle}>
                Go to the Upload tab, load a dataset, and run a bias scan.{'\n'}
                Your scan history will appear here.
              </Text>
            </View>
          )}

          {/* Scan History List */}
          {scanHistory.length > 0 && (
            <View style={styles.historySection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>📋 Scan History</Text>
                <TouchableOpacity onPress={handleClearHistory}>
                  <Ionicons name="trash-outline" size={20} color="#ff174480" />
                </TouchableOpacity>
              </View>

              {scanHistory.map((scan, i) => (
                <TouchableOpacity
                  key={scan.id || i}
                  style={[
                    styles.scanCard,
                    selectedScan?.id === scan.id && styles.scanCardActive,
                  ]}
                  onPress={() => handleSelectScan(scan)}
                  activeOpacity={0.7}
                >
                  {/* Scan header */}
                  <View style={styles.scanHeader}>
                    <View style={styles.scanMainInfo}>
                      <Text style={styles.scanRiskIcon}>{getRiskIcon(scan.riskLevel)}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.scanDataset} numberOfLines={1}>{scan.datasetName}</Text>
                        <Text style={styles.scanDate}>{formatDate(scan.date)}</Text>
                      </View>
                    </View>
                    <View style={styles.scanRight}>
                      <RiskBadge risk={scan.riskLevel} size="small" />
                      <Ionicons
                        name={selectedScan?.id === scan.id ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color="#555"
                      />
                    </View>
                  </View>

                  {/* Scan metadata */}
                  <View style={styles.scanMeta}>
                    <View style={styles.scanMetaTag}>
                      <Ionicons name="shield-outline" size={12} color="#6c63ff" />
                      <Text style={styles.scanMetaText}>{scan.protectedAttribute}</Text>
                    </View>
                    <View style={styles.scanMetaTag}>
                      <Ionicons name="speedometer-outline" size={12} color="#888" />
                      <Text style={styles.scanMetaText}>Score: {scan.biasScore}/100</Text>
                    </View>
                  </View>

                  {/* Expanded report */}
                  {selectedScan?.id === scan.id && (
                    <View style={styles.expandedReport}>
                      <View style={styles.divider} />
                      <Text style={styles.expandedTitle}>Full Report</Text>
                      <Text style={styles.expandedSummary}>{scan.overallSummary}</Text>

                      {/* Metrics */}
                      {scan.metrics.map((metric: any, j: number) => (
                        <View key={j} style={styles.expandedMetric}>
                          <View style={styles.expandedMetricHeader}>
                            <Text style={styles.expandedMetricName}>{metric.metricName}</Text>
                            <RiskBadge risk={metric.riskLevel} size="small" />
                          </View>
                          <Text style={styles.expandedMetricSummary}>{metric.summary}</Text>
                          <View style={styles.expandedMetricStats}>
                            <Text style={styles.expandedStatText}>
                              {metric.groupA.name}: {metric.groupA.rate}%
                            </Text>
                            <Text style={styles.expandedStatVs}>vs</Text>
                            <Text style={[styles.expandedStatText, {
                              color: metric.riskLevel === 'red' ? '#ff1744' : metric.riskLevel === 'yellow' ? '#ffd600' : '#00c853'
                            }]}>
                              {metric.groupB.name}: {metric.groupB.rate}%
                            </Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a0a1a' },
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  headerCard: { alignItems: 'center', backgroundColor: '#1a1a2e', borderRadius: 20, padding: 28, marginBottom: 20, borderWidth: 1, borderColor: '#2a2a4a' },
  headerIcon: { width: 72, height: 72, borderRadius: 20, backgroundColor: '#6c63ff15', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: '800', marginBottom: 8 },
  headerSubtitle: { color: '#888', fontSize: 14, textAlign: 'center', lineHeight: 22 },
  statsBar: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statItem: { flex: 1, backgroundColor: '#1a1a2e', borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#2a2a4a' },
  statValue: { color: '#6c63ff', fontSize: 24, fontWeight: '800' },
  statLabel: { color: '#888', fontSize: 10, fontWeight: '600', marginTop: 4 },
  emptyState: { alignItems: 'center', justifyContent: 'center', padding: 40, marginTop: 40 },
  emptyTitle: { color: '#666', fontSize: 20, fontWeight: '700', marginTop: 16 },
  emptySubtitle: { color: '#444', fontSize: 14, marginTop: 8, textAlign: 'center', lineHeight: 22 },
  historySection: { marginTop: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  scanCard: { backgroundColor: '#1a1a2e', borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: '#2a2a4a' },
  scanCardActive: { borderColor: '#6c63ff30', backgroundColor: '#6c63ff08' },
  scanHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scanMainInfo: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  scanRiskIcon: { fontSize: 24 },
  scanDataset: { color: '#fff', fontSize: 15, fontWeight: '600' },
  scanDate: { color: '#888', fontSize: 12, marginTop: 2 },
  scanRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  scanMeta: { flexDirection: 'row', gap: 12, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#0f0f25' },
  scanMetaTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  scanMetaText: { color: '#888', fontSize: 12, fontWeight: '500' },
  expandedReport: { marginTop: 4 },
  divider: { height: 1, backgroundColor: '#2a2a4a', marginVertical: 12 },
  expandedTitle: { color: '#6c63ff', fontSize: 14, fontWeight: '700', marginBottom: 8 },
  expandedSummary: { color: '#ccc', fontSize: 13, lineHeight: 20, marginBottom: 12 },
  expandedMetric: { backgroundColor: '#0f0f25', borderRadius: 12, padding: 14, marginBottom: 8 },
  expandedMetricHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  expandedMetricName: { color: '#fff', fontSize: 14, fontWeight: '600' },
  expandedMetricSummary: { color: '#aaa', fontSize: 12, lineHeight: 18, marginBottom: 8 },
  expandedMetricStats: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  expandedStatText: { color: '#ccc', fontSize: 12, fontWeight: '600' },
  expandedStatVs: { color: '#555', fontSize: 11, fontWeight: '700' },
});
