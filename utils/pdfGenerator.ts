/**
 * pdfGenerator.ts
 * 
 * Generates compliance reports as PDF using expo-print.
 * Includes bias summary, metric values, and legal references.
 */

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { BiasReport, FairnessResult } from './fairnessMetrics';

function getRiskColor(risk: 'green' | 'yellow' | 'red'): string {
  switch (risk) {
    case 'green': return '#00c853';
    case 'yellow': return '#ffd600';
    case 'red': return '#ff1744';
  }
}

function getRiskEmoji(risk: 'green' | 'yellow' | 'red'): string {
  switch (risk) {
    case 'green': return '✅';
    case 'yellow': return '⚠️';
    case 'red': return '🚨';
  }
}

function formatMetricRow(metric: FairnessResult): string {
  return `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #333;">
        <strong>${metric.metricName}</strong>
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #333; text-align: center;">
        <span style="background: ${getRiskColor(metric.riskLevel)}22; color: ${getRiskColor(metric.riskLevel)}; padding: 4px 12px; border-radius: 12px; font-weight: 600;">
          ${getRiskEmoji(metric.riskLevel)} ${metric.riskLevel.toUpperCase()}
        </span>
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #333; text-align: center;">
        ${Math.abs(metric.disparityPercent)}%
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #333;">
        ${metric.summary}
      </td>
    </tr>
  `;
}

/**
 * Generate HTML content for the compliance PDF report.
 */
