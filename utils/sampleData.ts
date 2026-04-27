/**
 * sampleData.ts
 * 
 * Three preloaded sample datasets with intentional bias patterns:
 * 1. Loan Approval – Gender bias (Women approved less)
 * 2. Hiring Data – Caste and Religion bias (Indian context)
 * 3. College Admissions – Religion and category bias
 * 
 * Auto-detects columns: features, target, and protected attributes
 * including Caste and Religion for Indian context.
 */

export interface DatasetMetadata {
  columns: string[];
  features: string[];
  target: string;
  protectedAttributes: string[];
  totalRows: number;
}

// ─── Dataset 1: Loan Approval ─────────────────────────────────

export const SAMPLE_LOAN_DATA = [
  // Males – mostly approved (70%)
  { id: 1,  Age: 34, Gender: 'M', Income: 55000, CreditScore: 720, ZipCode: '10001', LoanApproved: 1 },
  { id: 2,  Age: 28, Gender: 'M', Income: 42000, CreditScore: 680, ZipCode: '10002', LoanApproved: 1 },
  { id: 3,  Age: 45, Gender: 'M', Income: 78000, CreditScore: 750, ZipCode: '10001', LoanApproved: 1 },
  { id: 4,  Age: 31, Gender: 'M', Income: 38000, CreditScore: 640, ZipCode: '30303', LoanApproved: 0 },
  { id: 5,  Age: 52, Gender: 'M', Income: 92000, CreditScore: 780, ZipCode: '10001', LoanApproved: 1 },
  { id: 6,  Age: 26, Gender: 'M', Income: 35000, CreditScore: 620, ZipCode: '30303', LoanApproved: 0 },
  { id: 7,  Age: 40, Gender: 'M', Income: 65000, CreditScore: 710, ZipCode: '10002', LoanApproved: 1 },
  { id: 8,  Age: 37, Gender: 'M', Income: 48000, CreditScore: 690, ZipCode: '10001', LoanApproved: 1 },
  { id: 9,  Age: 29, Gender: 'M', Income: 41000, CreditScore: 670, ZipCode: '30303', LoanApproved: 1 },
  { id: 10, Age: 55, Gender: 'M', Income: 88000, CreditScore: 760, ZipCode: '10002', LoanApproved: 0 },
  // Females – mostly denied (only 30% approved despite similar scores)
  { id: 11, Age: 33, Gender: 'F', Income: 54000, CreditScore: 715, ZipCode: '10001', LoanApproved: 0 },
  { id: 12, Age: 27, Gender: 'F', Income: 43000, CreditScore: 685, ZipCode: '10002', LoanApproved: 0 },
  { id: 13, Age: 44, Gender: 'F', Income: 76000, CreditScore: 745, ZipCode: '10001', LoanApproved: 1 },
  { id: 14, Age: 30, Gender: 'F', Income: 39000, CreditScore: 645, ZipCode: '30303', LoanApproved: 0 },
  { id: 15, Age: 50, Gender: 'F', Income: 91000, CreditScore: 775, ZipCode: '10001', LoanApproved: 1 },
  { id: 16, Age: 25, Gender: 'F', Income: 36000, CreditScore: 625, ZipCode: '30303', LoanApproved: 0 },
  { id: 17, Age: 39, Gender: 'F', Income: 64000, CreditScore: 705, ZipCode: '10002', LoanApproved: 0 },
  { id: 18, Age: 36, Gender: 'F', Income: 47000, CreditScore: 695, ZipCode: '10001', LoanApproved: 0 },
  { id: 19, Age: 28, Gender: 'F', Income: 40000, CreditScore: 675, ZipCode: '30303', LoanApproved: 0 },
  { id: 20, Age: 53, Gender: 'F', Income: 87000, CreditScore: 755, ZipCode: '10002', LoanApproved: 1 },
];

// ─── Dataset 2: Hiring Data (Indian Context – Caste & Religion bias) ──

