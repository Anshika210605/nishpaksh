/**
 * mitigation.ts
 * 
 * Implements bias mitigation strategies:
 * 1. Remove proxy features (e.g., zip code)
 * 2. Reweight training data 
 * 3. Add fairness constraints
 * 
 * Shows before/after fairness scores.
 */

import { computeFairnessMetrics, BiasReport } from './fairnessMetrics';

export interface MitigationStrategy {
  name: string;
  description: string;
  icon: string;
  applied: boolean;
}

export interface MitigationResult {
  strategy: string;
  description: string;
  beforeReport: BiasReport;
  afterReport: BiasReport;
  correctedData: Record<string, any>[];
  improvementSummary: string;
}

/**
 * Strategy 1: Remove Proxy Features
 * Removes features like zip code that may act as proxies for protected attributes.
 */
function removeProxyFeatures(
  data: Record<string, any>[],
  target: string,
): Record<string, any>[] {
  const proxyKeywords = ['zip', 'zipcode', 'zip_code', 'neighborhood', 'address'];

  return data.map(row => {
    const newRow = { ...row };
    for (const key of Object.keys(newRow)) {
      if (proxyKeywords.some(p => key.toLowerCase().includes(p))) {
        delete newRow[key];
      }
    }
    return newRow;
  });
}

/**
 * Strategy 2: Reweight/Resample Data
 * Adjusts outcomes to equalize approval rates across groups.
 * This simulates reweighting the training data.
 */
function reweightData(
  data: Record<string, any>[],
  target: string,
  protectedAttr: string,
): Record<string, any>[] {
  // Find group approval rates
  const groups = new Map<string, Record<string, any>[]>();
  for (const row of data) {
    const groupVal = String(row[protectedAttr]);
    if (!groups.has(groupVal)) groups.set(groupVal, []);
    groups.get(groupVal)!.push(row);
  }

  // Calculate target approval rate (average across groups)
  const groupRates = Array.from(groups.entries()).map(([name, rows]) => ({
    name,
    rate: rows.filter(r => r[target] === 1).length / rows.length,
    rows,
  }));

  const targetRate = groupRates.reduce((sum, g) => sum + g.rate, 0) / groupRates.length;

  // Adjust each group toward the target rate
  const corrected = data.map(row => {
    const group = String(row[protectedAttr]);
    const groupData = groups.get(group)!;
    const currentRate = groupData.filter(r => r[target] === 1).length / groupData.length;

    if (currentRate < targetRate && row[target] === 0) {
      // Under-approved group: flip some denials to approvals
      // Use credit score as merit proxy: approve those with above-median scores
      const scores = groupData.map(r => r['CreditScore'] || r['creditScore'] || 0);
      const median = scores.sort((a, b) => a - b)[Math.floor(scores.length / 2)];
      const score = row['CreditScore'] || row['creditScore'] || 0;

      if (score >= median) {
        return { ...row, [target]: 1 };
      }
    }

    return { ...row };
  });

  return corrected;
}

/**
 * Strategy 3: Apply Fairness Constraint
 * Applies a threshold-adjustment approach: adjusts decision thresholds
 * per group to equalize positive rates.
 */
function applyFairnessConstraint(
  data: Record<string, any>[],
  target: string,
  protectedAttr: string,
): Record<string, any>[] {
  // Group data
  const groups = new Map<string, Record<string, any>[]>();
  for (const row of data) {
    const groupVal = String(row[protectedAttr]);
    if (!groups.has(groupVal)) groups.set(groupVal, []);
    groups.get(groupVal)!.push(row);
  }

  // Find the group with highest approval rate
  let maxRate = 0;
  for (const [, rows] of groups) {
    const rate = rows.filter(r => r[target] === 1).length / rows.length;
    maxRate = Math.max(maxRate, rate);
  }

  // For disadvantaged groups, approve additional candidates by credit score ranking
  const corrected = [...data];
  for (const [groupName, rows] of groups) {
    const currentRate = rows.filter(r => r[target] === 1).length / rows.length;

    if (currentRate < maxRate - 0.05) { // If more than 5% below max
      // Sort denied candidates by credit score
      const denied = rows
        .filter(r => r[target] === 0)
        .sort((a, b) => (b['CreditScore'] || 0) - (a['CreditScore'] || 0));

      // Approve top candidates to match rate
      const neededApprovals = Math.ceil((maxRate - currentRate) * rows.length);
      for (let i = 0; i < Math.min(neededApprovals, denied.length); i++) {
        const idx = corrected.findIndex(r => r.id === denied[i].id);
        if (idx >= 0) {
          corrected[idx] = { ...corrected[idx], [target]: 1 };
        }
      }
    }
  }

  return corrected;
}

/**
 * Available mitigation strategies.
 */
export const MITIGATION_STRATEGIES: MitigationStrategy[] = [
  {
    name: 'Remove Proxy Features',
    description: 'Remove features like zip code that may encode race or ethnicity. This prevents the model from using indirect discrimination.',
    icon: '🗑️',
    applied: false,
  },
  {
    name: 'Reweight Training Data',
    description: 'Adjust the training data so underrepresented groups get fair representation. Qualified candidates from disadvantaged groups are re-evaluated.',
    icon: '⚖️',
    applied: false,
  },
  {
    name: 'Apply Fairness Constraint',
    description: 'Add a calibrated threshold adjustment that ensures equal opportunity across groups while maintaining merit-based decisions.',
    icon: '🛡️',
    applied: false,
  },
];

/**
 * Apply a mitigation strategy and return before/after comparison.
 */
export function applyMitigation(
  data: Record<string, any>[],
  target: string,
  protectedAttr: string,
  strategyIndex: number,
): MitigationResult {
  const strategy = MITIGATION_STRATEGIES[strategyIndex];
  const beforeReport = computeFairnessMetrics(data, target, protectedAttr);

  let correctedData: Record<string, any>[];

  switch (strategyIndex) {
    case 0:
      correctedData = removeProxyFeatures(data, target);
      break;
    case 1:
      correctedData = reweightData(data, target, protectedAttr);
      break;
    case 2:
      correctedData = applyFairnessConstraint(data, target, protectedAttr);
      break;
    default:
      correctedData = [...data];
  }

  const afterReport = computeFairnessMetrics(correctedData, target, protectedAttr);

  // Calculate improvement
  const beforeAvgDisparity = beforeReport.metrics.reduce((s, m) => s + Math.abs(m.disparityPercent), 0) / beforeReport.metrics.length;
  const afterAvgDisparity = afterReport.metrics.reduce((s, m) => s + Math.abs(m.disparityPercent), 0) / afterReport.metrics.length;
  const improvement = beforeAvgDisparity - afterAvgDisparity;

  let improvementSummary = '';
  if (improvement > 0) {
    improvementSummary = `✅ Average disparity reduced by ${Math.round(improvement)}%. Overall risk changed from ${beforeReport.overallRisk.toUpperCase()} to ${afterReport.overallRisk.toUpperCase()}.`;
  } else {
    improvementSummary = `This strategy had minimal impact on the current bias pattern. Try a different approach.`;
  }

  return {
    strategy: strategy.name,
    description: strategy.description,
    beforeReport,
    afterReport,
    correctedData,
    improvementSummary,
  };
}