export function generateReportHTML(
  report: BiasReport,
  datasetName: string,
  totalRows: number,
): string {
  const date = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const time = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Helvetica Neue', Arial, sans-serif;
          background: #0a0a1a;
          color: #e0e0e0;
          padding: 40px;
          line-height: 1.6;
        }
        .header {
          text-align: center;
          padding: 30px 0;
          border-bottom: 2px solid #6c63ff;
          margin-bottom: 30px;
        }
        .header h1 {
          font-size: 28px;
          color: #6c63ff;
          margin-bottom: 5px;
        }
        .header .subtitle {
          color: #888;
          font-size: 14px;
        }
        .section {
          margin: 25px 0;
          padding: 20px;
          background: #1a1a2e;
          border-radius: 12px;
          border: 1px solid #2a2a4a;
        }
        .section h2 {
          color: #6c63ff;
          font-size: 18px;
          margin-bottom: 15px;
          padding-bottom: 8px;
          border-bottom: 1px solid #333;
        }
        table {
          width: 100%;
          border-collapse: collapse;
        }
        th {
          padding: 12px;
          text-align: left;
          color: #6c63ff;
          border-bottom: 2px solid #6c63ff;
          font-size: 13px;
          text-transform: uppercase;
        }
        .overall-risk {
          text-align: center;
          padding: 20px;
          margin: 20px 0;
          border-radius: 12px;
          font-size: 18px;
          font-weight: 600;
        }
        .legal-ref {
          background: #1a1a2e;
          padding: 15px;
          border-left: 4px solid #6c63ff;
          margin: 10px 0;
          border-radius: 0 8px 8px 0;
        }
        .legal-ref h3 {
          color: #6c63ff;
          margin-bottom: 5px;
        }
        .footer {
          text-align: center;
          margin-top: 40px;
          padding: 20px;
          color: #666;
          font-size: 12px;
          border-top: 1px solid #333;
        }
        .badge {
          display: inline-block;
          padding: 6px 16px;
          border-radius: 20px;
          font-weight: 600;
          font-size: 16px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>⚖️ NISHPAKSH</h1>
        <div class="subtitle">AI Bias Compliance Report</div>
        <div class="subtitle" style="margin-top: 10px;">
          Generated on ${date} at ${time}
        </div>
      </div>

      <div class="section">
        <h2>📊 Dataset Overview</h2>
        <p><strong>Dataset:</strong> ${datasetName}</p>
        <p><strong>Total Records:</strong> ${totalRows}</p>
        <p><strong>Protected Attribute Analyzed:</strong> ${report.protectedAttribute}</p>
        <p><strong>Groups Compared:</strong> ${report.metrics[0]?.groupA.name || 'N/A'} vs ${report.metrics[0]?.groupB.name || 'N/A'}</p>
      </div>

      <div class="overall-risk" style="background: ${getRiskColor(report.overallRisk)}15; border: 2px solid ${getRiskColor(report.overallRisk)};">
        <span class="badge" style="background: ${getRiskColor(report.overallRisk)}; color: white;">
          ${report.overallRisk.toUpperCase()} RISK
        </span>
        <p style="margin-top: 10px; color: ${getRiskColor(report.overallRisk)};">
          ${report.overallSummary}
        </p>
      </div>

      <div class="section">
        <h2>📈 Fairness Metrics</h2>
        <table>
          <thead>
            <tr>
              <th>Metric</th>
              <th style="text-align: center;">Risk Level</th>
              <th style="text-align: center;">Disparity</th>
              <th>Summary</th>
            </tr>
          </thead>
          <tbody>
            ${report.metrics.map(formatMetricRow).join('')}
          </tbody>
        </table>
      </div>

      <div class="section">
        <h2>📋 Detailed Findings</h2>
        ${report.metrics.map(m => `
          <div style="margin: 15px 0; padding: 15px; background: #0f0f25; border-radius: 8px;">
            <h3 style="color: ${getRiskColor(m.riskLevel)};">${m.metricName}</h3>
            <p style="margin: 8px 0;">${m.summary}</p>
            <p style="color: #888; font-size: 13px;">
              ${m.groupA.name}: ${m.groupA.rate}${m.metricName === 'Individual Fairness' ? ' pairs' : '%'} 
              | ${m.groupB.name}: ${m.groupB.rate}${m.metricName === 'Individual Fairness' ? ' unfair pairs' : '%'}
            </p>
          </div>
        `).join('')}
      </div>

      <div class="section">
        <h2>⚖️ Legal & Regulatory References</h2>
        
        <div class="legal-ref">
          <h3>EU AI Act (2024)</h3>
          <p>Article 10 requires that training datasets be examined for biases. High-risk AI systems (including hiring, credit scoring, and education) must undergo conformity assessments to ensure non-discrimination. Non-compliance can result in fines up to €30 million or 6% of global turnover.</p>
        </div>

        <div class="legal-ref">
          <h3>NYC Local Law 144 (2023)</h3>
          <p>Requires annual bias audits for automated employment decision tools (AEDTs). Employers must publish audit results including impact ratios for sex, race/ethnicity categories. Impact ratio below 0.8 (80% rule) indicates adverse impact.</p>
        </div>

        <div class="legal-ref">
          <h3>Equal Credit Opportunity Act (ECOA)</h3>
          <p>Prohibits discrimination in lending based on race, color, religion, national origin, sex, marital status, or age. Use of proxy variables that correlate with protected attributes may constitute illegal discrimination.</p>
        </div>

        <div class="legal-ref">
          <h3>Title VII of the Civil Rights Act</h3>
          <p>Under disparate impact theory, facially neutral practices that disproportionately affect protected groups may be unlawful unless justified by business necessity. The "four-fifths rule" (80% rule) is commonly used to assess adverse impact.</p>
        </div>
      </div>

      <div class="section">
        <h2>📌 Recommendations</h2>
        <ol style="padding-left: 20px;">
          ${report.overallRisk !== 'green' ? `
            <li style="margin: 8px 0;">Remove proxy features (e.g., zip code) that may encode protected attributes.</li>
            <li style="margin: 8px 0;">Rebalance training data to ensure fair representation across demographic groups.</li>
            <li style="margin: 8px 0;">Implement fairness constraints in the model training pipeline.</li>
            <li style="margin: 8px 0;">Conduct regular bias audits at least annually (required by NYC LL144).</li>
            <li style="margin: 8px 0;">Document all bias testing and mitigation efforts for regulatory compliance.</li>
          ` : `
            <li style="margin: 8px 0;">Continue monitoring fairness metrics regularly.</li>
            <li style="margin: 8px 0;">Conduct periodic audits as regulations require.</li>
            <li style="margin: 8px 0;">Document this assessment for compliance records.</li>
          `}
        </ol>
      </div>

      <div class="footer">
        <p><strong>Nishpaksh (निष्पक्ष)</strong> – Unbiased AI Decision Auditor</p>
        <p>This report was auto-generated for compliance review purposes.</p>
        <p>Report ID: NP-${Date.now().toString(36).toUpperCase()}</p>
      </div>
    </body>
    </html>
  `;
}

/**
 * Generate and share a PDF report.
 */
export async function generateAndSharePDF(
  report: BiasReport,
  datasetName: string,
  totalRows: number,
): Promise<string> {
  const html = generateReportHTML(report, datasetName, totalRows);

  const { uri } = await Print.printToFileAsync({
    html,
    base64: false,
  });

  return uri;
}

/**
 * Share a generated PDF file.
 */
export async function sharePDF(uri: string): Promise<void> {
  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Share Nishpaksh Bias Report',
    });
  }
}
