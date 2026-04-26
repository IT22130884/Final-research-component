const STORAGE_KEY = "component3_risk_history_v1";
const MAX_ENTRIES = 40;

function safeNumber(value, fallback = 0) {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
}

/**
 * Load persisted risk history from session storage.
 * @returns {Array<object>}
 */
export function getRiskHistory() {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Save a new risk snapshot and return updated history.
 * @param {object} entry Risk entry.
 * @returns {Array<object>}
 */
export function addRiskHistoryEntry(entry) {
  const history = getRiskHistory();
  const normalized = {
    timestamp: entry.timestamp || new Date().toISOString(),
    vulnerabilityType: entry.vulnerabilityType || "unknown",
    riskLevel: entry.riskLevel || "UNKNOWN",
    lossUsd: safeNumber(entry.lossUsd),
    attackProbability: safeNumber(entry.attackProbability),
    severityScore: safeNumber(entry.severityScore),
    confidence: safeNumber(entry.confidence)
  };

  const updated = [normalized, ...history].slice(0, MAX_ENTRIES);
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

/**
 * Count risk entries by vulnerability type for bar chart usage.
 * @param {Array<object>} history Risk history list.
 * @returns {Array<{name: string, value: number}>}
 */
export function getVulnerabilityFrequency(history) {
  const labels = {
    reentrancy: "Reentrancy",
    integer_overflow: "Integer Overflow",
    dangerous_delegatecall: "Delegatecall",
    delegatecall: "Delegatecall",
    timestamp_dependency: "Timestamp"
  };

  const counts = history.reduce((acc, item) => {
    const key = labels[item.vulnerabilityType] || item.vulnerabilityType || "Unknown";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}

/**
 * Count risk entries by risk level for pie chart usage.
 * @param {Array<object>} history Risk history list.
 * @returns {Array<{name: string, value: number}>}
 */
export function getRiskLevelDistribution(history) {
  const counts = history.reduce((acc, item) => {
    const key = item.riskLevel || "UNKNOWN";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}
