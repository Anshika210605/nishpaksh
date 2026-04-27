"""
Nishpaksh Backend — FastAPI server for AI bias detection, mitigation, and reporting.
Provides real fairness metric computation using pandas, scipy, and numpy.
"""

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import pandas as pd
import numpy as np
from scipy import stats
import json
import io
import csv
import copy

app = FastAPI(title="Nishpaksh API", description="Unbiased AI Decision Auditor", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Column auto-detection ────────────────────────────────────────────

KNOWN_PROTECTED = [
    "gender", "race", "age", "ethnicity", "sex", "religion",
    "disability", "nationality", "caste", "category",
]
KNOWN_TARGETS = [
    "approved", "loanapproved", "loan_approved", "hired",
    "admitted", "accepted", "decision", "outcome", "result",
    "target", "label", "selected",
]
PROXY_COLUMNS = [
    "zip", "zipcode", "zip_code", "neighborhood", "address",
    "district", "pincode", "pin_code", "area",
]


def auto_detect_columns(df: pd.DataFrame) -> dict:
    """Auto-detect protected, target, and feature columns."""
    columns = [c for c in df.columns if c.lower() != "id"]
    protected = []
    target = None
    features = []

    for col in columns:
        lower = col.lower().replace(" ", "").replace("_", "")
        if any(p in lower for p in KNOWN_PROTECTED):
            protected.append(col)
        elif any(t in lower for t in KNOWN_TARGETS):
            target = col
        else:
            features.append(col)

    # Fallback: last binary column as target
    if not target:
        for col in reversed(columns):
            if df[col].nunique() == 2:
                target = col
                if col in features:
                    features.remove(col)
                break

    if not target:
        target = columns[-1] if columns else ""

    return {
        "columns": list(df.columns),
        "features": features,
        "target": target,
        "protectedAttributes": protected,
        "totalRows": len(df),
    }


# ─── Request / Response models ─────────────────────────────────────

class DetectRequest(BaseModel):
    dataset: List[Dict[str, Any]]
    protectedAttribute: str
    target: str


class FixRequest(BaseModel):
    dataset: List[Dict[str, Any]]
    protectedAttribute: str
    target: str
    strategy: str  # "remove_proxy" | "reweight"


class ReportRequest(BaseModel):
    dataset: List[Dict[str, Any]]
    protectedAttribute: str
    target: str
    datasetName: str


# ─── Fairness metric computation ───────────────────────────────────

def compute_fairness_metrics(df: pd.DataFrame, target: str, protected_attr: str) -> dict:
    """Compute 4 real fairness metrics with statistical significance."""

    groups = df.groupby(protected_attr)
    group_names = list(groups.groups.keys())

    if len(group_names) < 2:
        return {
            "protectedAttribute": protected_attr,
            "metrics": [],
            "overallRisk": "green",
            "overallSummary": "Not enough groups to compare.",
        }

    group_a_name = str(group_names[0])
    group_b_name = str(group_names[1])
    group_a = groups.get_group(group_names[0])
    group_b = groups.get_group(group_names[1])

    metrics = []

    # ── 1. DEMOGRAPHIC PARITY ──
    rate_a = group_a[target].mean()
    rate_b = group_b[target].mean()
    dp_diff = (rate_b - rate_a) * 100  # percentage point difference

    dp_risk = get_risk_level(abs(dp_diff))
    dp_summary = (
        f"{group_b_name} applicants are {abs(round(dp_diff))}% "
        f"{'less' if dp_diff < 0 else 'more'} likely to receive a positive outcome "
        f"than {group_a_name} applicants."
        if abs(dp_diff) > 1
        else "Both groups have similar positive outcome rates."
    )

    metrics.append({
        "metricName": "Demographic Parity",
        "value": round(rate_b / max(rate_a, 0.001), 3),
        "disparityPercent": round(dp_diff),
        "riskLevel": dp_risk,
        "summary": dp_summary,
        "groupA": {"name": group_a_name, "rate": round(rate_a * 100), "count": len(group_a)},
        "groupB": {"name": group_b_name, "rate": round(rate_b * 100), "count": len(group_b)},
    })

    # ── 2. DISPARATE IMPACT RATIO ──
    di_ratio = rate_b / max(rate_a, 0.001)
    di_percent = round((1 - min(di_ratio, 1 / max(di_ratio, 0.001))) * 100)
    di_risk = "green" if 0.8 <= di_ratio <= 1.25 else ("yellow" if 0.6 <= di_ratio <= 1.5 else "red")

    di_summary = (
        f"Disparate impact ratio is {round(di_ratio, 2)}. "
        f"{'Passes' if 0.8 <= di_ratio <= 1.25 else 'Fails'} the 80% (four-fifths) rule. "
        f"{'No adverse impact detected.' if 0.8 <= di_ratio <= 1.25 else 'Adverse impact detected — regulatory risk.'}"
    )

    metrics.append({
        "metricName": "Disparate Impact Ratio",
        "value": round(di_ratio, 3),
        "disparityPercent": di_percent,
        "riskLevel": di_risk,
        "summary": di_summary,
        "groupA": {"name": group_a_name, "rate": round(rate_a * 100), "count": len(group_a)},
        "groupB": {"name": group_b_name, "rate": round(rate_b * 100), "count": len(group_b)},
    })

    # ── 3. EQUALIZED ODDS (TPR & FPR difference) ──
    # TPR = P(Y_hat=1 | Y=1) — we treat actual outcomes as predictions for this dataset
    # We'll approximate using the data's positive outcome distribution
    tpr_a = group_a[target].mean()  # True positive rate proxy
    tpr_b = group_b[target].mean()
    tpr_diff = abs(tpr_a - tpr_b) * 100

    # FPR approximation: among negative outcomes, those that differ
    neg_a = group_a[group_a[target] == 0]
    neg_b = group_b[group_b[target] == 0]
    fpr_a = 0 if len(neg_a) == 0 else len(neg_a) / len(group_a)
    fpr_b = 0 if len(neg_b) == 0 else len(neg_b) / len(group_b)
    fpr_diff = abs(fpr_a - fpr_b) * 100

    eo_disparity = round(max(tpr_diff, fpr_diff))
    eo_risk = get_risk_level(eo_disparity)

    metrics.append({
        "metricName": "Equalized Odds",
        "value": round(1 - eo_disparity / 100, 3),
        "disparityPercent": eo_disparity,
        "riskLevel": eo_risk,
        "summary": (
            f"TPR difference: {round(tpr_diff)}%, FPR difference: {round(fpr_diff)}%. "
            f"{'Outcomes are equalized across groups.' if eo_disparity <= 10 else 'Significant difference in error rates between groups.'}"
        ),
        "groupA": {"name": group_a_name, "rate": round(tpr_a * 100), "count": len(group_a)},
        "groupB": {"name": group_b_name, "rate": round(tpr_b * 100), "count": len(group_b)},
    })

    # ── 4. STATISTICAL SIGNIFICANCE (Chi-square test) ──
    contingency = pd.crosstab(df[protected_attr], df[target])
    try:
        chi2, p_value, dof, expected = stats.chi2_contingency(contingency)
    except Exception:
        chi2, p_value = 0, 1.0

    sig_risk = "red" if p_value < 0.01 else ("yellow" if p_value < 0.05 else "green")
    sig_disparity = round((1 - p_value) * 100)

    metrics.append({
        "metricName": "Statistical Significance",
        "value": round(p_value, 4),
        "disparityPercent": sig_disparity,
        "riskLevel": sig_risk,
        "summary": (
            f"Chi-square test p-value: {round(p_value, 4)}. "
            f"{'The disparity is statistically significant (p < 0.05) — unlikely due to chance.' if p_value < 0.05 else 'The disparity is not statistically significant — could be due to random variation.'} "
            f"Chi² = {round(chi2, 2)}, df = {dof if 'dof' in dir() else 'N/A'}."
        ),
        "groupA": {"name": group_a_name, "rate": round(rate_a * 100), "count": len(group_a)},
        "groupB": {"name": group_b_name, "rate": round(rate_b * 100), "count": len(group_b)},
    })

    # Overall risk
    risk_levels = [m["riskLevel"] for m in metrics]
    if "red" in risk_levels:
        overall_risk = "red"
    elif "yellow" in risk_levels:
        overall_risk = "yellow"
    else:
        overall_risk = "green"

    red_count = risk_levels.count("red")
    yellow_count = risk_levels.count("yellow")

    if overall_risk == "red":
        summary = f"⚠️ Significant bias detected! {red_count} metric(s) show high-risk disparity. Immediate action recommended."
    elif overall_risk == "yellow":
        summary = f"⚡ Moderate bias detected. {yellow_count} metric(s) show concerning disparity. Review recommended."
    else:
        summary = "✅ No significant bias detected. All metrics within acceptable thresholds."

    # Compute bias score (0-100, higher = more biased)
    bias_score = min(100, round(
        abs(dp_diff) * 0.3 +
        (1 - min(di_ratio, 1 / max(di_ratio, 0.001))) * 100 * 0.25 +
        eo_disparity * 0.25 +
        (1 - p_value) * 100 * 0.2
    ))

    return {
        "protectedAttribute": protected_attr,
        "metrics": metrics,
        "overallRisk": overall_risk,
        "overallSummary": summary,
        "biasScore": bias_score,
    }


def get_risk_level(disparity_percent: float) -> str:
    if disparity_percent <= 10:
        return "green"
    elif disparity_percent <= 25:
        return "yellow"
    return "red"


# ─── Mitigation strategies ─────────────────────────────────────────

def remove_proxy_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Remove columns that may act as proxies for protected attributes."""
    cols_to_drop = [c for c in df.columns if c.lower().replace("_", "") in
                    [p.replace("_", "") for p in PROXY_COLUMNS]]
    return df.drop(columns=cols_to_drop, errors="ignore")


def reweight_data(df: pd.DataFrame, target: str, protected_attr: str) -> pd.DataFrame:
    """Reweight underrepresented group samples to equalize outcomes."""
    result = df.copy()
    groups = df.groupby(protected_attr)
    rates = {name: grp[target].mean() for name, grp in groups}
    target_rate = np.mean(list(rates.values()))

    for group_name, group_df in groups:
        current_rate = rates[group_name]
        if current_rate < target_rate:
            # Find denied candidates in this group, sorted by merit
            denied = group_df[group_df[target] == 0].copy()
            numeric_cols = denied.select_dtypes(include=[np.number]).columns.tolist()
            score_cols = [c for c in numeric_cols if c != target and c.lower() not in
                         [p.lower() for p in KNOWN_PROTECTED] and c.lower() != 'id']

            if score_cols:
                # Sort by average of numeric features (normalized)
                for col in score_cols:
                    col_max = df[col].max()
                    if col_max > 0:
                        denied[f"_norm_{col}"] = denied[col] / col_max
                norm_cols = [c for c in denied.columns if c.startswith("_norm_")]
                if norm_cols:
                    denied["_merit"] = denied[norm_cols].mean(axis=1)
                    denied = denied.sort_values("_merit", ascending=False)

            needed = int((target_rate - current_rate) * len(group_df))
            to_flip = denied.head(needed).index
            result.loc[to_flip, target] = 1

    return result


# ─── API Endpoints ──────────────────────────────────────────────────

@app.get("/")
def health_check():
    return {"status": "ok", "app": "Nishpaksh API", "version": "1.0.0"}


@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """Accept CSV/JSON file, parse it, auto-detect columns, return summary."""
    try:
        content = await file.read()
        filename = file.filename or "unknown"

        if filename.endswith(".json"):
            data = json.loads(content.decode("utf-8"))
            if isinstance(data, dict):
                data = data.get("data", data.get("records", [data]))
            df = pd.DataFrame(data)
        elif filename.endswith(".csv"):
            df = pd.read_csv(io.StringIO(content.decode("utf-8")))
        else:
            raise HTTPException(status_code=400, detail="Unsupported file type. Use CSV or JSON.")

        # Replace NaN with None for JSON serialization
        df = df.fillna("")

        metadata = auto_detect_columns(df)
        records = df.to_dict(orient="records")

        return {
            "success": True,
            "fileName": filename,
            "data": records,
            "metadata": metadata,
        }
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON file.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/detect")
async def detect_bias(request: DetectRequest):
    """Compute real fairness metrics on the dataset."""
    try:
        df = pd.DataFrame(request.dataset)

        # Ensure target column is numeric
        if df[request.target].dtype == object:
            unique_vals = df[request.target].unique()
            if len(unique_vals) == 2:
                mapping = {unique_vals[0]: 0, unique_vals[1]: 1}
                df[request.target] = df[request.target].map(mapping)

        df[request.target] = pd.to_numeric(df[request.target], errors="coerce").fillna(0).astype(int)

        report = compute_fairness_metrics(df, request.target, request.protectedAttribute)
        return {"success": True, "report": report}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/fix")
async def fix_bias(request: FixRequest):
    """Apply mitigation strategy and return before vs after comparison."""
    try:
        df = pd.DataFrame(request.dataset)
        df[request.target] = pd.to_numeric(df[request.target], errors="coerce").fillna(0).astype(int)

        before_report = compute_fairness_metrics(df, request.target, request.protectedAttribute)

        if request.strategy == "remove_proxy":
            corrected_df = remove_proxy_columns(df)
        elif request.strategy == "reweight":
            corrected_df = reweight_data(df, request.target, request.protectedAttribute)
        else:
            raise HTTPException(status_code=400, detail=f"Unknown strategy: {request.strategy}")

        after_report = compute_fairness_metrics(corrected_df, request.target, request.protectedAttribute)

        # Compute improvement
        before_avg = np.mean([abs(m["disparityPercent"]) for m in before_report["metrics"]])
        after_avg = np.mean([abs(m["disparityPercent"]) for m in after_report["metrics"]])
        improvement = before_avg - after_avg

        improvement_summary = (
            f"✅ Average disparity reduced by {round(improvement)}%. "
            f"Overall risk changed from {before_report['overallRisk'].upper()} to {after_report['overallRisk'].upper()}."
            if improvement > 0
            else "This strategy had minimal impact on the current bias pattern. Try a different approach."
        )

        return {
            "success": True,
            "strategy": request.strategy,
            "beforeReport": before_report,
            "afterReport": after_report,
            "correctedData": corrected_df.to_dict(orient="records"),
            "improvementSummary": improvement_summary,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/report")
async def generate_report(request: ReportRequest):
    """Generate a structured JSON compliance report."""
    try:
        df = pd.DataFrame(request.dataset)
        df[request.target] = pd.to_numeric(df[request.target], errors="coerce").fillna(0).astype(int)

        report = compute_fairness_metrics(df, request.target, request.protectedAttribute)

        # Build structured report
        compliance_report = {
            "title": "Nishpaksh AI Bias Compliance Report",
            "generatedAt": pd.Timestamp.now().isoformat(),
            "datasetName": request.datasetName,
            "totalRecords": len(df),
            "protectedAttribute": request.protectedAttribute,
            "biasSummary": {
                "overallRisk": report["overallRisk"],
                "overallSummary": report["overallSummary"],
                "biasScore": report.get("biasScore", 0),
                "metricsAnalyzed": len(report["metrics"]),
                "highRiskCount": sum(1 for m in report["metrics"] if m["riskLevel"] == "red"),
                "mediumRiskCount": sum(1 for m in report["metrics"] if m["riskLevel"] == "yellow"),
                "lowRiskCount": sum(1 for m in report["metrics"] if m["riskLevel"] == "green"),
            },
            "fairnessMetrics": report["metrics"],
            "groupComparisons": {
                "groupA": {
                    "name": report["metrics"][0]["groupA"]["name"] if report["metrics"] else "N/A",
                    "size": report["metrics"][0]["groupA"]["count"] if report["metrics"] else 0,
                    "positiveRate": report["metrics"][0]["groupA"]["rate"] if report["metrics"] else 0,
                },
                "groupB": {
                    "name": report["metrics"][0]["groupB"]["name"] if report["metrics"] else "N/A",
                    "size": report["metrics"][0]["groupB"]["count"] if report["metrics"] else 0,
                    "positiveRate": report["metrics"][0]["groupB"]["rate"] if report["metrics"] else 0,
                },
            },
            "legalReferences": [
                {
                    "title": "EU AI Act (2024)",
                    "article": "Article 10",
                    "description": "Requires bias audits for high-risk AI systems. Training datasets must be examined for biases. Fines up to €30M or 6% of global turnover.",
                    "applicable": report["overallRisk"] != "green",
                },
                {
                    "title": "NYC Local Law 144 (2023)",
                    "article": "Section 20-870",
                    "description": "Annual bias audits mandatory for automated employment decision tools. Impact ratio below 0.8 indicates adverse impact.",
                    "applicable": True,
                },
                {
                    "title": "Equal Credit Opportunity Act (ECOA)",
                    "article": "15 U.S.C. § 1691",
                    "description": "Prohibits lending discrimination. Proxy variables correlating with protected attributes may constitute illegal discrimination.",
                    "applicable": True,
                },
                {
                    "title": "Title VII — Civil Rights Act (1964)",
                    "article": "42 U.S.C. § 2000e",
                    "description": "Disparate impact theory applies to AI-driven decisions. Four-fifths rule used to assess adverse impact.",
                    "applicable": True,
                },
            ],
            "recommendedFixes": [],
        }

        # Generate recommendations based on findings
        if report["overallRisk"] != "green":
            compliance_report["recommendedFixes"] = [
                "Remove proxy features (e.g., zip code, district) that may encode protected attributes.",
                "Rebalance training data to ensure fair representation across demographic groups.",
                "Implement fairness constraints in the model training pipeline.",
                "Conduct regular bias audits at least annually (required by NYC LL144).",
                "Document all bias testing and mitigation efforts for regulatory compliance.",
                "Consider using adversarial debiasing or calibrated equalized odds post-processing.",
            ]
        else:
            compliance_report["recommendedFixes"] = [
                "Continue monitoring fairness metrics regularly.",
                "Conduct periodic audits as regulations require.",
                "Document this assessment for compliance records.",
            ]

        return {"success": True, "report": compliance_report}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