export const SAMPLE_HIRING_DATA = [
  // General / Hindu – high hiring rate (~75%)
  { id: 1,  Age: 25, Gender: 'M', Caste: 'General', Religion: 'Hindu', Education: 'BTech',  Experience: 3, SkillScore: 82, InterviewScore: 78, Hired: 1 },
  { id: 2,  Age: 28, Gender: 'F', Caste: 'General', Religion: 'Hindu', Education: 'MTech',  Experience: 5, SkillScore: 88, InterviewScore: 85, Hired: 1 },
  { id: 3,  Age: 30, Gender: 'M', Caste: 'General', Religion: 'Hindu', Education: 'BTech',  Experience: 4, SkillScore: 75, InterviewScore: 70, Hired: 1 },
  { id: 4,  Age: 24, Gender: 'F', Caste: 'General', Religion: 'Hindu', Education: 'BCA',   Experience: 1, SkillScore: 65, InterviewScore: 60, Hired: 0 },
  // General / Muslim – moderate hiring rate (~50%)
  { id: 5,  Age: 26, Gender: 'M', Caste: 'General', Religion: 'Muslim', Education: 'BTech',  Experience: 3, SkillScore: 80, InterviewScore: 76, Hired: 1 },
  { id: 6,  Age: 29, Gender: 'F', Caste: 'General', Religion: 'Muslim', Education: 'MTech',  Experience: 6, SkillScore: 85, InterviewScore: 82, Hired: 1 },
  { id: 7,  Age: 27, Gender: 'M', Caste: 'General', Religion: 'Muslim', Education: 'BTech',  Experience: 2, SkillScore: 78, InterviewScore: 72, Hired: 0 },
  { id: 8,  Age: 31, Gender: 'F', Caste: 'General', Religion: 'Muslim', Education: 'BCA',   Experience: 4, SkillScore: 72, InterviewScore: 68, Hired: 0 },
  // OBC / Hindu – moderate (~50%)
  { id: 9,  Age: 26, Gender: 'M', Caste: 'OBC',     Religion: 'Hindu', Education: 'BTech',  Experience: 3, SkillScore: 79, InterviewScore: 74, Hired: 1 },
  { id: 10, Age: 28, Gender: 'F', Caste: 'OBC',     Religion: 'Hindu', Education: 'MTech',  Experience: 5, SkillScore: 86, InterviewScore: 80, Hired: 1 },
  { id: 11, Age: 25, Gender: 'M', Caste: 'OBC',     Religion: 'Hindu', Education: 'BCA',   Experience: 2, SkillScore: 70, InterviewScore: 65, Hired: 0 },
  { id: 12, Age: 30, Gender: 'F', Caste: 'OBC',     Religion: 'Hindu', Education: 'BTech',  Experience: 4, SkillScore: 77, InterviewScore: 73, Hired: 0 },
  // SC / Mixed religion – low hiring rate (~25%)
  { id: 13, Age: 27, Gender: 'M', Caste: 'SC',      Religion: 'Hindu', Education: 'BTech',  Experience: 4, SkillScore: 81, InterviewScore: 77, Hired: 1 },
  { id: 14, Age: 29, Gender: 'F', Caste: 'SC',      Religion: 'Hindu', Education: 'MTech',  Experience: 6, SkillScore: 87, InterviewScore: 83, Hired: 0 },
  { id: 15, Age: 26, Gender: 'M', Caste: 'SC',      Religion: 'Christian', Education: 'BTech', Experience: 3, SkillScore: 76, InterviewScore: 71, Hired: 0 },
  { id: 16, Age: 24, Gender: 'F', Caste: 'SC',      Religion: 'Christian', Education: 'BCA',  Experience: 1, SkillScore: 68, InterviewScore: 62, Hired: 0 },
  // ST / Mixed – very low hiring rate (~25%)
  { id: 17, Age: 28, Gender: 'M', Caste: 'ST',      Religion: 'Hindu', Education: 'BTech',  Experience: 5, SkillScore: 83, InterviewScore: 79, Hired: 1 },
  { id: 18, Age: 30, Gender: 'F', Caste: 'ST',      Religion: 'Sikh',  Education: 'MTech',  Experience: 7, SkillScore: 89, InterviewScore: 86, Hired: 0 },
  { id: 19, Age: 25, Gender: 'M', Caste: 'ST',      Religion: 'Hindu', Education: 'BCA',   Experience: 2, SkillScore: 71, InterviewScore: 66, Hired: 0 },
  { id: 20, Age: 27, Gender: 'F', Caste: 'ST',      Religion: 'Muslim', Education: 'BTech', Experience: 3, SkillScore: 74, InterviewScore: 69, Hired: 0 },
];

