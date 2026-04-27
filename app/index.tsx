/**
 * index.tsx - Upload Screen
 * 
 * Landing screen with animated gradient background,
 * 3 preloaded sample datasets, and file upload support.
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Animated,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import FileUploader from '../components/FileUploader';
import { useStore } from '../hooks/useStore';
import {
  PRELOADED_DATASETS,
  detectColumns,
  DatasetMetadata,
  SAMPLE_LOAN_DATA,
} from '../utils/sampleData';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function UploadScreen() {
  const { setDataset, isDataLoaded, metadata, datasetName, backendAvailable } = useStore();
  const [isLoading, setIsLoading] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [fadeAnim] = useState(new Animated.Value(0));

  // Animated gradient
  const gradientAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    // Looping gradient animation
    const loopGradient = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(gradientAnim, { toValue: 1, duration: 3000, useNativeDriver: false }),
          Animated.timing(gradientAnim, { toValue: 0, duration: 3000, useNativeDriver: false }),
        ])
      ).start();
    };
    loopGradient();
  }, []);

  const handleLoadPreloaded = useCallback(async (datasetId: string) => {
    const preset = PRELOADED_DATASETS.find(d => d.id === datasetId);
    if (!preset) return;

    setLoadingId(datasetId);
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 800));

    const meta = detectColumns(preset.data);
    setDataset(preset.data, preset.name, meta);
    setIsLoading(false);
    setLoadingId(null);
  }, [setDataset]);

  const handleLoadSample = useCallback(async () => {
    await handleLoadPreloaded('loan');
  }, [handleLoadPreloaded]);

  const handleFileLoaded = useCallback(async (data: Record<string, any>[], fileName: string) => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    const meta = detectColumns(data);
    setDataset(data, fileName, meta);
    setIsLoading(false);
  }, [setDataset]);

  const gradientOpacity = gradientAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.6],
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Animated gradient background */}
      <Animated.View style={[styles.gradientBg, { opacity: gradientOpacity }]}>
        <LinearGradient
          colors={['#6c63ff15', '#0a0a1a', '#00c85310']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.inner, { opacity: fadeAnim }]}>
          {/* Hero Section */}
          <View style={styles.hero}>
            <View style={styles.logoContainer}>
              <Text style={styles.logoEmoji}>⚖️</Text>
            </View>
            <Text style={styles.appName}>Nishpaksh</Text>
            <Text style={styles.tagline}>निष्पक्ष — Unbiased AI Decisions</Text>
            <Text style={styles.description}>
              Detect, explain, and fix bias in automated decisions.{'\n'}
              Upload your dataset or try a sample below.
            </Text>
            {/* Backend status */}
            <View style={[styles.statusPill, { backgroundColor: backendAvailable ? '#00c85315' : '#ff174415' }]}>
              <View style={[styles.statusDot, { backgroundColor: backendAvailable ? '#00c853' : '#ff1744' }]} />
              <Text style={[styles.statusText, { color: backendAvailable ? '#00c853' : '#ff8a80' }]}>
                {backendAvailable ? 'Backend Connected' : 'Local Mode (Backend Offline)'}
              </Text>
            </View>
          </View>

          {/* Preloaded Datasets */}
          <View style={styles.presetsSection}>
            <Text style={styles.sectionTitle}>📊 Try a Sample Dataset</Text>
            <Text style={styles.sectionSubtitle}>
              Tap below to instantly load a dataset with known bias patterns
            </Text>

            {PRELOADED_DATASETS.map((preset) => (
              <TouchableOpacity
                key={preset.id}
                style={[
                  styles.presetCard,
                  datasetName === preset.name && styles.presetCardActive,
                ]}
                onPress={() => handleLoadPreloaded(preset.id)}
                disabled={isLoading}
                activeOpacity={0.7}
              >
                <Text style={styles.presetIcon}>{preset.icon}</Text>
                <View style={styles.presetInfo}>
                  <Text style={styles.presetName}>{preset.name}</Text>
                  <Text style={styles.presetDesc}>{preset.description}</Text>
                  <View style={styles.presetMeta}>
                    <View style={styles.presetBadge}>
                      <Text style={styles.presetBadgeText}>{preset.recordCount} records</Text>
                    </View>
                    <View style={[styles.presetBadge, styles.presetBadgeBias]}>
                      <Text style={styles.presetBadgeBiasText}>{preset.biasType}</Text>
                    </View>
                  </View>
                </View>
                {loadingId === preset.id ? (
                  <View style={styles.loadingDot}>
                    <Text style={styles.loadingDotText}>…</Text>
                  </View>
                ) : datasetName === preset.name ? (
                  <Ionicons name="checkmark-circle" size={24} color="#00c853" />
                ) : (
                  <Ionicons name="arrow-forward-circle-outline" size={24} color="#6c63ff" />
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* File Upload Component */}
          <FileUploader
            onFileLoaded={handleFileLoaded}
            onLoadSample={handleLoadSample}
            isLoading={isLoading}
          />

          {/* Dataset Preview */}
          {isDataLoaded && metadata && (
            <View style={styles.previewCard}>
              <View style={styles.previewHeader}>
                <Ionicons name="checkmark-circle" size={24} color="#00c853" />
                <Text style={styles.previewTitle}>Dataset Loaded!</Text>
              </View>

              <Text style={styles.previewFileName}>{datasetName}</Text>

              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{metadata.totalRows}</Text>
                  <Text style={styles.statLabel}>Records</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{metadata.features.length}</Text>
                  <Text style={styles.statLabel}>Features</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{metadata.protectedAttributes.length}</Text>
                  <Text style={styles.statLabel}>Protected</Text>
                </View>
              </View>

              {/* Detected Columns */}
              <View style={styles.columnsSection}>
                <Text style={styles.columnsTitle}>Auto-Detected Columns</Text>

                <View style={styles.columnGroup}>
                  <View style={styles.columnTag}>
                    <Ionicons name="flag" size={14} color="#ff1744" />
                    <Text style={styles.columnTagLabel}>Protected:</Text>
                  </View>
                  <View style={styles.columnChips}>
                    {metadata.protectedAttributes.map(attr => (
                      <View key={attr} style={[styles.chip, styles.chipProtected]}>
                        <Text style={styles.chipTextProtected}>{attr}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                <View style={styles.columnGroup}>
                  <View style={styles.columnTag}>
                    <Ionicons name="flag-outline" size={14} color="#6c63ff" />
                    <Text style={styles.columnTagLabel}>Target:</Text>
                  </View>
                  <View style={styles.columnChips}>
                    <View style={[styles.chip, styles.chipTarget]}>
                      <Text style={styles.chipTextTarget}>{metadata.target}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.columnGroup}>
                  <View style={styles.columnTag}>
                    <Ionicons name="list" size={14} color="#888" />
                    <Text style={styles.columnTagLabel}>Features:</Text>
                  </View>
                  <View style={styles.columnChips}>
                    {metadata.features.map(feat => (
                      <View key={feat} style={styles.chip}>
                        <Text style={styles.chipText}>{feat}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              {/* Navigate to Dashboard */}
              <View style={styles.nextStepContainer}>
                <Text style={styles.nextStepText}>
                  Ready to analyze! Navigate to the{' '}
                  <Text style={styles.nextStepHighlight}>Detect</Text> tab to scan for bias.
                </Text>
                <View style={styles.arrowRow}>
                  <Ionicons name="arrow-forward" size={20} color="#6c63ff" />
                  <Ionicons name="analytics" size={20} color="#6c63ff" />
                </View>
              </View>
            </View>
          )}

          {/* How It Works */}
          {!isDataLoaded && (
            <View style={styles.howItWorks}>
              <Text style={styles.howTitle}>How It Works</Text>
              {[
                { icon: 'cloud-upload' as const, step: '1', text: 'Upload your decision dataset' },
                { icon: 'analytics' as const, step: '2', text: 'Detect bias with 4 fairness metrics' },
                { icon: 'bulb' as const, step: '3', text: 'Explain individual decisions' },
                { icon: 'hammer' as const, step: '4', text: 'Apply one-click fixes' },
                { icon: 'document-text' as const, step: '5', text: 'Generate compliance reports' },
                { icon: 'time' as const, step: '6', text: 'Track all audits in history' },
              ].map((item, i) => (
                <View key={i} style={styles.howStep}>
                  <View style={styles.howStepNumber}>
                    <Text style={styles.howStepNumberText}>{item.step}</Text>
                  </View>
                  <Ionicons name={item.icon} size={22} color="#6c63ff" />
                  <Text style={styles.howStepText}>{item.text}</Text>
                </View>
              ))}
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  gradientBg: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 40,
  },
  inner: {
    padding: 20,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 28,
    paddingTop: 10,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#6c63ff15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#6c63ff30',
  },
  logoEmoji: {
    fontSize: 40,
  },
  appName: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 14,
    color: '#6c63ff',
    marginTop: 4,
    fontWeight: '500',
  },
  description: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 22,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  presetsSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionSubtitle: {
    color: '#888',
    fontSize: 13,
    marginBottom: 14,
  },
  presetCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#1a1a2e',
    padding: 16,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2a2a4a',
  },
  presetCardActive: {
    borderColor: '#00c85350',
    backgroundColor: '#00c85308',
  },
  presetIcon: {
    fontSize: 32,
  },
  presetInfo: {
    flex: 1,
  },
  presetName: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  presetDesc: {
    color: '#888',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 8,
  },
  presetMeta: {
    flexDirection: 'row',
    gap: 6,
  },
  presetBadge: {
    backgroundColor: '#0f0f25',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  presetBadgeText: {
    color: '#888',
    fontSize: 10,
    fontWeight: '600',
  },
  presetBadgeBias: {
    backgroundColor: '#ff174415',
  },
  presetBadgeBiasText: {
    color: '#ff8a80',
    fontSize: 10,
    fontWeight: '600',
  },
  loadingDot: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingDotText: {
    color: '#6c63ff',
    fontSize: 20,
    fontWeight: '800',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
    marginBottom: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#2a2a4a',
  },
  dividerText: {
    color: '#555',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  previewCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 20,
    padding: 20,
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#00c85330',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  previewTitle: {
    color: '#00c853',
    fontSize: 18,
    fontWeight: '700',
  },
  previewFileName: {
    color: '#888',
    fontSize: 13,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statItem: {
    flex: 1,
    backgroundColor: '#0f0f25',
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  statValue: {
    color: '#6c63ff',
    fontSize: 28,
    fontWeight: '800',
  },
  statLabel: {
    color: '#888',
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
  columnsSection: {
    marginBottom: 16,
  },
  columnsTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  columnGroup: {
    marginBottom: 10,
  },
  columnTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  columnTagLabel: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '600',
  },
  columnChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingLeft: 22,
  },
  chip: {
    backgroundColor: '#0f0f25',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  chipProtected: {
    backgroundColor: '#ff174415',
    borderWidth: 1,
    borderColor: '#ff174430',
  },
  chipTarget: {
    backgroundColor: '#6c63ff15',
    borderWidth: 1,
    borderColor: '#6c63ff30',
  },
  chipText: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '500',
  },
  chipTextProtected: {
    color: '#ff8a80',
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextTarget: {
    color: '#6c63ff',
    fontSize: 12,
    fontWeight: '600',
  },
  nextStepContainer: {
    backgroundColor: '#6c63ff10',
    padding: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#6c63ff20',
  },
  nextStepText: {
    flex: 1,
    color: '#ccc',
    fontSize: 14,
    lineHeight: 22,
  },
  nextStepHighlight: {
    color: '#6c63ff',
    fontWeight: '700',
  },
  arrowRow: {
    flexDirection: 'row',
    gap: 4,
  },
  howItWorks: {
    marginTop: 32,
  },
  howTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  howStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a2e',
  },
  howStepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#6c63ff20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  howStepNumberText: {
    color: '#6c63ff',
    fontSize: 13,
    fontWeight: '700',
  },
  howStepText: {
    color: '#ccc',
    fontSize: 14,
  },
});
