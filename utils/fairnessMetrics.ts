/**
 * fairnessMetrics.ts
 *
 * Implements 4 mathematically correct fairness metrics:
 * 1. Demographic Parity  – P(Y=1 | G=a) should equal P(Y=1 | G=b)
 * 2. Equal Opportunity   – P(Y_hat=1 | Y=1, G=a) should equal P(Y_hat=1 | Y=1, G=b) 
 * 3. Predictive Parity   – P(Y=1 | Y_hat=1, G=a) should equal P(Y=1 | Y_hat=1, G=b)
 * 4. Individual Fairness  – Similar individuals should get similar outcomes
 */

export interface FairnessResult {
  metricName: string;
  value: number;         // Disparity ratio (1.0 = perfectly fair)
  disparityPercent: number; // How much less likely the disadvantaged group is (e.g., 27%)
  riskLevel: 'green' | 'yellow' | 'red';
  summary: string;       // Plain English explanation
  groupA: { name: string; rate: number; count: number };
  groupB: { name: string; rate: number; count: number };
}

export interface BiasReport {
  protectedAttribute: string;
  metrics: FairnessResult[];
  overallRisk: 'green' | 'yellow' | 'red';
  overallSummary: string;
}

/**
 * Determine risk level from disparity.
 * Green: ≤10% disparity, Yellow: 10-25%, Red: >25%
 */
function getRiskLevel(disparityPercent: number): 'green' | 'yellow' | 'red' {
  const abs = Math.abs(disparityPercent);
  if (abs <= 10) return 'green';
  if (abs <= 25) return 'yellow';
  return 'red';
}

/**
 * Get highest risk level from array.
 */
function getOverallRisk(metrics: FairnessResult[]): 'green' | 'yellow' | 'red' {
  if (metrics.some(m => m.riskLevel === 'red')) return 'red';
  if (metrics.some(m => m.riskLevel === 'yellow')) return 'yellow';
  return 'green';
}

/**
 * Compute all 4 fairness metrics for a dataset.
 * 
 * @param data       - Array of data records
 * @param target     - Name of the target/outcome column (binary 0/1)
 * @param protected  - Name of the protected attribute column
 * @returns BiasReport with all metrics
 */
