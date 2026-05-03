import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:8000',
});

export interface PredictionResult {
  zero_day_flag: boolean;
  reconstruction_error: number;
  predicted_class: string;
  confidence: number;
  all_class_probabilities: Record<string, number>;
  specialist_result: { subtype: string; confidence: number } | null;
  all_resemblances: Record<string, { subtype: string; confidence: number }> | null;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  shap_top_features: { feature: string; contribution: number; direction: string }[];
  shap_values: number[];
  timestamp: string;
}

export interface Stats {
  total_predictions: number;
  per_class: Record<string, number>;
  zero_day_count: number;
  critical_count: number;
  average_confidence: number;
}

export const predictSingle = (features: Record<string, number>) =>
  API.post<PredictionResult>('/predict', { features });

export const predictBatch = (file: File) => {
  const form = new FormData();
  form.append('file', file);
  return API.post<{ predictions: PredictionResult[]; total: number }>('/predict-batch', form);
};

export const getStats = () => API.get<Stats>('/stats');

export const getModelInfo = () => API.get('/model-info');

export const createSimulationSource = (): EventSource => {
  return new EventSource('http://localhost:8000/simulate');
};
