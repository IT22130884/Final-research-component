// Component 3 - Patch Recommendation & Risk Prediction
// Author: Ramin
// Part of: Smart Contract Vulnerability Analysis System

import axios from "axios";

export const API_BASE_URL = "http://localhost:8000";
export const API_TIMEOUT_MS = 15000;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS
});

function parseApiError(error, fallbackMessage) {
  return error?.response?.data?.detail || fallbackMessage;
}

/**
 * Request patch recommendation from backend.
 * @param {string} contractCode Solidity contract text.
 * @param {string} vulnerabilityType Vulnerability type from detector.
 * @returns {Promise<object>} Patch response payload.
 */
export async function analyzePatch(contractCode, vulnerabilityType) {
  try {
    const response = await api.post("/api/patch", {
      contract_code: contractCode,
      vulnerability_type: vulnerabilityType
    });
    return response.data;
  } catch (error) {
    const detail = parseApiError(
      error,
      "Unable to generate patch recommendation. Ensure backend is running at http://localhost:8000."
    );
    throw new Error(detail);
  }
}

/**
 * Request financial risk prediction from backend.
 * @param {string} contractCode Solidity contract text.
 * @param {string} vulnerabilityType Vulnerability type from detector.
 * @param {number} confidence Confidence score in range [0, 1].
 * @returns {Promise<object>} Risk prediction payload.
 */
export async function predictRisk(contractCode, vulnerabilityType, confidence) {
  try {
    const response = await api.post("/api/risk", {
      contract_code: contractCode,
      vulnerability_type: vulnerabilityType,
      confidence
    });
    return response.data;
  } catch (error) {
    const detail = parseApiError(
      error,
      "Unable to predict financial risk. Ensure backend is running at http://localhost:8000."
    );
    throw new Error(detail);
  }
}

export async function getHealth() {
  try {
    const response = await api.get("/api/health");
    return response.data;
  } catch (error) {
    const detail = parseApiError(
      error,
      "Unable to reach backend health endpoint. Ensure backend is running at http://localhost:8000."
    );
    throw new Error(detail);
  }
}

export default api;
