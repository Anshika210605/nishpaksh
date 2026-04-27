# ⚖️ Nishpaksh (निष्पक्ष) — Unbiased AI Decision Auditor

**Nishpaksh** (meaning "unbiased" in Hindi/Sanskrit) is a React Native Expo mobile app that detects, explains, and fixes bias in automated decisions like hiring, loans, and admissions.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- Expo Go app installed on your phone ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent))

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npx expo start

# 3. Scan the QR code with Expo Go on your phone
```

## 📱 Features

### 1. Upload Module
- Upload CSV/JSON files via file picker
- Auto-detects columns: features, target variable, protected attributes (gender, race, age)
- Includes built-in sample dataset with known bias (loan approvals)

### 2. Bias Detection Engine
Computes 4 mathematically correct fairness metrics:
- **Demographic Parity** — Equal approval rates across groups
- **Equal Opportunity** — Equal approval rates for qualified candidates
- **Predictive Parity** — Equal qualification standards for approved candidates
- **Individual Fairness** — Similar individuals get similar outcomes

Results displayed with color-coded risk (🟢 green /🟡 yellow / 🔴 red) and plain English summaries.

### 3. Explain Decision Module
- Select any person from the dataset
- See which features drove the decision with impact bars
- Detects proxy variables (e.g., zip code as proxy for race)
- Counterfactual comparison with similar person from different group

### 4. One-Click Mitigation
Three strategies available:
- **Remove Proxy Features** — Strip zip codes and other proxies
- **Reweight Training Data** — Balance approval rates across groups
- **Apply Fairness Constraint** — Calibrate thresholds per group

Shows before/after fairness scores in real-time.

### 5. Compliance Report
- Generates PDF report with bias metrics
- Includes legal references: EU AI Act, NYC Local Law 144, ECOA, Title VII
- Share via email or save to device

### 6. Video Demo Recorder
- Record demo walkthrough using device camera
- Front/back camera toggle
- On-screen annotations during recording
- Saves directly to camera roll

## 🏗️ Project Structure

```
Nishpaksh/
├── app/
│   ├── _layout.tsx       # Tab navigation layout
│   ├── index.tsx          # Upload screen
│   ├── dashboard.tsx      # Bias detection results
│   ├── explain.tsx        # Individual decision explainer
│   ├── fix.tsx            # Mitigation strategies
│   ├── report.tsx         # PDF compliance report
│   └── video.tsx          # Demo video recorder
├── components/
│   ├── FileUploader.tsx   # File picker + sample data loader
│   ├── BiasChart.tsx      # Heatmap + bar charts
│   ├── RiskBadge.tsx      # Color-coded risk indicators
│   ├── ExplainCard.tsx    # Feature contribution display
│   └── RecordButton.tsx   # Animated record button
├── utils/
│   ├── fairnessMetrics.ts # 4 fairness metric computations
│   ├── explainer.ts       # Decision explanation engine
│   ├── mitigation.ts      # 3 bias fix strategies
│   ├── pdfGenerator.ts    # HTML-to-PDF report generator
│   └── sampleData.ts      # Embedded loan dataset
├── hooks/
│   ├── useStore.ts        # Zustand global state
│   └── useCamera.ts       # Camera permissions hook
├── package.json
├── app.json               # Expo config with permissions
└── README.md
```

## 🧮 Sample Dataset

20 loan records with intentional gender bias:
- **Male applicants**: ~70% approval rate
- **Female applicants**: ~30% approval rate (similar credit scores)
- **ZipCode**: Acts as proxy for race/ethnicity

| Feature | Range | Type |
|---------|-------|------|
| Age | 25-55 | Numeric |
| Gender | M/F | Protected |
| Income | $35K-$92K | Numeric |
| CreditScore | 620-780 | Numeric |
| ZipCode | 10001/10002/30303 | Proxy |
| LoanApproved | 0/1 | Target |

## 📊 Fairness Metrics Explained

| Metric | Formula | What It Measures |
|--------|---------|-----------------|
| Demographic Parity | P(Y=1\|G=a) = P(Y=1\|G=b) | Equal approval rates |
| Equal Opportunity | P(Ŷ=1\|Y=1,G=a) = P(Ŷ=1\|Y=1,G=b) | Equal true positive rates |
| Predictive Parity | P(Y=1\|Ŷ=1,G=a) = P(Y=1\|Ŷ=1,G=b) | Equal precision |
| Individual Fairness | d(x₁,x₂) small → d(f(x₁),f(x₂)) small | Similar inputs → similar outputs |

## ⚖️ Legal References

- **EU AI Act (2024)**: Article 10 — bias audit requirement for high-risk AI
- **NYC Local Law 144 (2023)**: Annual AEDT bias audits mandatory
- **ECOA**: Lending discrimination prohibition
- **Title VII**: Disparate impact in employment decisions

## 🛠️ Tech Stack

- **Framework**: React Native + Expo SDK 52
- **Language**: TypeScript
- **Navigation**: Expo Router (file-based tabs)
- **State Management**: Zustand
- **Charts**: Custom React Native components
- **PDF**: expo-print + expo-sharing
- **Camera**: expo-camera
- **File Picker**: expo-document-picker

## 🏆 Competition Advantages

- ✅ Unique, culturally rooted name
- ✅ Full workflow: Upload → Detect → Explain → Fix → Report → Record
- ✅ No external API keys — fully self-contained
- ✅ Video recording for live demo proof
- ✅ Mathematically correct bias metrics
- ✅ Real legal compliance references
- ✅ Premium dark theme with glassmorphism

## 📄 License

MIT License — Built for the Unbiased AI Decision Challenge.
