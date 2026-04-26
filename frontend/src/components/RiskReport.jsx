// Component 3 - Patch Recommendation & Risk Prediction
// Author: Ramin
// Part of: Smart Contract Vulnerability Analysis System

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { AlertTriangle, BarChart3, Download, ShieldAlert } from "lucide-react";
import HistoryCharts from "./HistoryCharts";

const RISK_COLOR = {
  CRITICAL: "#ef4444",
  HIGH: "#f59e0b",
  MEDIUM: "#fbbf24",
  LOW: "#10b981"
};

const VULN_LABELS = {
  reentrancy: "Reentrancy",
  integer_overflow: "Integer Overflow",
  dangerous_delegatecall: "Delegatecall",
  delegatecall: "Delegatecall",
  timestamp_dependency: "Timestamp Dependency"
};

/**
 * Count up number animation helper.
 * @param {number} target Target number value.
 * @param {number} durationMs Animation duration.
 * @returns {number}
 */
function useCountUp(target, durationMs = 2000) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frameId;
    const start = performance.now();

    const tick = (timestamp) => {
      const progress = Math.min((timestamp - start) / durationMs, 1);
      setValue(target * progress);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, durationMs]);

  return value;
}

/**
 * Full risk visualization report.
 * @param {object} props Component props.
 * @param {object} props.riskData API risk response.
 * @param {string} props.vulnerabilityType Current vulnerability type.
 * @param {number} props.confidence Detector confidence.
 * @param {string} props.contractCode Original contract code.
 * @param {Array<object>} props.history Current session risk history.
 * @param {() => void} props.onAnalyzeAnother Navigate back to analysis page.
 * @returns {JSX.Element}
 */
