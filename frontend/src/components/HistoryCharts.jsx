import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { getRiskLevelDistribution, getVulnerabilityFrequency } from "../services/riskHistory";

const PIE_COLORS = ["#ef4444", "#f59e0b", "#fbbf24", "#10b981", "#3b82f6", "#8b5cf6"];

/**
 * Shared chart section for risk history visual summaries.
 * @param {object} props Component props.
 * @param {Array<object>} props.history Risk history entries.
 * @param {string} props.title Section title.
 * @param {string} props.description Section subtitle.
 * @returns {JSX.Element}
 */
function HistoryCharts({ history, title, description }) {
  const vulnData = useMemo(() => getVulnerabilityFrequency(history), [history]);
  const levelData = useMemo(() => getRiskLevelDistribution(history), [history]);

  if (!history.length) {
    return (
      <section className="card p-5 md:p-6">
        <h3 className="text-2xl font-semibold mb-2">{title}</h3>
        <p className="text-slate-300 mb-0">{description}</p>
        <p className="text-sm text-slate-400 mt-3">
          No risk history yet. Run an analysis and generate a risk report to populate charts.
        </p>
      </section>
    );
  }

  return (
    <section className="card p-5 md:p-6 space-y-4">
      <div>
        <h3 className="text-2xl font-semibold mb-1">{title}</h3>
        <p className="text-slate-300 text-sm md:text-base">{description}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="h-[280px] md:h-[320px]">
          <p className="text-sm text-slate-400 mb-2">Vulnerability Frequency</p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={vulnData}>
              <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" />
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" allowDecimals={false} />
              <Tooltip contentStyle={{ backgroundColor: "#111827", border: "1px solid #1f2937" }} />
              <Bar dataKey="value" fill="#3b82f6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="h-[280px] md:h-[320px]">
          <p className="text-sm text-slate-400 mb-2">Risk Level Distribution</p>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={levelData} dataKey="value" nameKey="name" outerRadius={110} innerRadius={50}>
                {levelData.map((entry, idx) => (
                  <Cell key={`${entry.name}-${idx}`} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: "#111827", border: "1px solid #1f2937" }} />
            </PieChart>
          </ResponsiveContainer>

          <div className="flex flex-wrap gap-2 pt-1">
            {levelData.map((item, idx) => (
              <span key={item.name} className="badge" style={{ backgroundColor: `${PIE_COLORS[idx % PIE_COLORS.length]}26` }}>
                {item.name}: {item.value}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HistoryCharts;