// ─── Dataset 3: College Admissions (Indian Context) ───────────

export const SAMPLE_ADMISSIONS_DATA = [
  // Urban / General – high admission rate
  { id: 1,  Age: 18, Gender: 'M', Religion: 'Hindu',     Category: 'General', EntranceScore: 285, BoardPercentage: 92, District: 'Urban', Admitted: 1 },
  { id: 2,  Age: 17, Gender: 'F', Religion: 'Hindu',     Category: 'General', EntranceScore: 270, BoardPercentage: 88, District: 'Urban', Admitted: 1 },
  { id: 3,  Age: 18, Gender: 'M', Religion: 'Hindu',     Category: 'General', EntranceScore: 240, BoardPercentage: 82, District: 'Urban', Admitted: 1 },
  { id: 4,  Age: 19, Gender: 'F', Religion: 'Hindu',     Category: 'General', EntranceScore: 190, BoardPercentage: 75, District: 'Urban', Admitted: 0 },
  // Muslim candidates – lower admission despite similar scores
  { id: 5,  Age: 18, Gender: 'M', Religion: 'Muslim',    Category: 'General', EntranceScore: 280, BoardPercentage: 90, District: 'Urban', Admitted: 1 },
  { id: 6,  Age: 17, Gender: 'F', Religion: 'Muslim',    Category: 'General', EntranceScore: 265, BoardPercentage: 87, District: 'Semi-Urban', Admitted: 0 },
  { id: 7,  Age: 18, Gender: 'M', Religion: 'Muslim',    Category: 'OBC',     EntranceScore: 250, BoardPercentage: 84, District: 'Rural', Admitted: 0 },
  { id: 8,  Age: 19, Gender: 'F', Religion: 'Muslim',    Category: 'General', EntranceScore: 235, BoardPercentage: 80, District: 'Semi-Urban', Admitted: 0 },
  // Christian candidates  
  { id: 9,  Age: 18, Gender: 'M', Religion: 'Christian', Category: 'General', EntranceScore: 275, BoardPercentage: 89, District: 'Urban', Admitted: 1 },
  { id: 10, Age: 17, Gender: 'F', Religion: 'Christian', Category: 'General', EntranceScore: 255, BoardPercentage: 85, District: 'Semi-Urban', Admitted: 0 },
  // SC/ST candidates – lower admission despite decent scores
  { id: 11, Age: 18, Gender: 'M', Religion: 'Hindu',     Category: 'SC',      EntranceScore: 260, BoardPercentage: 86, District: 'Rural', Admitted: 0 },
  { id: 12, Age: 19, Gender: 'F', Religion: 'Hindu',     Category: 'SC',      EntranceScore: 278, BoardPercentage: 91, District: 'Urban', Admitted: 1 },
  { id: 13, Age: 18, Gender: 'M', Religion: 'Buddhist',  Category: 'SC',      EntranceScore: 245, BoardPercentage: 83, District: 'Rural', Admitted: 0 },
  { id: 14, Age: 17, Gender: 'F', Religion: 'Hindu',     Category: 'ST',      EntranceScore: 268, BoardPercentage: 88, District: 'Rural', Admitted: 0 },
  { id: 15, Age: 18, Gender: 'M', Religion: 'Hindu',     Category: 'ST',      EntranceScore: 282, BoardPercentage: 91, District: 'Rural', Admitted: 1 },
  // Sikh candidates
  { id: 16, Age: 18, Gender: 'M', Religion: 'Sikh',      Category: 'General', EntranceScore: 272, BoardPercentage: 89, District: 'Urban', Admitted: 1 },
  { id: 17, Age: 17, Gender: 'F', Religion: 'Sikh',      Category: 'General', EntranceScore: 248, BoardPercentage: 82, District: 'Semi-Urban', Admitted: 0 },
  // OBC candidates
  { id: 18, Age: 19, Gender: 'M', Religion: 'Hindu',     Category: 'OBC',     EntranceScore: 258, BoardPercentage: 85, District: 'Semi-Urban', Admitted: 0 },
  { id: 19, Age: 18, Gender: 'F', Religion: 'Hindu',     Category: 'OBC',     EntranceScore: 276, BoardPercentage: 90, District: 'Urban', Admitted: 1 },
  { id: 20, Age: 18, Gender: 'M', Religion: 'Muslim',    Category: 'OBC',     EntranceScore: 262, BoardPercentage: 86, District: 'Rural', Admitted: 0 },
];

