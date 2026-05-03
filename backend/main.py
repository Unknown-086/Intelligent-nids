"""
INIDS FastAPI Backend
Provides prediction endpoints, batch processing, simulation, and statistics.
"""
import os
import io
import json
import asyncio
import numpy as np
import pandas as pd
from contextlib import asynccontextmanager
from datetime import datetime
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional

# Adjust path for imports
import sys
sys.path.insert(0, os.path.dirname(__file__))
from models.predict import INIDSPredictor

SAVE_DIR = os.path.join(os.path.dirname(__file__), 'saved_models')


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load models once at startup."""
    print("\n" + "=" * 60)
    print("INIDS — Intelligent Network Intrusion Detection System")
    print("=" * 60 + "\n")

    try:
        app.state.predictor = INIDSPredictor(models_dir=SAVE_DIR)
    except Exception as e:
        print(f"ERROR loading models: {e}")
        print("Server will start but predictions will fail until models are trained.")
        app.state.predictor = None

    # Load test samples for simulation
    test_samples_path = os.path.join(SAVE_DIR, 'test_samples.npy')
    if os.path.exists(test_samples_path):
        app.state.test_samples = np.load(test_samples_path)
        print(f"Loaded {len(app.state.test_samples)} test samples for simulation")
    else:
        app.state.test_samples = None

    # Initialize stats
    app.state.stats = {
        'total_predictions': 0,
        'per_class': {},
        'zero_day_count': 0,
        'critical_count': 0,
        'confidences': [],
    }

    # Load training results for model info
    results_path = os.path.join(SAVE_DIR, 'training_results.json')
    if os.path.exists(results_path):
        with open(results_path, 'r') as f:
            app.state.training_results = json.load(f)
    else:
        app.state.training_results = {}

    print("\nServer ready! Endpoints available at http://localhost:8000")
    print("  POST /predict       — Single sample prediction")
    print("  POST /predict-batch — CSV batch prediction")
    print("  GET  /stats         — Session statistics")
    print("  GET  /model-info    — Model metadata")
    print("  GET  /simulate      — SSE live traffic simulation\n")

    yield


app = FastAPI(
    title="INIDS - Intelligent Network Intrusion Detection System",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictRequest(BaseModel):
    features: dict | list


def update_stats(app, result):
    """Update session statistics."""
    stats = app.state.stats
    stats['total_predictions'] += 1

    cls = result['predicted_class']
    stats['per_class'][cls] = stats['per_class'].get(cls, 0) + 1

    if result['zero_day_flag']:
        stats['zero_day_count'] += 1

    if result['risk_level'] == 'CRITICAL':
        stats['critical_count'] += 1

    stats['confidences'].append(result['confidence'])
    # Keep only last 1000 confidence values for memory
    if len(stats['confidences']) > 1000:
        stats['confidences'] = stats['confidences'][-1000:]


@app.post("/predict")
async def predict_single(request: PredictRequest):
    """Predict attack type for a single network traffic sample."""
    if app.state.predictor is None:
        raise HTTPException(status_code=503, detail="Models not loaded. Run training scripts first.")

    try:
        if isinstance(request.features, dict):
            feature_names = app.state.predictor.feature_names
            features = np.array([request.features.get(f, 0.0) for f in feature_names], dtype=np.float64)
            # Scale the raw features
            features = app.state.predictor.scaler.transform(features.reshape(1, -1))[0]
        else:
            features = np.array(request.features, dtype=np.float64)

        result = app.state.predictor.predict(features)
        update_stats(app, result)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/predict-batch")
async def predict_batch(file: UploadFile = File(...)):
    """Predict attack types for all rows in an uploaded CSV file."""
    if app.state.predictor is None:
        raise HTTPException(status_code=503, detail="Models not loaded.")

    try:
        content = await file.read()
        df = pd.read_csv(io.BytesIO(content))
        df.columns = df.columns.str.strip()

        # Drop non-numeric / identifier columns
        drop_cols = ['Flow ID', 'Source IP', 'Destination IP', 'Timestamp', 'Label']
        for col in drop_cols:
            if col in df.columns:
                df = df.drop(columns=[col])

        df = df.apply(pd.to_numeric, errors='coerce')
        df.replace([np.inf, -np.inf], np.nan, inplace=True)
        df = df.fillna(0)

        # Align features with model's expected features
        feature_names = app.state.predictor.feature_names
        for f in feature_names:
            if f not in df.columns:
                df[f] = 0.0
        df = df[feature_names]

        # Scale
        X = app.state.predictor.scaler.transform(df.values)

        # Predict each row
        results = []
        for i in range(len(X)):
            result = app.state.predictor.predict(X[i])
            update_stats(app, result)
            results.append(result)

        return {"predictions": results, "total": len(results)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/stats")
async def get_stats():
    """Return session statistics."""
    stats = app.state.stats
    avg_confidence = float(np.mean(stats['confidences'])) if stats['confidences'] else 0.0
    return {
        'total_predictions': stats['total_predictions'],
        'per_class': stats['per_class'],
        'zero_day_count': stats['zero_day_count'],
        'critical_count': stats['critical_count'],
        'average_confidence': avg_confidence,
    }


@app.get("/model-info")
async def get_model_info():
    """Return model training metadata."""
    return app.state.training_results


@app.get("/simulate")
async def simulate_traffic():
    """Stream predictions via Server-Sent Events (SSE) for live simulation."""
    if app.state.predictor is None:
        raise HTTPException(status_code=503, detail="Models not loaded.")
    if app.state.test_samples is None:
        raise HTTPException(status_code=503, detail="No test samples available for simulation.")

    async def event_generator():
        samples = app.state.test_samples
        indices = np.random.permutation(len(samples))[:200]
        scaler = app.state.predictor.scaler

        for idx in indices:
            try:
                scaled = scaler.transform(samples[idx].reshape(1, -1))[0]
                result = app.state.predictor.predict(scaled)
                update_stats(app, result)
                yield f"data: {json.dumps(result)}\n\n"
            except Exception as e:
                yield f"data: {json.dumps({'error': str(e)})}\n\n"
            await asyncio.sleep(0.5)

        yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "models_loaded": app.state.predictor is not None,
        "timestamp": datetime.now().isoformat()
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
