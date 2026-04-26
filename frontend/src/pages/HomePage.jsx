// Component 3 - Patch Recommendation & Risk Prediction
// Author: Ramin
// Part of: Smart Contract Vulnerability Analysis System

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Brain, ChartNoAxesCombined, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";
import HistoryCharts from "../components/HistoryCharts";
import useBackendHealth from "../hooks/useBackendHealth";
import { getRiskHistory } from "../services/riskHistory";

const FEATURES = [
  {
    title: "Patch Recommendation",
    icon: Shield,
    description: "Rule-based remediation templates mapped to high-impact smart contract weaknesses."
  },
  {
    title: "ML Risk Prediction",
    icon: Brain,
    description: "Random Forest estimation for exploit likelihood and severity-driven risk categories."
  },
  {
    title: "Financial Loss Estimation",
    icon: ChartNoAxesCombined,
    description: "Actionable USD loss predictions benchmarked against historical vulnerability classes."
  }
];

/**
 * Landing page for component 3.
 * @returns {JSX.Element}
 */
function HomePage() {
  const navigate = useNavigate();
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

  return (
    <main className="home-hero min-h-screen">
      <div className="particle-layer" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, index) => (
          <span
            key={index}
            className="particle"
            style={{
              animationDelay: `${index * 0.25}s`,
              left: `${5 + ((index * 91) % 90)}%`,
              animationDuration: `${7 + (index % 5)}s`
            }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-14 md:py-24">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="text-center mb-12 md:mb-16"
        >
          <div className="mb-4">
            {healthStatus === "checking" ? <span className="badge">Backend: Checking</span> : null}
            {healthStatus === "connected" ? (
              <span className="badge badge-success">Backend: Connected</span>
            ) : null}
            {healthStatus === "disconnected" ? (
              <span className="badge badge-danger">Backend: Disconnected</span>
            ) : null}
          </div>
          <h1 className="hero-title">Smart Contract Risk Analyzer</h1>
          <p className="hero-subtitle">
            AI-Powered Patch Recommendation &amp; Financial Risk Prediction
          </p>
          <button type="button" className="btn-primary mt-7" onClick={() => navigate("/analyze")}>
            Get Started
          </button>
        </motion.section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
          {FEATURES.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.title}
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 + idx * 0.15 }}
                className="card p-6"
              >
                <Icon size={30} className="text-blue-400 mb-3" />
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-slate-300 text-sm md:text-base">{feature.description}</p>
              </motion.article>
            );
          })}
        </section>

        <div className="mt-8 md:mt-10">
          <HistoryCharts
            history={history}
            title="Recent Risk Activity"
            description="Bar and pie summaries of recent prediction history in this session."
          />
        </div>
      </div>
    </main>
  );
}

export default HomePage;
