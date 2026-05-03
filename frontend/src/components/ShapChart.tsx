"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface Props {
  features: { feature: string; contribution: number; direction: string }[];
}

export default function ShapChart({ features }: Props) {
  const data = features.map((f) => ({
    name:
      f.feature.length > 22 ? f.feature.slice(0, 20) + "..." : f.feature,
    value: f.contribution,
  }));

  return (
    <div>
      <p className="text-[11px] text-slate-500 font-medium mb-2">
        Feature Contributions
      </p>
      <div className="h-28 bg-slate-700/20 rounded-lg p-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ left: 0, right: 8, top: 4, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#1e293b"
              horizontal={false}
            />
            <XAxis
              type="number"
              tick={{ fontSize: 9, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={95}
              tick={{ fontSize: 9, fill: "#94a3b8" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                border: "1px solid #1e293b",
                borderRadius: "8px",
                fontSize: 11,
                padding: "6px 10px",
              }}
              labelStyle={{ color: "#e2e8f0" }}
              cursor={{ fill: "rgba(148, 163, 184, 0.05)" }}
            />
            <Bar dataKey="value" radius={[0, 3, 3, 0]} barSize={14}>
              {data.map((entry, index) => (
                <Cell
                  key={index}
                  fill={entry.value > 0 ? "#ef4444" : "#3b82f6"}
                  fillOpacity={0.7}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
