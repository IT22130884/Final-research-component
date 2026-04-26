// Component 3 - Patch Recommendation & Risk Prediction
// Author: Ramin
// Part of: Smart Contract Vulnerability Analysis System

import React, { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomDark } from "react-syntax-highlighter/dist/esm/styles/prism";

const REFERENCE_LINKS = {
  "SWC-107": "https://swcregistry.io/docs/SWC-107",
  "SWC-101": "https://swcregistry.io/docs/SWC-101",
  "SWC-112": "https://swcregistry.io/docs/SWC-112",
  "SWC-116": "https://swcregistry.io/docs/SWC-116",
  "OpenZeppelin ReentrancyGuard docs": "https://docs.openzeppelin.com/contracts/4.x/api/security#ReentrancyGuard",
  "OpenZeppelin SafeMath docs": "https://docs.openzeppelin.com/contracts/3.x/api/math",
  "OpenZeppelin Proxy docs": "https://docs.openzeppelin.com/contracts/4.x/api/proxy"
};

/**
 * Show recommended patch and controls for follow-up actions.
 * @param {object} props Component props.
 * @param {string} props.patchedCode Recommended patched code.
 * @param {string} props.explanation Explanation from backend.
 * @param {string[]} props.references References list.
 * @param {() => void} props.onPredictRisk Navigate to risk prediction page.
 * @returns {JSX.Element}
 */
function PatchViewer({ patchedCode, explanation, references, onPredictRisk }) {
  const [copyLabel, setCopyLabel] = useState("Copy Patch");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(patchedCode);
      setCopyLabel("Copied");
      setTimeout(() => setCopyLabel("Copy Patch"), 1400);
    } catch (_) {
      setCopyLabel("Copy Failed");
      setTimeout(() => setCopyLabel("Copy Patch"), 1400);
    }
  };

  return (
    <div className="card p-5 md:p-6 border-l-4 border-emerald-500">
      <h3 className="text-xl md:text-2xl font-semibold text-emerald-400 mb-4">✅ Recommended Patch</h3>
      <SyntaxHighlighter
        language="solidity"
        style={atomDark}
        customStyle={{
          borderRadius: "12px",
          border: "1px solid var(--border)",
          background: "#101726",
          maxHeight: "420px"
        }}
        wrapLongLines
      >
        {patchedCode}
      </SyntaxHighlighter>

      <div className="mt-4 p-4 rounded-xl border border-slate-700 bg-slate-900/70">
        <h4 className="font-semibold text-slate-100 mb-2">Patch Explanation</h4>
        <p className="text-sm md:text-base text-slate-300 whitespace-pre-wrap">{explanation}</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        {references?.map((reference) => (
          <a
            key={reference}
            className="badge badge-neutral"
            href={REFERENCE_LINKS[reference] || "https://swcregistry.io"}
            target="_blank"
            rel="noreferrer"
          >
            {reference}
          </a>
        ))}
      </div>

      <div className="mt-6 flex flex-col md:flex-row gap-3">
        <button type="button" className="btn-secondary" onClick={handleCopy}>
          {copyLabel}
        </button>
        <button type="button" className="btn-primary" onClick={onPredictRisk}>
          Predict Financial Risk →
        </button>
      </div>
    </div>
  );
}

export default PatchViewer;
