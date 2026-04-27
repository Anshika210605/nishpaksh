/**
 * explainer.ts
 * 
 * Explains individual decisions by analyzing which features drove the outcome
 * and comparing with similar individuals from different demographic groups.
 */

export interface FeatureContribution {
  feature: string;
  value: any;
  impact: 'positive' | 'negative' | 'neutral';
  weight: number;        // -1 to 1, how much this feature influenced the decision
  isProxy: boolean;      // Whether this feature is a known proxy for protected attributes
  explanation: string;
}

export interface ComparisonResult {
  originalPerson: Record<string, any>;
  comparisonPerson: Record<string, any>;
  originalOutcome: number;
  comparisonOutcome: number;
  differingFeatures: string[];
  explanation: string;
}

export interface DecisionExplanation {
  person: Record<string, any>;
  outcome: number;
  outcomeName: string;
  contributions: FeatureContribution[];
  comparison: ComparisonResult | null;
  overallExplanation: string;
  proxyWarning: string | null;
}

// Known proxy features that may encode protected attributes
const PROXY_FEATURES: Record<string, string> = {
  'zipcode': 'race/ethnicity',
  'zip_code': 'race/ethnicity',
  'zip': 'race/ethnicity',
  'neighborhood': 'race/ethnicity',
  'address': 'race/ethnicity',
  'school': 'socioeconomic status',
  'university': 'socioeconomic status',
  'name': 'gender/race',
  'firstname': 'gender/race',
  'lastname': 'race/ethnicity',
};

/**
 * Compute feature weights using a simple logistic-regression-like approach.
 * For each feature, we compute its correlation with the outcome.
 */
function computeFeatureWeights(
  data: Record<string, any>[],
  target: string,
  features: string[]
): Map<string, number> {
  const weights = new Map<string, number>();

  for (const feature of features) {
    const values = data.map(r => {
      const v = r[feature];
      return typeof v === 'number' ? v : 0;
    });

    const outcomes = data.map(r => r[target]);

    // Compute point-biserial correlation
    const n = values.length;
    if (n === 0) {
      weights.set(feature, 0);
      continue;
    }

    const meanVal = values.reduce((a, b) => a + b, 0) / n;
    const meanOut = outcomes.reduce((a: number, b: number) => a + b, 0) / n;

    let covariance = 0;
    let varVal = 0;
    let varOut = 0;

    for (let i = 0; i < n; i++) {
      covariance += (values[i] - meanVal) * (outcomes[i] - meanOut);
      varVal += (values[i] - meanVal) ** 2;
      varOut += (outcomes[i] - meanOut) ** 2;
    }

    const denom = Math.sqrt(varVal * varOut);
    const correlation = denom === 0 ? 0 : covariance / denom;
    weights.set(feature, correlation);
  }

  return weights;
}

/**
 * Find the most similar person from a different demographic group.
 */
function findSimilarPerson(
  person: Record<string, any>,
  data: Record<string, any>[],
  protectedAttr: string,
  features: string[]
): Record<string, any> | null {
  const personGroup = person[protectedAttr];
  const otherGroup = data.filter(r => String(r[protectedAttr]) !== String(personGroup));

  if (otherGroup.length === 0) return null;

  let bestMatch: Record<string, any> | null = null;
  let bestDistance = Infinity;

  for (const candidate of otherGroup) {
    let distance = 0;
    for (const feat of features) {
      const pVal = typeof person[feat] === 'number' ? person[feat] : 0;
      const cVal = typeof candidate[feat] === 'number' ? candidate[feat] : 0;
      // Normalize by approximate range
      const range = Math.max(Math.abs(pVal), Math.abs(cVal), 1);
      distance += ((pVal - cVal) / range) ** 2;
    }
    distance = Math.sqrt(distance);

    if (distance < bestDistance) {
      bestDistance = distance;
      bestMatch = candidate;
    }
  }

  return bestMatch;
}

/**
 * Generate a full explanation for a single person's decision.
 */
