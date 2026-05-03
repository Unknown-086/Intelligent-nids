"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { PredictionResult } from "@/lib/api";

interface Props {
  predictions: PredictionResult[];
}

const COLORS: Record<string, string> = {
  Normal: "#22c55e",
  DoS: "#ef4444",
  "Brute-force": "#f97316",
  Botnet: "#a855f7",
  "Port Scan": "#3b82f6",
};

export default function AttackCharts({ predictions }: Props) {
  const classCounts: Record<string, number> = {};
  predictions.forEach((p) => {
    classCounts[p.predicted_class] =
      (classCounts[p.predicted_class] || 0) + 1;
  });

  const pieData = Object.entries(classCounts).map(([name, value]) => ({
    name,
    value,
  }));

  if (predictions.length === 0) {
    return (
      <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 p-6">
        <p className="text-xs text-slate-600 text-center">No chart data</p>
      </div>
    );
  }

  const total = predictions.length;

  return (
    <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 p-4">
      <h3 className="text-sm font-medium text-slate-300 mb-3">
        Attack Distribution
      </h3>
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={35}
              outerRadius={65}
              paddingAngle={2}
              strokeWidth={0}
            >
              {pieData.map((entry) => (
                <Cell
                  key={entry.name}
                  fill={COLORS[entry.name] || "#6b7280"}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                border: "1px solid #1e293b",
                borderRadius: "8px",
                fontSize: 11,
                padding: "6px 10px",
              }}
              formatter={(value, name) => {
                const v = Number(value);
                return [`${v} (${((v / total) * 100).toFixed(1)}%)`, String(name)];
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-1 justify-center">
        {pieData.map((entry) => (
          <div key={entry.name} className="flex items-center gap-1.5 text-[11px]">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: COLORS[entry.name] || "#6b7280" }}
            />
            <span className="text-slate-400">
              {entry.name}
            </span>
            <span className="text-slate-500 font-mono">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
