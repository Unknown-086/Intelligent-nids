"use client";

import { X, AlertTriangle, ArrowUp, ArrowDown } from "lucide-react";
import { PredictionResult } from "@/lib/api";
import ShapChart from "./ShapChart";

interface Props {
  prediction: PredictionResult;
  onClose: () => void;
}

const riskStyles: Record<string, string> = {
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

const probBarColors: Record<string, string> = {
  Normal: "bg-emerald-500",
  DoS: "bg-red-500",
  "Brute-force": "bg-orange-500",
  Botnet: "bg-purple-500",
  "Port Scan": "bg-blue-500",
};

export default function AlertCard({ prediction, onClose }: Props) {
  const p = prediction;

  return (
    <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 overflow-hidden animate-fade-in">
      <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between">
        <h2 className="text-sm font-medium text-slate-300">Alert Detail</h2>
        <button
          onClick={onClose}
          className="w-6 h-6 rounded-md flex items-center justify-center text-slate-500 hover:text-slate-300 hover:bg-slate-700/50 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
        {p.zero_day_flag && (
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-amber-300 font-semibold text-sm">
                Unknown Threat Detected
              </p>
              <p className="text-amber-200/60 text-xs mt-0.5">
                High reconstruction error with low classification confidence
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div>
            <p
              className={`text-lg font-semibold ${classColors[p.predicted_class] || "text-white"}`}
            >
              {p.predicted_class}
            </p>
            {p.specialist_result && p.specialist_result.subtype !== "unavailable" && (
              <p className="text-xs text-slate-500 mt-0.5">
                {p.specialist_result.subtype}
              </p>
            )}
          </div>
          <span
            className={`inline-flex px-2.5 py-1 rounded-md text-[11px] font-semibold border ${riskStyles[p.risk_level]}`}
          >
            {p.risk_level}
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[11px] text-slate-500 font-medium">Confidence</p>
            <span className="font-mono text-xs font-semibold text-slate-300">
              {(p.confidence * 100).toFixed(1)}%
            </span>
          </div>
          <div className="w-full bg-slate-700/50 rounded-full h-1.5">
            <div
              className="bg-blue-500 h-1.5 rounded-full transition-all"
              style={{ width: `${p.confidence * 100}%` }}
            />
          </div>
        </div>

        <div>
          <p className="text-[11px] text-slate-500 font-medium mb-2">
            Class Probabilities
          </p>
          <div className="space-y-1.5">
            {Object.entries(p.all_class_probabilities)
              .sort(([, a], [, b]) => b - a)
              .map(([cls, prob]) => (
                <div key={cls} className="flex items-center gap-2 text-xs">
                  <span className="w-[72px] text-slate-400 truncate">{cls}</span>
                  <div className="flex-1 bg-slate-700/40 rounded h-1.5">
                    <div
                      className={`h-1.5 rounded transition-all ${probBarColors[cls] || "bg-slate-500"}`}
                      style={{ width: `${Math.max(prob * 100, 0.5)}%` }}
                    />
                  </div>
                  <span className="font-mono text-slate-500 w-11 text-right">
                    {(prob * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
          </div>
        </div>

        {p.all_resemblances && (
          <div>
            <p className="text-[11px] text-slate-500 font-medium mb-2">
              Resemblance Analysis
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.entries(p.all_resemblances).map(([type, data]) => (
                <div
                  key={type}
                  className="bg-slate-700/30 rounded-lg px-2.5 py-2"
                >
                  <p className="text-[10px] text-slate-500 uppercase">{type}</p>
                  <p className="text-xs font-medium text-slate-300 mt-0.5">
                    {data.subtype}
                  </p>
                  <p className="text-[10px] font-mono text-slate-500">
                    {(data.confidence * 100).toFixed(0)}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {p.shap_top_features.length > 0 && (
          <div>
            <p className="text-[11px] text-slate-500 font-medium mb-2">
              Key Features (SHAP)
            </p>
            <div className="space-y-1">
              {p.shap_top_features.map((f, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 text-xs py-1 px-2 rounded-md bg-slate-700/20"
                >
                  {f.direction === "increasing" ? (
                    <ArrowUp className="w-3 h-3 text-red-400 shrink-0" />
                  ) : (
                    <ArrowDown className="w-3 h-3 text-blue-400 shrink-0" />
                  )}
                  <span className="text-slate-300 truncate">{f.feature}</span>
                  <span className="font-mono text-slate-500 ml-auto shrink-0">
                    {f.contribution > 0 ? "+" : ""}
                    {f.contribution.toFixed(3)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {p.shap_top_features.length > 0 && (
          <ShapChart features={p.shap_top_features} />
        )}
      </div>
    </div>
  );
}
