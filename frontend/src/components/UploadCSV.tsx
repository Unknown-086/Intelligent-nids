"use client";

import { useState, useRef } from "react";
import { Upload, Loader2, FileText } from "lucide-react";
import { PredictionResult, predictBatch } from "@/lib/api";

interface Props {
  onBatchResults: (results: PredictionResult[]) => void;
}

export default function UploadCSV({ onBatchResults }: Props) {
  const [isUploading, setIsUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setIsUploading(true);
    setFileName(file.name);
    try {
      const response = await predictBatch(file);
      onBatchResults(response.data.predictions);
    } catch (err) {
      console.error("Batch prediction failed:", err);
      alert("Failed to process CSV. Make sure the backend is running.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith(".csv")) {
      handleFile(file);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleClick}
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        disabled={isUploading}
        className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-slate-700/50 hover:bg-slate-700 text-slate-300 border border-slate-600/50 transition-all disabled:opacity-50"
      >
        {isUploading ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <Upload className="w-3.5 h-3.5" />
            Upload CSV
          </>
        )}
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        onChange={handleChange}
        className="hidden"
      />
      {fileName && !isUploading && (
        <span className="text-xs text-slate-500 flex items-center gap-1">
          <FileText className="w-3 h-3" />
          {fileName}
        </span>
      )}
    </div>
  );
}
