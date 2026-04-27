/**
 * explain.tsx - Decision Explainer Screen
 * 
 * Shows feature importance bar chart for each applicant's decision.
 * Includes counterfactual comparison and proxy warnings.
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../hooks/useStore';
import { explainDecision, DecisionExplanation } from '../utils/explainer';
import ExplainCard from '../components/ExplainCard';
import FeatureImportanceChart from '../components/FeatureImportanceChart';

export default function ExplainScreen() {
  const { dataset, metadata, isDataLoaded, selectedPerson, setSelectedPerson } = useStore();
  const [explanation, setExplanation] = useState<DecisionExplanation | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));

  const handleSelectPerson = useCallback(async (person: Record<string, any>) => {
    if (!metadata) return;

    setSelectedPerson(person);
    setIsExplaining(true);
    Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();

    await new Promise(resolve => setTimeout(resolve, 800));

    const result = explainDecision(
      person,
      dataset,
      metadata.target,
      metadata.protectedAttributes[0] || 'Gender',
      metadata.features,
    );

    setExplanation(result);
    setIsExplaining(false);
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, [dataset, metadata, setSelectedPerson, fadeAnim]);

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

  // Determine group key for display (adaptive to dataset type)
  const protectedAttr = metadata.protectedAttributes[0] || 'Gender';
  const targetCol = metadata.target;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Instructions */}
        <View style={styles.instructionCard}>
          <Ionicons name="hand-left-outline" size={24} color="#6c63ff" />
          <Text style={styles.instructionText}>
            Select a person below to understand why they were approved or denied.
          </Text>
        </View>

        {/* Person Selector */}
        <Text style={styles.sectionTitle}>📋 Select an Applicant</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.personScroller}
          contentContainerStyle={styles.personScrollerContent}
        >
          {dataset.map((person, i) => {
            const isSelected = selectedPerson === person || (selectedPerson?.id === person.id && person.id != null);
            const isApproved = person[targetCol] === 1;
            const personGroup = person[protectedAttr] || '';

            return (
              <TouchableOpacity
                key={person.id || i}
                style={[
                  styles.personCard,
                  isSelected && styles.personCardSelected,
                ]}
                onPress={() => handleSelectPerson(person)}
                activeOpacity={0.7}
              >
                <View style={styles.personHeader}>
                  <View style={[
                    styles.personAvatar,
                    { backgroundColor: '#6c63ff20' }
                  ]}>
                    <Ionicons
                      name="person"
                      size={20}
                      color="#6c63ff"
                    />
                  </View>
                  <View style={[
                    styles.outcomeBadge,
                    { backgroundColor: isApproved ? '#00c85320' : '#ff174420' }
                  ]}>
                    <Ionicons
                      name={isApproved ? 'checkmark' : 'close'}
                      size={14}
                      color={isApproved ? '#00c853' : '#ff1744'}
                    />
                  </View>
                </View>

                <Text style={styles.personId}>#{person.id || i + 1}</Text>
                <Text style={styles.personDetail} numberOfLines={1}>
                  {protectedAttr}: {personGroup}
                </Text>
                <Text style={[
                  styles.personOutcome,
                  { color: isApproved ? '#00c853' : '#ff1744' }
                ]}>
                  {isApproved ? '✓ Approved' : '✗ Denied'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Loading State */}
        {isExplaining && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#6c63ff" />
            <Text style={styles.loadingText}>Analyzing decision factors...</Text>
          </View>
        )}

        {/* Explanation Results */}
        {explanation && !isExplaining && (
          <Animated.View style={{ opacity: fadeAnim }}>
            {/* Selected Person Summary */}
            <View style={styles.selectedSummary}>
              <View style={styles.selectedHeader}>
                <Ionicons
                  name={explanation.outcome === 1 ? 'checkmark-circle' : 'close-circle'}
                  size={28}
                  color={explanation.outcome === 1 ? '#00c853' : '#ff1744'}
                />
                <View>
                  <Text style={styles.selectedName}>
                    Applicant #{explanation.person.id}
                  </Text>
                  <Text style={[
                    styles.selectedOutcome,
                    { color: explanation.outcome === 1 ? '#00c853' : '#ff1744' }
                  ]}>
                    {explanation.outcomeName}
                  </Text>
                </View>
              </View>

              {/* Quick Stats */}
              <View style={styles.quickStats}>
                {Object.entries(explanation.person)
                  .filter(([key]) => key !== 'id' && key !== targetCol)
                  .map(([key, val]) => (
                    <View key={key} style={styles.quickStat}>
                      <Text style={styles.quickStatLabel}>{key}</Text>
                      <Text style={styles.quickStatValue}>{String(val)}</Text>
                    </View>
                  ))}
              </View>
            </View>

            {/* Feature Importance Bar Chart */}
            <FeatureImportanceChart
              contributions={explanation.contributions}
              animate={true}
            />

            {/* Explanation Card */}
            <ExplainCard
              contributions={explanation.contributions}
              comparison={explanation.comparison}
              overallExplanation={explanation.overallExplanation}
              proxyWarning={explanation.proxyWarning}
            />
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
  instructionCard: { flexDirection: 'row', gap: 12, backgroundColor: '#6c63ff10', padding: 16, borderRadius: 14, marginBottom: 20, borderWidth: 1, borderColor: '#6c63ff20' },
  instructionText: { flex: 1, color: '#ccc', fontSize: 14, lineHeight: 22 },
  sectionTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  personScroller: { marginBottom: 24 },
  personScrollerContent: { gap: 10, paddingRight: 20 },
  personCard: { backgroundColor: '#1a1a2e', borderRadius: 16, padding: 14, width: 120, borderWidth: 1, borderColor: '#2a2a4a' },
  personCardSelected: { borderColor: '#6c63ff', backgroundColor: '#6c63ff10' },
  personHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  personAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  outcomeBadge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  personId: { color: '#fff', fontSize: 14, fontWeight: '700', marginBottom: 4 },
  personDetail: { color: '#888', fontSize: 11, marginBottom: 2 },
  personOutcome: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  loadingContainer: { alignItems: 'center', justifyContent: 'center', padding: 40, gap: 12 },
  loadingText: { color: '#888', fontSize: 14 },
  selectedSummary: { backgroundColor: '#1a1a2e', borderRadius: 16, padding: 18, marginBottom: 20, borderWidth: 1, borderColor: '#2a2a4a' },
  selectedHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  selectedName: { color: '#fff', fontSize: 16, fontWeight: '700' },
  selectedOutcome: { fontSize: 14, fontWeight: '600' },
  quickStats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickStat: { backgroundColor: '#0f0f25', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  quickStatLabel: { color: '#666', fontSize: 10, fontWeight: '600' },
  quickStatValue: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
