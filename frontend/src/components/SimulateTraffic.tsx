"use client";

import { useState, useRef } from "react";
import { Play, Square, Radio } from "lucide-react";
import { PredictionResult, createSimulationSource } from "@/lib/api";

interface Props {
  onPrediction: (prediction: PredictionResult) => void;
}

export default function SimulateTraffic({ onPrediction }: Props) {
  const [isRunning, setIsRunning] = useState(false);
  const [count, setCount] = useState(0);
  const eventSourceRef = useRef<EventSource | null>(null);

  const startSimulation = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    setIsRunning(true);
    setCount(0);

    const es = createSimulationSource();
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.done) {
          stopSimulation();
          return;
        }
        if (!data.error) {
          onPrediction(data as PredictionResult);
          setCount((c) => c + 1);
        }
      } catch {
        // ignore parse errors
      }
    };

    es.onerror = () => {
      stopSimulation();
    };
  };

  const stopSimulation = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setIsRunning(false);
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={isRunning ? stopSimulation : startSimulation}
        className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
          isRunning
            ? "bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/30"
            : "bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 border border-blue-500/30"
        }`}
      >
        {isRunning ? (
          <>
            <Square className="w-3.5 h-3.5" />
            Stop
          </>
        ) : (
          <>
            <Play className="w-3.5 h-3.5" />
            Simulate
          </>
        )}
      </button>
      {isRunning && (
        <span className="text-xs text-slate-500 flex items-center gap-1.5">
          <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
          {count} packets
        </span>
      )}
    </div>
  );
}
