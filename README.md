# INIDS: Intelligent Network Intrusion Detection System

A four-tier hierarchical machine learning pipeline for network intrusion detection, combining autoencoder-based zero-day detection, XGBoost multi-class classification, specialist sub-classifiers, and TreeSHAP explainability. Deployed as an interactive web dashboard with live traffic simulation and per-alert SHAP visualizations.

## Architecture

```
Network Traffic (99 features)
        |
   [Tier 0] Autoencoder ──> Zero-Day Flag (recon_error > threshold AND confidence < 0.60)
        |
   [Tier 1] Primary XGBoost ──> 5-class: Normal, DoS, Brute-force, Botnet, Port Scan
        |
   [Tier 2] Specialist Models ──> Sub-type classification (31 total sub-types)
        |
   [Tier 3] TreeSHAP ──> Per-sample feature explanations + risk severity
        |
   Output: class, subtype, confidence, risk level, SHAP explanations
```

## Results

| Model | Accuracy | F1-Score | Training Time |
|-------|----------|----------|---------------|
| **XGBoost (Ours)** | **99.999%** | **99.999%** | **152s** |
| Random Forest | 99.999% | 99.999% | 372s |
| DNN | 99.997% | 99.997% | 809s |
| Logistic Regression | 99.95% | 99.95% | 216s |
| Gaussian NB | 99.80% | 99.80% | 5s |

**Cross-dataset generalization:** NSL-KDD 99.63%, NF-UNSW-NB15-V2 94.60%, UNSW-NB15 80.75%

## Project Structure

```
inids/
├── backend/
│   ├── main.py                  # FastAPI server
│   ├── requirements.txt         # Python dependencies
│   ├── models/
│   │   └── predict.py           # INIDSPredictor class (4-tier pipeline)
│   ├── data/                    # Data preprocessing modules
│   └── saved_models/            # Pre-trained models, scalers, encoders
├── frontend/
│   ├── src/
│   │   ├── app/                 # Next.js pages and layout
│   │   ├── components/          # React components (dashboard, charts, tables)
│   │   └── lib/                 # API client
│   └── package.json
├── notebooks/                   # Jupyter notebooks for training
│   ├── 01_preprocess_and_train_primary.ipynb
│   ├── 02_train_autoencoder.ipynb
│   ├── 03_train_comparison_models.ipynb
│   └── 04_train_specialists_and_benchmarks.ipynb
├── demo_datasets/               # Sample CSVs for testing (7 scenarios)
├── report/                      # IEEE research paper (LaTeX + PDF)
│   ├── paper.tex
│   ├── paper.pdf
│   ├── references.bib
│   └── figures/
└── INTERFACE_GUIDE.md           # Dashboard usage guide
```

## Setup Instructions

### Prerequisites

- Python 3.10
- Node.js 18+ and npm
- Git

### Backend Setup

```bash
# Clone the repository
git clone git@github.com:Unknown-086/intelligent-nids.git
cd intelligent-nids

# Create a virtual environment with Python 3.10
python3.10 -m venv inids_env
# On Windows:
inids_env\Scripts\activate
# On Linux/Mac:
source inids_env/bin/activate

# Install Python dependencies
pip install -r backend/requirements.txt

# Start the backend server
cd backend
uvicorn main:app --reload --port 8000
```

The backend will be available at `http://localhost:8000`.

### Frontend Setup

```bash
# In a new terminal, navigate to the frontend directory
cd frontend

# Install Node.js dependencies
npm install

# Start the development server
npm run dev
```

The frontend will be available at `http://localhost:3000`.

### Quick Test

1. Start the backend server (port 8000)
2. Start the frontend dev server (port 3000)
3. Open `http://localhost:3000` in your browser
4. Click "Simulate" to stream live traffic predictions
5. Or upload a CSV from `demo_datasets/` to analyze batch traffic

## Datasets

The system was trained on 8 benchmark datasets:

| Dataset | Year | Role | Classes |
|---------|------|------|---------|
| CICIDS2017 | 2017 | Primary training | 5 |
| NSL-KDD | 2009 | Benchmark | 5 |
| UNSW-NB15 | 2015 | Benchmark | 5 |
| NF-UNSW-NB15-V2 | 2021 | Benchmark | 5 |
| CIC-DDoS2019 | 2019 | DoS specialist (17 subtypes) | 17 |
| CSE-CIC-IDS2018 | 2018 | Brute-force specialist | 5 |
| CTU-13 | 2013 | Botnet specialist (7 families) | 7 |
| IoTID20 | 2020 | Port Scan specialist | 2 |

## Tech Stack

**Backend:** Python 3.10, FastAPI, XGBoost, TensorFlow, scikit-learn, SHAP, imbalanced-learn

**Frontend:** Next.js, React 19, TypeScript, Tailwind CSS, Recharts, Lucide React, Axios

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/predict` | POST | Predict a single network flow |
| `/predict-batch` | POST | Upload CSV for batch prediction |
| `/simulate` | POST | Stream live predictions via SSE |
| `/stats` | GET | Get aggregated detection statistics |
| `/model-info` | GET | Get model training metrics |
| `/health` | GET | Health check |

## Authors

- Abdul Hadi Asad (Project Lead)
- Muhammad Sohaib Sarwar
- Mustafa Hamad

NUST School of Electrical Engineering and Computer Science (SEECS), Islamabad, Pakistan

## License

This project was developed as part of the Machine Learning course (CS-471) at NUST SEECS under the supervision of Dr. Hashir Moheed Kiani.
