# INIDS Interface Guide

## System Architecture (What Happens Behind the Scenes)

When a network traffic sample enters the system, it passes through **4 tiers**:

```
Input (CSV row = one network flow)
  |
  v
TIER 0: Autoencoder --> Reconstruction Error --> Is this unknown traffic?
  |                                              (high error = anomaly)
  v
TIER 1: XGBoost Classifier --> 5-class prediction:
  |     Normal | DoS | Brute-force | Botnet | Port Scan
  v
TIER 2: Specialist Router --> If attack detected, route to:
  |     DoS Specialist (17 subtypes) | Brute-force (5) | Botnet (7) | Port Scan (2)
  v
TIER 3: TreeSHAP --> Explains WHY the model made this decision
  |     (top contributing features + direction)
  v
Output: Full prediction with class, confidence, risk, subtype, explanation
```

---

## Dashboard Elements Explained

### Top Stats Bar (4 Cards)

| Card | What It Shows |
|------|---------------|
| **Total Alerts** | Total number of traffic samples analyzed in this session. Includes both simulation and uploaded CSV results. |
| **Critical** | Count of samples classified as CRITICAL risk. DoS and Botnet with high confidence are CRITICAL. Zero-day detections are also CRITICAL. |
| **Zero-Day Flags** | Count of samples flagged as potentially unknown threats. Triggers when BOTH: (1) autoencoder reconstruction error is above threshold AND (2) XGBoost confidence is below 60%. |
| **Avg Confidence** | Average of the model's confidence across all predictions. High values (99%+) are expected when testing on same-distribution data (CICIDS2017). Lower values appear with out-of-distribution data (IoTID20). |

### Controls

| Control | What It Does |
|---------|--------------|
| **Start Live Simulation** | Sends 200 pre-saved CICIDS2017 test samples through the full pipeline at 0.5s intervals via Server-Sent Events (SSE). Results stream into the table in real-time. |
| **Upload CSV** | Upload any CSV file with network flow features. The backend auto-aligns columns, scales features, and runs predictions on every row. |

### Live Traffic Feed (Main Table)

Each row represents one analyzed network flow:

| Column | Meaning |
|--------|---------|
| **Time** | Timestamp when the prediction was made |
| **Source IP** | Simulated source IP (randomly generated for display) |
| **Class** | The predicted attack category: Normal, DoS, Brute-force, Botnet, or Port Scan |
| **Confidence** | How confident the XGBoost model is in this prediction (0-100%). Values near 100% mean the model is very sure. |
| **Risk** | Severity level based on attack type + confidence: LOW (Normal/low-conf), MEDIUM (attack <90% conf), HIGH (Brute-force/Port Scan >=90%), CRITICAL (DoS/Botnet >=90% or zero-day) |
| **ZD** | Zero-Day flag. Shows a warning icon if the autoencoder detected anomalous traffic AND the classifier is uncertain. |
| **Subtype** | If a specialist model is available for this attack type, shows the specific attack variant (e.g., "UDP" for DoS, "Scan Hostport" for Port Scan). |

Click any row to open the **Alert Detail** panel.

### Alert Detail Panel (Right Side)

When you click a row, this panel shows:

- **Attack Type + Risk Badge**: The predicted class and severity level
- **Subtype**: Specialist model's sub-classification (if available)
- **Zero-Day Banner** (amber): Only appears when the traffic is flagged as a potential unknown threat. Shows "UNKNOWN THREAT DETECTED" with resemblance analysis from all specialist models.
- **Confidence Bar**: Visual progress bar showing model confidence
- **Class Probabilities**: Breakdown of probabilities across all 5 classes. Shows how the model distributed its prediction.
- **Closest Known Resemblances** (zero-day only): When a zero-day is detected, all specialist models run and report which known attack subtype the unknown traffic most resembles.
- **Top Contributing Features**: The 3 most important features that influenced this prediction, from TreeSHAP. Red arrows (up) mean the feature value pushed the prediction toward this class. Blue arrows (down) mean it pushed away.
- **SHAP Feature Contributions Chart**: Bar chart visualization of the same SHAP values. Red bars = positive contribution (pushes toward predicted class), Blue bars = negative.

### Attack Distribution Chart (Pie Chart)

Shows the proportion of each attack class across all analyzed traffic in this session. Updates live during simulation.

---

## Why Is Confidence 100%?

The model was trained on CICIDS2017 and the simulation test samples are from the same dataset's test split. XGBoost on tabular data with clean same-distribution features routinely achieves near-perfect confidence. This is expected behavior, not a bug.

**When you upload IoTID20 data (demo_7_zero_day_iot_attacks.csv)**, confidence drops to 50-60% because the model has never seen IoT attack patterns before. This is exactly what triggers the zero-day detection.

---

## Risk Level Logic

```
if zero_day_flag == true:
    risk = CRITICAL

elif confidence >= 90% AND class in [DoS, Botnet]:
    risk = CRITICAL

elif confidence >= 90% AND class in [Brute-force, Port Scan]:
    risk = HIGH

elif 60% <= confidence < 90% AND class != Normal:
    risk = MEDIUM

else:
    risk = LOW
```

---

## Demo Order (Recommended)

1. **Start Live Simulation** - Shows the system processing real network traffic live
2. **Upload demo_6_normal_traffic.csv** - All LOW risk, proves the system correctly identifies safe traffic
3. **Upload demo_2_dos_attack.csv** - All CRITICAL, click a row to show SHAP explanation
4. **Upload demo_1_mixed_all_attacks.csv** - Mix of all 5 classes, shows variety in the pie chart
5. **Upload demo_7_zero_day_iot_attacks.csv** - The showstopper: zero-day detection with amber banner and resemblance analysis
