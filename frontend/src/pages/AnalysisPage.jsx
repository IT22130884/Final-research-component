// Component 3 - Patch Recommendation & Risk Prediction
// Author: Ramin
// Part of: Smart Contract Vulnerability Analysis System

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import ContractUploader from "../components/ContractUploader";
import HistoryCharts from "../components/HistoryCharts";
import PatchViewer from "../components/PatchViewer";
import VulnerabilityResult from "../components/VulnerabilityResult";
import useBackendHealth from "../hooks/useBackendHealth";
import { analyzePatch } from "../services/api";
import { getRiskHistory } from "../services/riskHistory";

/**
 * Vulnerability analysis page with upload and patch recommendation flow.
 * @returns {JSX.Element}
 */
function AnalysisPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [history, setHistory] = useState([]);
  const healthStatus = useBackendHealth();

  useEffect(() => {
    const refreshHistory = () => {
      setHistory(getRiskHistory());
    };

    refreshHistory();
    window.addEventListener("focus", refreshHistory);

    return () => {
      window.removeEventListener("focus", refreshHistory);
    };
  }, []);

  const handleAnalyze = async ({ contractCode, vulnerabilityType, confidence }) => {
    setError("");
    setLoading(true);
    try {
      const response = await analyzePatch(contractCode, vulnerabilityType);
      setAnalysis({
        originalCode: response.original_code,
        patchedCode: response.patched_code,
        explanation: response.explanation,
        references: response.details?.references || [],
        vulnerabilityType,
        confidence
      });
    } catch (apiError) {
      setError(apiError.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePredictRisk = () => {
    if (!analysis) {
      return;
    }
    navigate("/risk", {
      state: {
        vulnerability_type: analysis.vulnerabilityType,
        confidence: analysis.confidence,
        contract_code: analysis.originalCode
      }
    });
  };

  return (
    <main className="min-h-screen app-bg px-4 py-8 md:py-12">
      <div className="max-w-6xl mx-auto space-y-7">
        <header>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Contract Vulnerability Analysis</h1>
          <p className="text-slate-300">Upload Solidity code and generate a secure patch recommendation.</p>
          <div className="mt-3">
            {healthStatus === "checking" ? (
              <span className="badge">Backend: Checking</span>
            ) : null}
            {healthStatus === "connected" ? (
              <span className="badge badge-success">Backend: Connected</span>
            ) : null}
            {healthStatus === "disconnected" ? (
              <span className="badge badge-danger">Backend: Disconnected</span>
            ) : null}
          </div>
        </header>

        <ContractUploader
          onAnalyze={handleAnalyze}
          loading={loading}
          error={error}
          backendHealthy={healthStatus === "connected"}
          healthChecking={healthStatus === "checking"}
        />

        {loading ? (
          <section className="card p-5 md:p-6 text-center">
            <div className="spinner mx-auto mb-3" />
            <p className="text-slate-300">Generating patch recommendation...</p>
          </section>
        ) : null}

        {analysis ? (
          <motion.section
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6"
          >
            <VulnerabilityResult code={analysis.originalCode} vulnerabilityType={analysis.vulnerabilityType} />
            <PatchViewer
              patchedCode={analysis.patchedCode}
              explanation={analysis.explanation}
              references={analysis.references}
              onPredictRisk={handlePredictRisk}
            />
          </motion.section>
        ) : null}

        <HistoryCharts
          history={history}
          title="Analysis Session Risk Snapshot"
          description="Recent risk outcomes from this browser session to guide what to analyze next."
        />
      </div>
    </main>
  );
}

export default AnalysisPage;