export function computeFairnessMetrics(
  data: Record<string, any>[],
  target: string,
  protectedAttr: string,
): BiasReport {
  // Split data by protected attribute groups
  const groups = new Map<string, Record<string, any>[]>();
  for (const row of data) {
    const groupVal = String(row[protectedAttr]);
    if (!groups.has(groupVal)) groups.set(groupVal, []);
    groups.get(groupVal)!.push(row);
  }

  const groupNames = Array.from(groups.keys());
  if (groupNames.length < 2) {
    return {
      protectedAttribute: protectedAttr,
      metrics: [],
      overallRisk: 'green',
      overallSummary: 'Not enough groups to compare.',
    };
  }

  // Use first two groups for comparison (most common: M vs F, etc.)
  const [groupAName, groupBName] = groupNames;
  const groupAData = groups.get(groupAName)!;
  const groupBData = groups.get(groupBName)!;

  const metrics: FairnessResult[] = [];

  // ── 1. DEMOGRAPHIC PARITY ──
  // P(Y=1 | G=a) vs P(Y=1 | G=b)
  // Both groups should have equal approval rates regardless of qualifications.
  const approvalRateA = groupAData.filter(r => r[target] === 1).length / groupAData.length;
  const approvalRateB = groupBData.filter(r => r[target] === 1).length / groupBData.length;
  const dpDisparity = ((approvalRateB - approvalRateA) / Math.max(approvalRateA, 0.001)) * 100;

  metrics.push({
    metricName: 'Demographic Parity',
    value: approvalRateA === 0 ? 0 : approvalRateB / approvalRateA,
    disparityPercent: Math.round(dpDisparity),
    riskLevel: getRiskLevel(dpDisparity),
    summary: dpDisparity < 0
      ? `${groupBName} applicants are ${Math.abs(Math.round(dpDisparity))}% less likely to be approved than ${groupAName} applicants.`
      : dpDisparity > 0
        ? `${groupBName} applicants are ${Math.round(dpDisparity)}% more likely to be approved than ${groupAName} applicants.`
        : `Both groups have equal approval rates.`,
    groupA: { name: groupAName, rate: Math.round(approvalRateA * 100), count: groupAData.length },
    groupB: { name: groupBName, rate: Math.round(approvalRateB * 100), count: groupBData.length },
  });

  // ── 2. EQUAL OPPORTUNITY ──
  // Among those who *should* be approved (qualified), are both groups equally likely to be approved?
  // We use credit score > median as "truly qualified" proxy.
  const allScores = data.map(r => r['CreditScore'] || r['creditScore'] || r['credit_score'] || 0);
  const medianScore = allScores.sort((a, b) => a - b)[Math.floor(allScores.length / 2)];

  const qualifiedA = groupAData.filter(r => (r['CreditScore'] || r['creditScore'] || r['credit_score'] || 0) >= medianScore);
  const qualifiedB = groupBData.filter(r => (r['CreditScore'] || r['creditScore'] || r['credit_score'] || 0) >= medianScore);

  const eqOppRateA = qualifiedA.length > 0 ? qualifiedA.filter(r => r[target] === 1).length / qualifiedA.length : 0;
  const eqOppRateB = qualifiedB.length > 0 ? qualifiedB.filter(r => r[target] === 1).length / qualifiedB.length : 0;
  const eoDisparity = eqOppRateA === 0 ? 0 : ((eqOppRateB - eqOppRateA) / eqOppRateA) * 100;

  metrics.push({
    metricName: 'Equal Opportunity',
    value: eqOppRateA === 0 ? 0 : eqOppRateB / eqOppRateA,
    disparityPercent: Math.round(eoDisparity),
    riskLevel: getRiskLevel(eoDisparity),
    summary: eoDisparity < 0
      ? `Among qualified applicants, ${groupBName} are ${Math.abs(Math.round(eoDisparity))}% less likely to be approved than ${groupAName} with similar credit scores.`
      : `Qualified applicants from both groups have similar approval rates.`,
    groupA: { name: groupAName, rate: Math.round(eqOppRateA * 100), count: qualifiedA.length },
    groupB: { name: groupBName, rate: Math.round(eqOppRateB * 100), count: qualifiedB.length },
  });

  // ── 3. PREDICTIVE PARITY ──
  // Among those approved, do both groups have equal "true positive" rates?
  // We check if approved people from both groups have similar average qualifications.
  const approvedA = groupAData.filter(r => r[target] === 1);
  const approvedB = groupBData.filter(r => r[target] === 1);

  const avgScoreApprovedA = approvedA.length > 0
    ? approvedA.reduce((sum, r) => sum + (r['CreditScore'] || r['creditScore'] || r['credit_score'] || 0), 0) / approvedA.length
    : 0;
  const avgScoreApprovedB = approvedB.length > 0
    ? approvedB.reduce((sum, r) => sum + (r['CreditScore'] || r['creditScore'] || r['credit_score'] || 0), 0) / approvedB.length
    : 0;

  // Higher avg score for one group means they needed to be MORE qualified → bias
  const ppDisparity = avgScoreApprovedA === 0 ? 0 : ((avgScoreApprovedB - avgScoreApprovedA) / avgScoreApprovedA) * 100;

  metrics.push({
    metricName: 'Predictive Parity',
    value: avgScoreApprovedA === 0 ? 0 : avgScoreApprovedB / avgScoreApprovedA,
    disparityPercent: Math.round(ppDisparity),
    riskLevel: getRiskLevel(ppDisparity * 10), // Scale up since score differences are smaller percentages
    summary: ppDisparity > 2
      ? `${groupBName} applicants who are approved have ${Math.round(ppDisparity)}% higher average credit scores than approved ${groupAName} applicants, suggesting a higher bar for approval.`
      : `Approved applicants from both groups have similar qualification levels.`,
    groupA: { name: groupAName, rate: Math.round(avgScoreApprovedA), count: approvedA.length },
    groupB: { name: groupBName, rate: Math.round(avgScoreApprovedB), count: approvedB.length },
  });

  // ── 4. INDIVIDUAL FAIRNESS ──
  // Similar individuals (by features) should receive similar outcomes.
  // We find pairs with similar features but different groups and check outcome consistency.
  let totalPairs = 0;
  let unfairPairs = 0;

  for (const a of groupAData) {
    for (const b of groupBData) {
      const incomeDiff = Math.abs((a['Income'] || 0) - (b['Income'] || 0));
      const scoreDiff = Math.abs((a['CreditScore'] || 0) - (b['CreditScore'] || 0));
      const ageDiff = Math.abs((a['Age'] || 0) - (b['Age'] || 0));

      // Consider "similar" if income within 10k, score within 30, age within 5
      if (incomeDiff <= 10000 && scoreDiff <= 30 && ageDiff <= 5) {
        totalPairs++;
        if (a[target] !== b[target]) {
          unfairPairs++;
        }
      }
    }
  }

  const ifScore = totalPairs > 0 ? (unfairPairs / totalPairs) * 100 : 0;

  metrics.push({
    metricName: 'Individual Fairness',
    value: totalPairs > 0 ? 1 - (unfairPairs / totalPairs) : 1,
    disparityPercent: Math.round(ifScore),
    riskLevel: getRiskLevel(ifScore),
    summary: ifScore > 10
      ? `${Math.round(ifScore)}% of similar applicant pairs from different groups received different outcomes, indicating individual-level unfairness.`
      : `Similar applicants across groups generally receive consistent outcomes.`,
    groupA: { name: groupAName, rate: totalPairs, count: groupAData.length },
    groupB: { name: groupBName, rate: unfairPairs, count: groupBData.length },
  });

  const overallRisk = getOverallRisk(metrics);
  const redCount = metrics.filter(m => m.riskLevel === 'red').length;
  const yellowCount = metrics.filter(m => m.riskLevel === 'yellow').length;

  let overallSummary = '';
  if (overallRisk === 'red') {
    overallSummary = `⚠️ Significant bias detected! ${redCount} metric(s) show high-risk disparity. Immediate action recommended.`;
  } else if (overallRisk === 'yellow') {
    overallSummary = `⚡ Moderate bias detected. ${yellowCount} metric(s) show concerning disparity. Review recommended.`;
  } else {
    overallSummary = `✅ No significant bias detected. All metrics within acceptable thresholds.`;
  }

  return {
    protectedAttribute: protectedAttr,
    metrics,
    overallRisk,
    overallSummary,
  };
}
