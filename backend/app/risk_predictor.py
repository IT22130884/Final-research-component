# Component 3 - Patch Recommendation & Risk Prediction
# Author: Ramin
# Part of: Smart Contract Vulnerability Analysis System

"""Random Forest-based risk prediction service."""

from __future__ import annotations

from pathlib import Path
from typing import Dict

import numpy as np

from app.explainer import Explainer
from app.risk_model import RiskModel


class RiskPredictor:
    """Predict financial risk and classify severity from contract and detector signals."""

    BASE_PROBABILITY = {
        "reentrancy": 0.85,
        "integer_overflow": 0.70,
        "delegatecall": 0.90,
        "timestamp_dependency": 0.55,
    }

    BASE_SEVERITY_WEIGHT = {
        "reentrancy": 9.0,
        "integer_overflow": 7.0,
        "delegatecall": 10.0,
        "timestamp_dependency": 5.0,
    }

    HISTORICAL_LOSS_AVG = {
        "reentrancy": 4_500_000.0,
        "integer_overflow": 1_200_000.0,
        "delegatecall": 30_000_000.0,
        "timestamp_dependency": 150_000.0,
    }

    def __init__(self) -> None:
        """Initialize the predictor and load a persisted model bundle."""
        self.model_path = Path(__file__).resolve().parent.parent / "models" / "risk_model.pkl"
        self.risk_model = RiskModel(self.model_path)
        self.explainer = Explainer()
        self.model, self.feature_columns = self.risk_model.load_or_bootstrap_model()

    def predict_risk(self, contract_code: str, vulnerability_type: str, confidence: float) -> Dict[str, object]:
        """Predict loss, probability, and risk level for a vulnerability finding.

        Args:
            contract_code: Solidity source code input.
            vulnerability_type: Vulnerability from upstream detector.
            confidence: Detector confidence score between 0 and 1.

        Returns:
            A structured risk report with metrics and explanatory breakdown.
        """
        normalized = self.risk_model.normalize_vulnerability(vulnerability_type)
        confidence = float(np.clip(confidence, 0.0, 1.0))

        features = self.risk_model.extract_features(contract_code, normalized, confidence)
        row = self.risk_model.to_feature_frame(features, self.feature_columns)
        financial_loss_usd = float(max(0.0, self.model.predict(row)[0]))

        base_probability = self.BASE_PROBABILITY.get(normalized, 0.50)
        attack_probability = float(np.clip(base_probability * confidence, 0.0, 1.0))

        base_severity = self.BASE_SEVERITY_WEIGHT.get(normalized, 4.0)
        severity_score = float(base_severity * confidence)
        risk_level = self._risk_level_from_score(severity_score)

        explanation = self.explainer.build_risk_explanation(
            vulnerability_type=normalized,
            risk_level=risk_level,
            estimated_loss=financial_loss_usd,
            attack_probability=attack_probability,
            severity_score=severity_score,
        )

        return {
            "financial_loss_usd": financial_loss_usd,
            "attack_probability": attack_probability,
            "risk_level": risk_level,
            "severity_score": severity_score,
            "explanation": explanation,
            "breakdown": {
                "base_severity": base_severity,
                "confidence_weight": confidence,
                "historical_loss_avg": self.HISTORICAL_LOSS_AVG.get(normalized, 0.0),
            },
        }

    def _risk_level_from_score(self, severity_score: float) -> str:
        """Map severity score to configured risk thresholds."""
        if severity_score >= 7.5:
            return "CRITICAL"
        if severity_score >= 5.5:
            return "HIGH"
        if severity_score >= 3.5:
            return "MEDIUM"
        return "LOW"