function RiskReport({ riskData, vulnerabilityType, confidence, contractCode, history, onAnalyzeAnother }) {
  const lossAnimated = useCountUp(riskData.financial_loss_usd, 2000);
  const probabilityAnimated = useCountUp(riskData.attack_probability * 100, 1400);
  const riskColor = RISK_COLOR[riskData.risk_level] || "#3b82f6";

  const comparisonData = useMemo(
    () => [
      {
        label: "Estimated Loss",
        value: riskData.financial_loss_usd
      },
      {
        label: `Historical Avg (${VULN_LABELS[vulnerabilityType] || vulnerabilityType})`,
        value: riskData.breakdown.historical_loss_avg
      }
    ],
    [riskData, vulnerabilityType]
  );

  const baseSeverityMap = {
    reentrancy: 9,
    integer_overflow: 7,
    dangerous_delegatecall: 10,
    delegatecall: 10,
    timestamp_dependency: 5
  };

  const radarData = useMemo(
    () => [
      { subject: "Reentrancy", score: baseSeverityMap.reentrancy * confidence },
      { subject: "Overflow", score: baseSeverityMap.integer_overflow * confidence },
      { subject: "Delegatecall", score: baseSeverityMap.delegatecall * confidence },
      { subject: "Timestamp", score: baseSeverityMap.timestamp_dependency * confidence }
    ],
    [confidence]
  );

  const reportSummary = useMemo(
    () =>
      `Risk Level: ${riskData.risk_level}\nSeverity Score: ${riskData.severity_score.toFixed(2)}\nAttack Probability: ${(riskData.attack_probability * 100).toFixed(2)}%\nEstimated Financial Loss: $${riskData.financial_loss_usd.toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
    [riskData]
  );

  const handleDownload = () => {
    const payload = {
      generated_at: new Date().toISOString(),
      vulnerability_type: vulnerabilityType,
      confidence,
      contract_length: contractCode.length,
      ...riskData
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "risk_report.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySummary = async () => {
    await navigator.clipboard.writeText(reportSummary);
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{
        hidden: { opacity: 0 },
        show: {
          opacity: 1,
          transition: {
            staggerChildren: 0.12
          }
        }
      }}
      className="space-y-6"
    >
      <motion.section variants={itemVariants} className="card p-5 md:p-6">
        <div className="flex flex-col lg:flex-row gap-6 items-center justify-between">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold mb-3">Risk Prediction Report</h2>
            <span className="badge text-base" style={{ backgroundColor: `${riskColor}22`, color: riskColor, borderColor: riskColor }}>
              {riskData.risk_level}
            </span>
          </div>

          <div className="w-full max-w-[260px] h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                innerRadius="55%"
                outerRadius="95%"
                data={[{ name: "severity", value: Math.min(riskData.severity_score * 10, 100), fill: riskColor }]}
                startAngle={90}
                endAngle={-270}
              >
                <RadialBar background clockWise dataKey="value" />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>

          <div className="text-right">
            <p className="text-sm text-slate-400 mb-1">Attack Probability</p>
            <p className="text-4xl font-bold" style={{ color: riskColor }}>
              {probabilityAnimated.toFixed(1)}%
            </p>
            <p className="text-sm text-slate-300 mt-2">Severity Score: {riskData.severity_score.toFixed(2)}</p>
          </div>
        </div>
      </motion.section>

      <motion.section variants={itemVariants} className="card p-5 md:p-6">
        <h3 className="text-2xl font-semibold mb-4">Financial Loss Estimation</h3>
        <p className="text-4xl md:text-5xl font-bold text-red-400 mb-5">${lossAnimated.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>

        <div className="w-full h-[290px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData}>
              <defs>
                <linearGradient id="lossGradient" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#ef4444" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip contentStyle={{ backgroundColor: "#111827", border: "1px solid #1f2937" }} />
              <Bar dataKey="value" fill="url(#lossGradient)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.section>

      <motion.section variants={itemVariants} className="card p-5 md:p-6">
        <h3 className="text-2xl font-semibold mb-4">Risk Breakdown</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="metric-card">
            <ShieldAlert size={18} className="mb-2 text-orange-400" />
            <p className="metric-title">Base Severity Weight</p>
            <p className="metric-value">{riskData.breakdown.base_severity.toFixed(2)}</p>
          </div>
          <div className="metric-card">
            <BarChart3 size={18} className="mb-2 text-blue-400" />
            <p className="metric-title">Confidence Weight</p>
            <p className="metric-value">{riskData.breakdown.confidence_weight.toFixed(2)}</p>
          </div>
          <div className="metric-card">
            <AlertTriangle size={18} className="mb-2 text-red-400" />
            <p className="metric-title">Historical Loss Avg</p>
            <p className="metric-value">${riskData.breakdown.historical_loss_avg.toLocaleString()}</p>
          </div>
          <div className="metric-card">
            <ShieldAlert size={18} className="mb-2 text-green-400" />
            <p className="metric-title">Attack Probability</p>
            <p className="metric-value">{(riskData.attack_probability * 100).toFixed(2)}%</p>
          </div>
        </div>
      </motion.section>

      <motion.section variants={itemVariants} className="card p-5 md:p-6">
        <h3 className="text-2xl font-semibold mb-4">Vulnerability Comparison Radar</h3>
        <div className="w-full h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData}>
              <PolarGrid stroke="#1f2937" />
              <PolarAngleAxis dataKey="subject" stroke="#9ca3af" />
              <Radar dataKey="score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.35} />
              <Tooltip contentStyle={{ backgroundColor: "#111827", border: "1px solid #1f2937" }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </motion.section>

      <motion.div variants={itemVariants}>
        <HistoryCharts
          history={history || []}
          title="Portfolio Snapshot"
          description="Bar and pie charts from your recent risk predictions in this session."
        />
      </motion.div>

      <motion.section variants={itemVariants} className="card p-5 md:p-6">
        <h3 className="text-2xl font-semibold mb-3">Explanation</h3>
        <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/5 text-slate-200 flex gap-3">
          <AlertTriangle className="mt-1 text-amber-400" size={20} />
          <p>{riskData.explanation}</p>
        </div>
      </motion.section>

      <motion.section variants={itemVariants} className="card p-5 md:p-6">
        <h3 className="text-2xl font-semibold mb-4">Actions</h3>
        <div className="flex flex-col md:flex-row gap-3">
          <button type="button" className="btn-secondary" onClick={handleDownload}>
            <Download size={16} className="inline mr-2" />
            Download Report
          </button>
          <button type="button" className="btn-secondary" onClick={onAnalyzeAnother}>
            Analyse Another Contract
          </button>
          <button type="button" className="btn-secondary" onClick={handleCopySummary}>
            Copy Report Summary
          </button>
        </div>
      </motion.section>
    </motion.div>
  );
}

export default RiskReport;
