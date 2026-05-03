"use client";

import { Activity, AlertTriangle, ShieldAlert, TrendingUp } from "lucide-react";
import { PredictionResult } from "@/lib/api";

interface Props {
  predictions: PredictionResult[];
}

export default function StatsPanel({ predictions }: Props) {
  const total = predictions.length;
  const critical = predictions.filter((p) => p.risk_level === "CRITICAL").length;
  const zeroDays = predictions.filter((p) => p.zero_day_flag).length;
  const avgConfidence =
    total > 0
      ? ((predictions.reduce((sum, p) => sum + p.confidence, 0) / total) * 100).toFixed(1)
      : "0.0";

  const stats = [
    {
      label: "Total Analyzed",
      value: total,
      icon: Activity,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      label: "Critical Alerts",
      value: critical,
      icon: AlertTriangle,
      color: "text-red-400",
      bg: "bg-red-500/10",
    },
    {
      label: "Zero-Day Flags",
      value: zeroDays,
      icon: ShieldAlert,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
    },
    {
      label: "Avg Confidence",
      value: `${avgConfidence}%`,
      icon: TrendingUp,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-slate-500 text-[11px] font-medium uppercase tracking-wider">
                {stat.label}
              </p>
              <div
                className={`w-7 h-7 rounded-lg ${stat.bg} flex items-center justify-center`}
              >
                <Icon className={`w-3.5 h-3.5 ${stat.color}`} />
              </div>
            </div>
            <p className={`text-2xl font-semibold font-mono ${stat.color}`}>
              {stat.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
