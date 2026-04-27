/**
 * api.ts
 * 
 * API client for the Nishpaksh FastAPI backend.
 * Falls back to local computation if the backend is unreachable.
 */

// ─── Configuration ─────────────────────────────────────────────
// Change this to your computer's local IP when running with the backend.
// Find your IP: ipconfig (Windows) or ifconfig (Mac/Linux)
const BASE_URL = 'http://192.168.1.7:8000';
const TIMEOUT_MS = 8000;

// ─── Types ─────────────────────────────────────────────────────

export interface UploadResponse {
  success: boolean;
  fileName: string;
  data: Record<string, any>[];
  metadata: {
    columns: string[];
    features: string[];
    target: string;
    protectedAttributes: string[];
    totalRows: number;
  };
}

export interface DetectResponse {
  success: boolean;
  report: {
    protectedAttribute: string;
    metrics: any[];
    overallRisk: 'green' | 'yellow' | 'red';
    overallSummary: string;
    biasScore: number;
  };
}

export interface FixResponse {
  success: boolean;
  strategy: string;
  beforeReport: any;
  afterReport: any;
  correctedData: Record<string, any>[];
  improvementSummary: string;
}

export interface ComplianceReport {
  title: string;
  generatedAt: string;
  datasetName: string;
  totalRecords: number;
  protectedAttribute: string;
  biasSummary: {
    overallRisk: string;
    overallSummary: string;
    biasScore: number;
    metricsAnalyzed: number;
    highRiskCount: number;
    mediumRiskCount: number;
    lowRiskCount: number;
  };
  fairnessMetrics: any[];
  groupComparisons: any;
  legalReferences: any[];
  recommendedFixes: string[];
}

export interface ReportResponse {
  success: boolean;
  report: ComplianceReport;
}

// ─── Helper ────────────────────────────────────────────────────

async function fetchWithTimeout(url: string, options: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

// ─── API health check ──────────────────────────────────────────

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(`${BASE_URL}/`, { method: 'GET' });
    return res.ok;
  } catch {
    return false;
  }
}

// ─── Upload endpoint ───────────────────────────────────────────

export async function apiUploadFile(fileUri: string, fileName: string): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', {
    uri: fileUri,
    name: fileName,
    type: fileName.endsWith('.json') ? 'application/json' : 'text/csv',
  } as any);

  const res = await fetchWithTimeout(`${BASE_URL}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Upload failed');
  }

  return res.json();
}

// ─── Detect endpoint ───────────────────────────────────────────

export async function apiDetectBias(
  dataset: Record<string, any>[],
  protectedAttribute: string,
  target: string,
): Promise<DetectResponse> {
  const res = await fetchWithTimeout(`${BASE_URL}/detect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataset, protectedAttribute, target }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Detection failed');
  }

  return res.json();
}

// ─── Fix endpoint ──────────────────────────────────────────────

export async function apiFixBias(
  dataset: Record<string, any>[],
  protectedAttribute: string,
  target: string,
  strategy: string,
): Promise<FixResponse> {
  const res = await fetchWithTimeout(`${BASE_URL}/fix`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataset, protectedAttribute, target, strategy }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Fix failed');
  }

  return res.json();
}

// ─── Report endpoint ───────────────────────────────────────────

export async function apiGenerateReport(
  dataset: Record<string, any>[],
  protectedAttribute: string,
  target: string,
  datasetName: string,
): Promise<ReportResponse> {
  const res = await fetchWithTimeout(`${BASE_URL}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataset, protectedAttribute, target, datasetName }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Report generation failed');
  }

  return res.json();
}
