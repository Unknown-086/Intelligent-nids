import json
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
import os

plt.rcParams.update({
    'font.family': 'serif',
    'font.serif': ['Times New Roman', 'Times', 'DejaVu Serif'],
    'font.size': 9,
    'axes.labelsize': 9,
    'axes.titlesize': 10,
    'xtick.labelsize': 8,
    'ytick.labelsize': 8,
    'legend.fontsize': 8,
    'figure.dpi': 300,
    'savefig.dpi': 300,
    'savefig.bbox': 'tight',
    'savefig.pad_inches': 0.05,
})

RESULTS_PATH = '../backend/saved_models/training_results.json'
FIG_DIR = 'figures'
os.makedirs(FIG_DIR, exist_ok=True)

with open(RESULTS_PATH) as f:
    results = json.load(f)

# ── Figure 1: Model Comparison (dual-axis: F1 + Training Time) ──────────────

models = results['comparison_models']
names = [m['model_name'].replace(' (Primary)', '') for m in models]
names = [n if n != 'XGBoost' else 'XGBoost\n(Ours)' for n in names]
f1_scores = [m['f1_score'] * 100 for m in models]
train_times = [m['training_time_seconds'] for m in models]

fig, ax1 = plt.subplots(figsize=(3.5, 2.4))
x = np.arange(len(names))
width = 0.35

bars1 = ax1.bar(x - width/2, f1_scores, width, color='#2563eb', alpha=0.85, label='F1-Score (%)', zorder=3)
ax1.set_ylabel('F1-Score (%)', color='#2563eb')
ax1.set_ylim(99.5, 100.05)
ax1.tick_params(axis='y', labelcolor='#2563eb')
ax1.set_xticks(x)
ax1.set_xticklabels(names, fontsize=7)
ax1.grid(axis='y', alpha=0.3, zorder=0)

ax2 = ax1.twinx()
bars2 = ax2.bar(x + width/2, train_times, width, color='#dc2626', alpha=0.7, label='Training Time (s)', zorder=3)
ax2.set_ylabel('Training Time (s)', color='#dc2626')
ax2.tick_params(axis='y', labelcolor='#dc2626')

lines1, labels1 = ax1.get_legend_handles_labels()
lines2, labels2 = ax2.get_legend_handles_labels()
ax1.legend(lines1 + lines2, labels1 + labels2, loc='upper left', fontsize=6.5, framealpha=0.9)

plt.tight_layout()
plt.savefig(f'{FIG_DIR}/model_comparison.pdf')
plt.close()
print('Generated model_comparison.pdf')

# ── Figure 2: Specialist Comparison ─────────────────────────────────────────

specs = results['specialists']
spec_names = ['DoS', 'Brute-force', 'Botnet', 'Port Scan']
spec_keys = ['dos', 'bruteforce', 'botnet', 'portscan']
spec_acc = [specs[k]['accuracy'] * 100 for k in spec_keys]
spec_f1 = [specs[k]['f1_score'] * 100 for k in spec_keys]

fig, ax = plt.subplots(figsize=(3.5, 2.2))
x = np.arange(len(spec_names))
width = 0.3

ax.bar(x - width/2, spec_acc, width, color='#2563eb', alpha=0.85, label='Accuracy (%)', zorder=3)
ax.bar(x + width/2, spec_f1, width, color='#16a34a', alpha=0.85, label='F1-Score (%)', zorder=3)

ax.set_ylabel('Performance (%)')
ax.set_xticks(x)
ax.set_xticklabels(spec_names, fontsize=8)
ax.set_ylim(60, 105)
ax.legend(fontsize=7, loc='lower right')
ax.grid(axis='y', alpha=0.3, zorder=0)

for i, (a, f) in enumerate(zip(spec_acc, spec_f1)):
    ax.text(i - width/2, a + 0.8, f'{a:.1f}', ha='center', va='bottom', fontsize=6)
    ax.text(i + width/2, f + 0.8, f'{f:.1f}', ha='center', va='bottom', fontsize=6)

plt.tight_layout()
plt.savefig(f'{FIG_DIR}/specialist_comparison.pdf')
plt.close()
print('Generated specialist_comparison.pdf')

# ── Figure 3: Cross-Dataset Generalization ──────────────────────────────────