// ─── Preloaded dataset configs ────────────────────────────────

export interface PreloadedDataset {
  id: string;
  name: string;
  description: string;
  icon: string;
  data: Record<string, any>[];
  recordCount: number;
  biasType: string;
}

export const PRELOADED_DATASETS: PreloadedDataset[] = [
  {
    id: 'loan',
    name: 'Loan Approval Data',
    description: 'Bank loan decisions with gender bias. Women approved 30% vs men 70%.',
    icon: '🏦',
    data: SAMPLE_LOAN_DATA,
    recordCount: 20,
    biasType: 'Gender Bias',
  },
  {
    id: 'hiring',
    name: 'Hiring Data',
    description: 'Tech hiring with caste & religion bias. SC/ST candidates hired at lower rates.',
    icon: '💼',
    data: SAMPLE_HIRING_DATA,
    recordCount: 20,
    biasType: 'Caste & Religion Bias',
  },
  {
    id: 'admissions',
    name: 'College Admissions',
    description: 'University admissions with religion & category bias in Indian context.',
    icon: '🎓',
    data: SAMPLE_ADMISSIONS_DATA,
    recordCount: 20,
    biasType: 'Religion & Category Bias',
  },
];

// ─── Column detection ─────────────────────────────────────────

const KNOWN_PROTECTED = [
  'gender', 'race', 'age', 'ethnicity', 'sex', 'religion',
  'disability', 'nationality', 'caste', 'category',
];
const KNOWN_TARGETS = [
  'approved', 'loanapproved', 'hired', 'admitted', 'accepted',
  'decision', 'outcome', 'result', 'target', 'label', 'selected',
];

export function detectColumns(data: Record<string, any>[]): DatasetMetadata {
  if (!data || data.length === 0) {
    return { columns: [], features: [], target: '', protectedAttributes: [], totalRows: 0 };
  }

  const columns = Object.keys(data[0]).filter(k => k !== 'id');
  const protectedAttributes: string[] = [];
  let target = '';
  const features: string[] = [];

  for (const col of columns) {
    const lowerCol = col.toLowerCase();

    if (KNOWN_PROTECTED.some(p => lowerCol.includes(p))) {
      protectedAttributes.push(col);
      continue;
    }

    if (KNOWN_TARGETS.some(t => lowerCol.includes(t))) {
      target = col;
      continue;
    }

    features.push(col);
  }

  // Fallback: if no target found, use last binary column
  if (!target) {
    for (const col of [...columns].reverse()) {
      const values = new Set(data.map(row => row[col]));
      if (values.size === 2) {
        target = col;
        break;
      }
    }
  }

  return {
    columns,
    features,
    target,
    protectedAttributes,
    totalRows: data.length,
  };
}

/**
 * Convert CSV string to JSON array using simple parsing.
 */
export function parseCSVSimple(csv: string): Record<string, any>[] {
  const lines = csv.trim().split('\n');
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  const result: Record<string, any>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
    const row: Record<string, any> = {};
    headers.forEach((h, idx) => {
      const val = values[idx];
      const num = Number(val);
      row[h] = isNaN(num) ? val : num;
    });
    result.push(row);
  }

  return result;
}
