"use client";

import { useMemo } from "react";
import { AlertTriangle } from "lucide-react";
import { PredictionResult } from "@/lib/api";

interface Props {
  predictions: PredictionResult[];
  onSelectPrediction: (p: PredictionResult) => void;
}

const riskColors: Record<string, string> = {
  CRITICAL: "bg-red-500/15 text-red-400 border-red-500/30",
  HIGH: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  MEDIUM: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  LOW: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
};

const classColors: Record<string, string> = {
  Normal: "text-emerald-400",
  DoS: "text-red-400",
  "Brute-force": "text-orange-400",
  Botnet: "text-purple-400",
  "Port Scan": "text-blue-400",
};

function mockIP(): string {
  return `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
}

export default function TrafficTable({ predictions, onSelectPrediction }: Props) {
  const ips = useMemo(
    () => predictions.map(() => mockIP()),
    [predictions.length]
  );

  return (
    <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between">
        <h2 className="text-sm font-medium text-slate-300">Traffic Feed</h2>
        {predictions.length > 0 && (
          <span className="text-[11px] text-slate-500 font-mono">
            {predictions.length} flows
          </span>
        )}
      </div>
      <div className="overflow-auto max-h-[520px]">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-slate-800/95 backdrop-blur-sm z-10">
            <tr className="text-slate-500 text-[10px] uppercase tracking-wider">
              <th className="px-4 py-2.5 text-left font-medium">Time</th>
              <th className="px-4 py-2.5 text-left font-medium">Source</th>
              <th className="px-4 py-2.5 text-left font-medium">Classification</th>
              <th className="px-4 py-2.5 text-left font-medium">Confidence</th>
              <th className="px-4 py-2.5 text-left font-medium">Risk</th>
              <th className="px-4 py-2.5 text-left font-medium">Subtype</th>
            </tr>
          </thead>
          <tbody>
            {predictions.slice(0, 50).map((pred, idx) => (
              <tr
                key={`${pred.timestamp}-${idx}`}
                onClick={() => onSelectPrediction(pred)}
                className="border-b border-slate-700/30 hover:bg-slate-700/30 cursor-pointer transition-colors group"
              >
                <td className="px-4 py-2.5 font-mono text-slate-500">
                  {new Date(pred.timestamp).toLocaleTimeString()}
                </td>
                <td className="px-4 py-2.5 font-mono text-slate-400 text-[11px]">
                  {ips[idx]}
                </td>
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-1.5">
                    {pred.zero_day_flag && (
                      <AlertTriangle className="w-3 h-3 text-amber-400" />
                    )}
                    <span
                      className={`font-medium ${classColors[pred.predicted_class] || "text-slate-300"}`}
                    >
                      {pred.predicted_class}
                    </span>
                  </span>
                </td>
                <td className="px-4 py-2.5 font-mono text-slate-400">
                  {(pred.confidence * 100).toFixed(1)}%
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold border ${riskColors[pred.risk_level]}`}
                  >
                    {pred.risk_level}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-slate-500">
                  {pred.specialist_result?.subtype || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {predictions.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-slate-600">
            <p className="text-sm">No traffic data yet</p>
            <p className="text-xs mt-1">Start a simulation or upload a CSV</p>
          </div>
        )}
      </div>
    </div>
  );
}