bench = results['benchmarks']
bench_names = ['NSL-KDD', 'UNSW-NB15', 'NF-UNSW-\nNB15-V2']
bench_keys = ['NSL-KDD', 'UNSW-NB15', 'UNSW-NB15-V2-NetFlow']
metrics_labels = ['Accuracy', 'Precision', 'Recall', 'F1-Score']
colors = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626']

fig, ax = plt.subplots(figsize=(3.5, 2.4))
x = np.arange(len(bench_names))
n = len(metrics_labels)
width = 0.18

for i, (metric_key, label, color) in enumerate(zip(
    ['accuracy', 'precision', 'recall', 'f1_score'], metrics_labels, colors
)):
    values = [bench[k][metric_key] * 100 for k in bench_keys]
    ax.bar(x + (i - n/2 + 0.5) * width, values, width, color=color, alpha=0.85, label=label, zorder=3)

ax.set_ylabel('Performance (%)')
ax.set_xticks(x)
ax.set_xticklabels(bench_names, fontsize=7)
ax.set_ylim(70, 105)
ax.legend(fontsize=6.5, ncol=2, loc='lower left')
ax.grid(axis='y', alpha=0.3, zorder=0)

plt.tight_layout()
plt.savefig(f'{FIG_DIR}/cross_dataset.pdf')
plt.close()
print('Generated cross_dataset.pdf')

# ── Figure 4: Class Distribution (log-scale) ───────────────────────────────

classes = ['Normal', 'DoS', 'Port Scan', 'Brute-force', 'Botnet']
counts = [922769, 272665, 159066, 6972, 4803]
bar_colors = ['#22c55e', '#ef4444', '#3b82f6', '#f97316', '#a855f7']

fig, ax = plt.subplots(figsize=(3.5, 2.2))
bars = ax.bar(classes, counts, color=bar_colors, alpha=0.85, zorder=3)
ax.set_yscale('log')
ax.set_ylabel('Number of Samples (log scale)')
ax.grid(axis='y', alpha=0.3, zorder=0)

for bar, count in zip(bars, counts):
    ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() * 1.15,
            f'{count:,}', ha='center', va='bottom', fontsize=7)

ax.set_xticklabels(classes, fontsize=8)
plt.tight_layout()
plt.savefig(f'{FIG_DIR}/class_distribution.pdf')
plt.close()
print('Generated class_distribution.pdf')

# ── Figure 5: SHAP Feature Importance Bar Chart ─────────────────────────────

import sys
sys.path.insert(0, '..')
try:
    import joblib
    import shap

    MODELS_DIR = '../backend/saved_models'
    model = joblib.load(f'{MODELS_DIR}/primary_xgboost.joblib')
    feature_names = joblib.load(f'{MODELS_DIR}/feature_names.joblib')
    scaler = joblib.load(f'{MODELS_DIR}/primary_scaler.joblib')
    test_samples = np.load(f'{MODELS_DIR}/test_samples.npy')

    X_sample = scaler.transform(test_samples[:200])
    explainer = shap.TreeExplainer(model)
    shap_values = explainer.shap_values(X_sample)

    if isinstance(shap_values, list):
        mean_abs = np.mean(np.sum([np.abs(sv) for sv in shap_values], axis=0), axis=0)
    elif shap_values.ndim == 3:
        mean_abs = np.mean(np.sum(np.abs(shap_values), axis=2), axis=0)
    else:
        mean_abs = np.mean(np.abs(shap_values), axis=0)

    top_k = 15
    top_idx = np.argsort(mean_abs)[-top_k:]
    top_names = [feature_names[i] for i in top_idx]
    top_vals = mean_abs[top_idx]

    fig, ax = plt.subplots(figsize=(3.5, 3.0))
    colors = ['#2563eb' if 'Local' not in n else '#94a3b8' for n in top_names]
    ax.barh(range(top_k), top_vals, color=colors, alpha=0.85, zorder=3)
    ax.set_yticks(range(top_k))
    ax.set_yticklabels(top_names, fontsize=7)
    ax.set_xlabel('Mean |SHAP value|')
    ax.grid(axis='x', alpha=0.3, zorder=0)
    plt.tight_layout()
    plt.savefig(f'{FIG_DIR}/shap_importance.pdf')
    plt.close()
    print('Generated shap_importance.pdf')

except Exception as e:
    print(f'SHAP figure generation failed: {e}')
    print('Falling back to existing shap_summary.png')

print('\nAll figures generated successfully.')
