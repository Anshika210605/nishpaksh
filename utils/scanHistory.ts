/**
 * scanHistory.ts
 * 
 * Manages persistent scan history using AsyncStorage.
 * Stores past bias scans with dataset name, date, risk level, and full report.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const SCAN_HISTORY_KEY = '@nishpaksh_scan_history';
const ONBOARDING_KEY = '@nishpaksh_onboarding_done';

export interface ScanHistoryEntry {
  id: string;
  datasetName: string;
  date: string;
  protectedAttribute: string;
  riskLevel: 'green' | 'yellow' | 'red';
  biasScore: number;
  overallSummary: string;
  metrics: any[];
  fullReport: any;
}

/**
 * Save a new scan to history.
 */
export async function saveScanToHistory(entry: ScanHistoryEntry): Promise<void> {
  try {
    const history = await getScanHistory();
    history.unshift(entry); // Add to front (newest first)
    // Keep only last 50 scans
    const trimmed = history.slice(0, 50);
    await AsyncStorage.setItem(SCAN_HISTORY_KEY, JSON.stringify(trimmed));
  } catch (error) {
    console.error('Failed to save scan history:', error);
  }
}

/**
 * Get all scan history.
 */
export async function getScanHistory(): Promise<ScanHistoryEntry[]> {
  try {
    const data = await AsyncStorage.getItem(SCAN_HISTORY_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load scan history:', error);
    return [];
  }
}

/**
 * Clear all scan history.
 */
export async function clearScanHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SCAN_HISTORY_KEY);
  } catch (error) {
    console.error('Failed to clear scan history:', error);
  }
}

/**
 * Check if onboarding has been completed.
 */
export async function hasCompletedOnboarding(): Promise<boolean> {
  try {
    const done = await AsyncStorage.getItem(ONBOARDING_KEY);
    return done === 'true';
  } catch {
    return false;
  }
}

/**
 * Mark onboarding as completed.
 */
export async function setOnboardingComplete(): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
  } catch (error) {
    console.error('Failed to set onboarding complete:', error);
  }
}
