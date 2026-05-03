"use client";

import { useState, useCallback } from "react";
import { Shield } from "lucide-react";
import { PredictionResult } from "@/lib/api";
import StatsPanel from "@/components/StatsPanel";
import TrafficTable from "@/components/TrafficTable";
import AlertCard from "@/components/AlertCard";
import AttackCharts from "@/components/AttackCharts";
import UploadCSV from "@/components/UploadCSV";
import SimulateTraffic from "@/components/SimulateTraffic";

export default function Home() {
  const [predictions, setPredictions] = useState<PredictionResult[]>([]);
  const [selectedPrediction, setSelectedPrediction] =
    useState<PredictionResult | null>(null);

  const addPrediction = useCallback((prediction: PredictionResult) => {
    setPredictions((prev) => [prediction, ...prev].slice(0, 200));
  }, []);

  const addBatchPredictions = useCallback((batch: PredictionResult[]) => {
    setPredictions((prev) => [...batch.reverse(), ...prev].slice(0, 500));
  }, []);

  return (
    <main className="min-h-screen bg-[#0a0f1a] px-6 py-5">
      {/* Header */}
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-600/20 flex items-center justify-center">
            <Shield className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white tracking-tight">
              INIDS
            </h1>
            <p className="text-xs text-slate-500">
              Intelligent Network Intrusion Detection System
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <SimulateTraffic onPrediction={addPrediction} />
          <UploadCSV onBatchResults={addBatchPredictions} />
        </div>
      </header>

      <StatsPanel predictions={predictions} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        <div className="lg:col-span-2">
          <TrafficTable
            predictions={predictions}
            onSelectPrediction={setSelectedPrediction}
          />
        </div>

        <div className="space-y-4">
          {selectedPrediction ? (
            <AlertCard
              prediction={selectedPrediction}
              onClose={() => setSelectedPrediction(null)}
            />
          ) : (
            <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
              <p className="text-slate-500 text-center text-sm">
                Select a row to view analysis
              </p>
            </div>
          )}
          <AttackCharts predictions={predictions} />
        </div>
      </div>
    </main>
  );
}