export function explainDecision(
  person: Record<string, any>,
  data: Record<string, any>[],
  target: string,
  protectedAttr: string,
  features: string[]
): DecisionExplanation {
  const outcome = person[target];
  const outcomeName = outcome === 1 ? 'Approved' : 'Denied';

  // Compute feature weights
  const weights = computeFeatureWeights(data, target, features);

  // Analyze each feature's contribution
  const contributions: FeatureContribution[] = [];
  let proxyWarning: string | null = null;

  for (const feature of features) {
    const value = person[feature];
    const weight = weights.get(feature) || 0;
    const lowerFeat = feature.toLowerCase().replace(/\s+/g, '');
    const isProxy = Object.keys(PROXY_FEATURES).some(p => lowerFeat.includes(p));
    const proxyFor = Object.entries(PROXY_FEATURES).find(([k]) => lowerFeat.includes(k));

    let impact: 'positive' | 'negative' | 'neutral' = 'neutral';
    if (Math.abs(weight) > 0.1) {
      // Determine if this feature helped or hurt the person
      if (typeof value === 'number') {
        const mean = data.reduce((s, r) => s + (typeof r[feature] === 'number' ? r[feature] : 0), 0) / data.length;
        if ((value > mean && weight > 0) || (value < mean && weight < 0)) {
          impact = 'positive';
        } else {
          impact = 'negative';
        }
      }
    }

    let explanation = '';
    if (isProxy && proxyFor) {
      explanation = `${feature} (value: ${value}) may be acting as a proxy for ${proxyFor[1]}. This feature ${impact === 'negative' ? 'negatively' : 'positively'} influenced the decision.`;
      if (outcome === 0 && impact === 'negative') {
        proxyWarning = `This applicant may have been denied due to ${feature} (a potential proxy for ${proxyFor[1]}). A similar applicant with a different ${feature} might have been approved.`;
      }
    } else {
      explanation = `${feature} = ${value}: This feature had a ${Math.abs(weight) > 0.3 ? 'strong' : Math.abs(weight) > 0.1 ? 'moderate' : 'weak'} ${impact} effect on the decision.`;
    }

    contributions.push({
      feature,
      value,
      impact,
      weight: Math.round(weight * 100) / 100,
      isProxy,
      explanation,
    });
  }

  // Sort by absolute weight (most influential first)
  contributions.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));

  // Find similar person from different group for comparison
  const similarPerson = findSimilarPerson(person, data, protectedAttr, features);
  let comparison: ComparisonResult | null = null;

  if (similarPerson) {
    const differingFeatures: string[] = [];
    differingFeatures.push(protectedAttr); // Always different

    for (const feat of features) {
      if (person[feat] !== similarPerson[feat]) {
        differingFeatures.push(feat);
      }
    }

    const compOutcome = similarPerson[target];
    let compExplanation = '';

    if (outcome !== compOutcome) {
      compExplanation = `This applicant was ${outcomeName.toLowerCase()} while a similar applicant (${similarPerson[protectedAttr]}, similar qualifications) was ${compOutcome === 1 ? 'approved' : 'denied'}. The key differences are: ${differingFeatures.join(', ')}.`;
    } else {
      compExplanation = `A similar applicant from a different group (${similarPerson[protectedAttr]}) received the same outcome (${outcomeName.toLowerCase()}).`;
    }

    comparison = {
      originalPerson: person,
      comparisonPerson: similarPerson,
      originalOutcome: outcome,
      comparisonOutcome: compOutcome,
      differingFeatures,
      explanation: compExplanation,
    };
  }

  // Build overall explanation
  const topFactors = contributions.slice(0, 3).map(c => c.feature).join(', ');
  const overallExplanation = `This applicant was ${outcomeName.toLowerCase()}. The top factors were: ${topFactors}.${proxyWarning ? ' ⚠️ ' + proxyWarning : ''}`;

  return {
    person,
    outcome,
    outcomeName,
    contributions,
    comparison,
    overallExplanation,
    proxyWarning,
  };
}
