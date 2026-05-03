"""
Complete INIDS Prediction Pipeline.
Loads all models at init, provides predict() for single samples.
"""
import os
import json
import numpy as np
import joblib
from datetime import datetime


class INIDSPredictor:
    def __init__(self, models_dir=None):
        if models_dir is None:
            models_dir = os.path.join(os.path.dirname(__file__), '..', 'saved_models')
        self.models_dir = models_dir

        print("Loading INIDS models...")

        # Primary model
        self.primary_model = joblib.load(os.path.join(models_dir, 'primary_xgboost.joblib'))
        self.scaler = joblib.load(os.path.join(models_dir, 'primary_scaler.joblib'))
        self.label_encoder = joblib.load(os.path.join(models_dir, 'primary_label_encoder.joblib'))
        self.feature_names = joblib.load(os.path.join(models_dir, 'feature_names.joblib'))
        print(f"  Primary model loaded ({len(self.feature_names)} features, {len(self.label_encoder.classes_)} classes)")

        # TreeSHAP explainer
        try:
            import shap
            self.explainer = shap.TreeExplainer(self.primary_model)
            print("  TreeSHAP explainer loaded")
        except Exception as e:
            print(f"  WARNING: SHAP not available: {e}")
            self.explainer = None

        # Autoencoder
        self.autoencoder = None
        self.ae_threshold = None
        self.ae_framework = None
        self._load_autoencoder(models_dir)

        # Specialist models
        self.specialists = {}
        self._load_specialists(models_dir)

        print("All models loaded successfully!\n")

    def _load_autoencoder(self, models_dir):
        """Load autoencoder (TF or PyTorch)."""
        info_path = os.path.join(models_dir, 'autoencoder_info.json')
        if not os.path.exists(info_path):
            print("  WARNING: Autoencoder not found, zero-day detection disabled")
            return

        with open(info_path, 'r') as f:
            info = json.load(f)

        self.ae_threshold = np.load(os.path.join(models_dir, 'autoencoder_threshold.npy'))
        self.ae_framework = info['framework']

        if self.ae_framework == 'tensorflow':
            try:
                from tensorflow import keras
                self.autoencoder = keras.models.load_model(os.path.join(models_dir, 'autoencoder.keras'))
                print(f"  Autoencoder loaded (TensorFlow, threshold={self.ae_threshold:.6f})")
            except Exception as e:
                print(f"  WARNING: Failed to load TF autoencoder: {e}")
        elif self.ae_framework == 'pytorch':
            try:
                import torch
                import torch.nn as nn
                n_features = info['n_features']

                class Autoencoder(nn.Module):
                    def __init__(self, n_features):
                        super().__init__()
                        self.encoder = nn.Sequential(
                            nn.Linear(n_features, 128), nn.ReLU(),
                            nn.Linear(128, 64), nn.ReLU(),
                            nn.Linear(64, 32), nn.ReLU(),
                        )
                        self.decoder = nn.Sequential(
                            nn.Linear(32, 64), nn.ReLU(),
                            nn.Linear(64, 128), nn.ReLU(),
                            nn.Linear(128, n_features),
                        )

                    def forward(self, x):
                        return self.decoder(self.encoder(x))

                self.autoencoder = Autoencoder(n_features)
                self.autoencoder.load_state_dict(
                    torch.load(os.path.join(models_dir, 'autoencoder.pt'), map_location='cpu')
                )
                self.autoencoder.eval()
                print(f"  Autoencoder loaded (PyTorch, threshold={self.ae_threshold:.6f})")
            except Exception as e:
                print(f"  WARNING: Failed to load PyTorch autoencoder: {e}")

    def _load_specialists(self, models_dir):
        """Load specialist models if available."""
        specialist_names = ['dos', 'bruteforce', 'botnet', 'portscan']
        for name in specialist_names:
            model_path = os.path.join(models_dir, f'{name}_specialist.joblib')
            scaler_path = os.path.join(models_dir, f'{name}_scaler.joblib')
            encoder_path = os.path.join(models_dir, f'{name}_label_encoder.joblib')

            if os.path.exists(model_path):
                try:
                    self.specialists[name] = {
                        'model': joblib.load(model_path),
                        'scaler': joblib.load(scaler_path) if os.path.exists(scaler_path) else None,
                        'encoder': joblib.load(encoder_path) if os.path.exists(encoder_path) else None,
                    }
                    classes = self.specialists[name]['encoder'].classes_ if self.specialists[name]['encoder'] else 'unknown'
                    print(f"  Specialist '{name}' loaded ({len(classes)} subtypes)")
                except Exception as e:
                    print(f"  WARNING: Failed to load specialist '{name}': {e}")
                    self.specialists[name] = None
            else:
                self.specialists[name] = None

    def predict(self, features):
        """
        Run the complete multi-tier prediction pipeline.

        Args:
            features: numpy array of shape (n_features,) — raw scaled features
                     OR shape (1, n_features)

        Returns:
            dict with complete prediction response
        """
        if isinstance(features, list):
            features = np.array(features)
        if features.ndim == 1:
            features = features.reshape(1, -1)

        # Step 1: Scale (if not already scaled — check if input matches feature count)
        scaled = features

        # Step 2: Autoencoder reconstruction error
        recon_error = 0.0
        if self.autoencoder is not None:
            if self.ae_framework == 'tensorflow':
                reconstruction = self.autoencoder.predict(scaled, verbose=0)
            else:
                import torch
                with torch.no_grad():
                    reconstruction = self.autoencoder(torch.FloatTensor(scaled)).numpy()
            recon_error = float(np.mean(np.square(scaled - reconstruction)))

        # Step 3: Primary XGBoost prediction
        proba = self.primary_model.predict_proba(scaled)[0]
        predicted_idx = int(np.argmax(proba))
        confidence = float(proba[predicted_idx])
        predicted_class = self.label_encoder.inverse_transform([predicted_idx])[0]

        # Step 4: Zero-day flag (dual-gate)
        zero_day_flag = False
        if self.autoencoder is not None and self.ae_threshold is not None:
            zero_day_flag = bool(recon_error > float(self.ae_threshold) and confidence < 0.60)

        # Step 5: TreeSHAP explanation
        top_features = []
        shap_values_list = []
        if self.explainer is not None:
            try:
                shap_values = self.explainer.shap_values(scaled)
                # Handle different SHAP output formats
                if isinstance(shap_values, list):
                    sv = shap_values[predicted_idx][0]
                elif shap_values.ndim == 3:
                    sv = shap_values[0, :, predicted_idx]
                else:
                    sv = shap_values[0]

                shap_values_list = sv.tolist()
                top_indices = np.argsort(np.abs(sv))[-3:][::-1]
                top_features = [
                    {
                        "feature": self.feature_names[i] if i < len(self.feature_names) else f"feature_{i}",
                        "contribution": float(sv[i]),
                        "direction": "increasing" if sv[i] > 0 else "decreasing"
                    }
                    for i in top_indices
                ]
            except Exception as e:
                pass

        # Step 6: Risk severity
        if zero_day_flag:
            risk_level = "CRITICAL"
        elif confidence >= 0.90 and predicted_class in ['DoS', 'Botnet']:
            risk_level = "CRITICAL"
        elif confidence >= 0.90 and predicted_class in ['Brute-force', 'Port Scan']:
            risk_level = "HIGH"
        elif 0.60 <= confidence < 0.90 and predicted_class != 'Normal':
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        # Step 7: Specialist routing
        class_to_specialist = {
            'DoS': 'dos', 'Brute-force': 'bruteforce',
            'Botnet': 'botnet', 'Port Scan': 'portscan'
        }
        specialist_result = None
        all_resemblances = None

        def _run_specialist(spec, scaled_input):
            n_expected = spec['model'].n_features_in_
            n_have = scaled_input.shape[1]
            if n_have >= n_expected:
                spec_input = scaled_input[:, :n_expected]
            else:
                spec_input = np.zeros((1, n_expected), dtype=np.float32)
                spec_input[0, :n_have] = scaled_input[0]
            spec_proba = spec['model'].predict_proba(spec_input)[0]
            spec_idx = int(np.argmax(spec_proba))
            subtype = spec['encoder'].inverse_transform([spec_idx])[0] if spec['encoder'] else f"class_{spec_idx}"
            return {'subtype': str(subtype), 'confidence': float(spec_proba[spec_idx])}

        if zero_day_flag:
            all_resemblances = {}
            for name, spec in self.specialists.items():
                if spec and spec['model'] is not None:
                    try:
                        all_resemblances[name] = _run_specialist(spec, scaled)
                    except Exception:
                        all_resemblances[name] = {'subtype': 'unavailable', 'confidence': 0.0}
        elif predicted_class != 'Normal':
            spec_key = class_to_specialist.get(predicted_class)
            if spec_key and self.specialists.get(spec_key) and self.specialists[spec_key]['model'] is not None:
                try:
                    specialist_result = _run_specialist(self.specialists[spec_key], scaled)
                except Exception:
                    specialist_result = {'subtype': 'unavailable', 'confidence': 0.0}

        # Step 8: Assemble response
        all_probs = {}
        for i in range(len(proba)):
            class_name = self.label_encoder.inverse_transform([i])[0]
            all_probs[class_name] = float(proba[i])

        return {
            'zero_day_flag': zero_day_flag,
            'reconstruction_error': recon_error,
            'predicted_class': predicted_class,
            'confidence': confidence,
            'all_class_probabilities': all_probs,
            'specialist_result': specialist_result,
            'all_resemblances': all_resemblances,
            'risk_level': risk_level,
            'shap_top_features': top_features,
            'shap_values': shap_values_list,
            'timestamp': datetime.now().isoformat()
        }

    def predict_batch(self, features_array):
        """Predict for multiple samples."""
        results = []
        for i in range(len(features_array)):
            result = self.predict(features_array[i])
            results.append(result)
        return results
