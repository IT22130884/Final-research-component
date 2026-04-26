// Component 3 - Patch Recommendation & Risk Prediction
// Author: Ramin
// Part of: Smart Contract Vulnerability Analysis System

import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "./pages/HomePage";
import AnalysisPage from "./pages/AnalysisPage";
import RiskPage from "./pages/RiskPage";

/**
 * Root app router.
 * @returns {JSX.Element}
 */
function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/analyze" element={<AnalysisPage />} />
      <Route path="/risk" element={<RiskPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
