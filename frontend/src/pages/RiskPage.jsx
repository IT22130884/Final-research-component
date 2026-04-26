// Component 3 - Patch Recommendation & Risk Prediction
// Author: Ramin
// Part of: Smart Contract Vulnerability Analysis System

import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import RiskReport from "../components/RiskReport";
import { predictRisk } from "../services/api";
import { addRiskHistoryEntry, getRiskHistory } from "../services/riskHistory";

/**
 * Risk prediction page for financial and exploitability analysis.
 * @returns {JSX.Element}
 */
function RiskPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [riskData, setRiskData] = useState(null);
  const [history, setHistory] = useState([]);

  const payload = location.state || {};

  useEffect(() => {
    const run = async () => {
      if (!payload.contract_code || !payload.vulnerability_type) {
        setLoading(false);
        setError("Missing analysis context. Please analyze a contract first.");
        return;
      }

      try {
        setError("");
        setLoading(true);
        setHistory(getRiskHistory());
        const response = await predictRisk(
          payload.contract_code,
          payload.vulnerability_type,
          Number(payload.confidence ?? 0.75)
        );
        setRiskData(response);
        const updatedHistory = addRiskHistoryEntry({
          vulnerabilityType: payload.vulnerability_type,
          riskLevel: response.risk_level,
          lossUsd: response.financial_loss_usd,
          attackProbability: response.attack_probability,
          severityScore: response.severity_score,
          confidence: Number(payload.confidence ?? 0.75)
        });
        setHistory(updatedHistory);
      } catch (apiError) {
        setError(apiError.message);
      } finally {
        setLoading(false);
      }
    };

    run();
  }, [payload.contract_code, payload.vulnerability_type, payload.confidence]);

  return (
    <main className="min-h-screen app-bg px-4 py-8 md:py-12">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <h1 className="text-3xl md:text-4xl font-bold">Risk Prediction Report</h1>
        </header>

        {loading ? (
          <section className="card p-6 text-center">
            <div className="spinner mx-auto mb-3" />
            <p className="text-slate-300">Running ML risk prediction...</p>
          </section>
        ) : null}

        {error ? (
          <section className="error-banner">
            <strong>Unable to load risk report:</strong> {error}
          </section>
        ) : null}

        {!loading && !error && riskData ? (
          <RiskReport
            riskData={riskData}
            vulnerabilityType={payload.vulnerability_type}
            confidence={Number(payload.confidence ?? 0.75)}
            contractCode={payload.contract_code}
            history={history}
            onAnalyzeAnother={() => navigate("/analyze")}
          />
        ) : null}
      </div>
    </main>
  );
}

export default RiskPage;
