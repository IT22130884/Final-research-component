// Component 3 - Patch Recommendation & Risk Prediction
// Author: Ramin
// Part of: Smart Contract Vulnerability Analysis System

import React, { useCallback, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud } from "lucide-react";

const VULNERABILITY_OPTIONS = [
  "reentrancy",
  "integer_overflow",
  "dangerous_delegatecall",
  "timestamp_dependency"
];

/**
 * Contract upload and analysis form.
 * @param {object} props Component props.
 * @param {(payload: {contractCode: string, vulnerabilityType: string, confidence: number}) => Promise<void>} props.onAnalyze Analyze handler.
 * @param {boolean} props.loading Loading state while patch API call runs.
 * @param {string} props.error Error message for graceful failures.
 * @param {boolean} props.backendHealthy Whether backend health check reports available.
 * @param {boolean} props.healthChecking Whether backend health check is still in progress.
 * @returns {JSX.Element}
 */
function ContractUploader({ onAnalyze, loading, error, backendHealthy = true, healthChecking = false }) {
  const [contractCode, setContractCode] = useState("");
  const [vulnerabilityType, setVulnerabilityType] = useState("reentrancy");
  const [confidence, setConfidence] = useState(0.85);

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setContractCode(String(reader.result || ""));
    };
    reader.readAsText(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "text/plain": [".sol"]
    }
  });

  const confidenceLabel = useMemo(() => confidence.toFixed(2), [confidence]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!contractCode.trim()) {
      return;
    }
    await onAnalyze({
      contractCode,
      vulnerabilityType,
      confidence
    });
  };

  return (
    <section className="card p-5 md:p-8 animate-fade-in-up">
      {error ? (
        <div className="error-banner mb-5">
          <strong>Backend Connection Error:</strong> {error}
        </div>
      ) : null}

      {!healthChecking && !backendHealthy ? (
        <div className="error-banner mb-5">
          <strong>Backend Disconnected:</strong> Start the FastAPI server on localhost:8000, then retry.
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div
          {...getRootProps()}
          className={`upload-zone ${isDragActive ? "upload-zone--active" : ""}`}
        >
          <input {...getInputProps()} />
          <UploadCloud className="mx-auto mb-3 text-blue-400" size={30} />
          <p className="text-sm md:text-base text-slate-200">
            Drag and drop a Solidity file (.sol), or click to browse
          </p>
        </div>

        <div className="text-center text-slate-400">OR</div>

        <textarea
          className="input-area"
          placeholder="Paste Solidity code here..."
          value={contractCode}
          onChange={(event) => setContractCode(event.target.value)}
          rows={14}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="field-label">Vulnerability Type</label>
            <select
              className="input-control"
              value={vulnerabilityType}
              onChange={(event) => setVulnerabilityType(event.target.value)}
            >
              {VULNERABILITY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label">
              Detection Confidence from Previous System: {confidenceLabel}
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={confidence}
              onChange={(event) => setConfidence(Number(event.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !contractCode.trim() || healthChecking || !backendHealthy}
          className="btn-primary w-full md:w-auto"
        >
          {loading
            ? "Generating patch recommendation..."
            : healthChecking
              ? "Checking backend..."
              : !backendHealthy
                ? "Backend unavailable"
                : "Analyse Vulnerability"}
        </button>
      </form>
    </section>
  );
}

export default ContractUploader;
