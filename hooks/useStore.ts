/**
 * useStore.ts
 * 
 * Global state management with Zustand.
 * Manages dataset, bias reports, mitigation results, scan history, and UI state.
 */

import { create } from 'zustand';
import { BiasReport } from '../utils/fairnessMetrics';
import { MitigationResult } from '../utils/mitigation';
import { DatasetMetadata } from '../utils/sampleData';
import { ScanHistoryEntry, saveScanToHistory, getScanHistory } from '../utils/scanHistory';

export interface AppState {
  // Dataset
  dataset: Record<string, any>[];
  datasetName: string;
  metadata: DatasetMetadata | null;
  isDataLoaded: boolean;

  // Bias Analysis
  biasReport: (BiasReport & { biasScore?: number }) | null;
  isAnalyzing: boolean;

  // Mitigation
  mitigationResult: MitigationResult | null;
  correctedData: Record<string, any>[] | null;

  // Selected person for explanation
  selectedPerson: Record<string, any> | null;

  // Scan History (for Audit Log)
  scanHistory: ScanHistoryEntry[];

  // Onboarding
  showOnboarding: boolean;

  // Backend connectivity
  backendAvailable: boolean;

  // Actions
  setDataset: (data: Record<string, any>[], name: string, meta: DatasetMetadata) => void;
  setBiasReport: (report: BiasReport & { biasScore?: number }) => void;
  setIsAnalyzing: (val: boolean) => void;
  setMitigationResult: (result: MitigationResult) => void;
  setSelectedPerson: (person: Record<string, any> | null) => void;
  setScanHistory: (history: ScanHistoryEntry[]) => void;
  addScanToHistory: (entry: ScanHistoryEntry) => void;
  setShowOnboarding: (show: boolean) => void;
  setBackendAvailable: (available: boolean) => void;
  loadScanHistory: () => Promise<void>;
  reset: () => void;
}

const initialState = {
  dataset: [] as Record<string, any>[],
  datasetName: '',
  metadata: null as DatasetMetadata | null,
  isDataLoaded: false,
  biasReport: null as (BiasReport & { biasScore?: number }) | null,
  isAnalyzing: false,
  mitigationResult: null as MitigationResult | null,
  correctedData: null as Record<string, any>[] | null,
  selectedPerson: null as Record<string, any> | null,
  scanHistory: [] as ScanHistoryEntry[],
  showOnboarding: true,
  backendAvailable: false,
};

export const useStore = create<AppState>((set, get) => ({
  ...initialState,

  setDataset: (data, name, meta) => set({
    dataset: data,
    datasetName: name,
    metadata: meta,
    isDataLoaded: true,
    biasReport: null,
    mitigationResult: null,
    correctedData: null,
  }),

  setBiasReport: (report) => set({ biasReport: report }),
  setIsAnalyzing: (val) => set({ isAnalyzing: val }),

  setMitigationResult: (result) => set({
    mitigationResult: result,
    correctedData: result.correctedData,
  }),

  setSelectedPerson: (person) => set({ selectedPerson: person }),

  setScanHistory: (history) => set({ scanHistory: history }),

  addScanToHistory: async (entry) => {
    await saveScanToHistory(entry);
    const newHistory = [entry, ...get().scanHistory].slice(0, 50);
    set({ scanHistory: newHistory });
  },

  setShowOnboarding: (show) => set({ showOnboarding: show }),
  setBackendAvailable: (available) => set({ backendAvailable: available }),

  loadScanHistory: async () => {
    const history = await getScanHistory();
    set({ scanHistory: history });
  },

  reset: () => set(initialState),
}));
