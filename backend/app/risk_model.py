# Component 3 - Patch Recommendation & Risk Prediction
# Author: Ramin
# Part of: Smart Contract Vulnerability Analysis System

"""Shared ML model utilities for risk training and inference."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Dict, List, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor


class RiskModel:
    """Encapsulate feature engineering and model loading for risk estimation."""

    FEATURE_COLUMNS: List[str] = [
        "vuln_reentrancy",
        "vuln_integer_overflow",
        "vuln_delegatecall",
        "vuln_timestamp_dependency",
        "confidence",
        "contract_length",
        "has_external_calls",
        "has_state_mutations",
        "function_count",
    ]

    def __init__(self, model_path: Path) -> None:
        """Initialize model helper with a path to the persisted model bundle.

        Args:
            model_path: Absolute or relative path to risk_model.pkl.
        """
        self.model_path = model_path

    def load_or_bootstrap_model(self) -> Tuple[RandomForestRegressor, List[str]]:
        """Load a persisted model bundle or bootstrap a fallback model.

        Returns:
            A tuple of (trained model, feature column list).
        """
        if self.model_path.exists():
            bundle = joblib.load(self.model_path)
            model = bundle.get("model")
            feature_columns = bundle.get("feature_columns", self.FEATURE_COLUMNS)
            return model, feature_columns

        self.model_path.parent.mkdir(parents=True, exist_ok=True)
        fallback_model = self._create_fallback_model()
        joblib.dump({"model": fallback_model, "feature_columns": self.FEATURE_COLUMNS}, self.model_path)
        return fallback_model, self.FEATURE_COLUMNS

    def normalize_vulnerability(self, vulnerability_type: str) -> str:
        """Map incoming vulnerability names to canonical internal labels.

        Args:
            vulnerability_type: Raw vulnerability type from API request.

        Returns:
            Canonical vulnerability label.
        """
        value = (vulnerability_type or "").strip().lower()
        if value in {"dangerous_delegatecall", "delegatecall"}:
            return "delegatecall"
        return value

    def extract_features(self, contract_code: str, vulnerability_type: str, confidence: float) -> Dict[str, float]:
        """Extract inference features from source code and metadata.

        Args:
            contract_code: Solidity source code.
            vulnerability_type: Canonical vulnerability type.
            confidence: Confidence score in range [0, 1].

        Returns:
            Dictionary keyed by feature names expected by the trained model.
        """
        safe_code = contract_code or ""
        confidence = float(np.clip(confidence, 0.0, 1.0))

        contract_length = len(safe_code)
        has_external_calls = int(bool(re.search(r"\.call\{|transfer\(|send\(", safe_code)))
        has_state_mutations = int(bool(re.search(r"[A-Za-z0-9_\[\]\.]+\s*(\+=|-=|=)\s*[^=]", safe_code)))
        function_count = len(re.findall(r"\bfunction\b", safe_code))

        return {
            "vuln_reentrancy": 1.0 if vulnerability_type == "reentrancy" else 0.0,
            "vuln_integer_overflow": 1.0 if vulnerability_type == "integer_overflow" else 0.0,
            "vuln_delegatecall": 1.0 if vulnerability_type == "delegatecall" else 0.0,
            "vuln_timestamp_dependency": 1.0 if vulnerability_type == "timestamp_dependency" else 0.0,
            "confidence": confidence,
            "contract_length": float(contract_length),
            "has_external_calls": float(has_external_calls),
            "has_state_mutations": float(has_state_mutations),
            "function_count": float(function_count),
        }

    def to_feature_frame(self, features: Dict[str, float], feature_columns: List[str]) -> pd.DataFrame:
        """Convert a feature dictionary into a one-row DataFrame.

        Args:
            features: Feature dictionary extracted from input contract.
            feature_columns: Model feature order.

        Returns:
            One-row pandas DataFrame ready for model inference.
        """
        return pd.DataFrame([features], columns=feature_columns)

    def _create_fallback_model(self) -> RandomForestRegressor:
        """Create and fit a minimal fallback model when no artifact is available.

        Returns:
            A fitted RandomForestRegressor.
        """
        fallback_model = RandomForestRegressor(n_estimators=150, random_state=42)
        synthetic_x = pd.DataFrame(
            [
                [1, 0, 0, 0, 0.9, 2400, 1, 1, 8],
                [0, 1, 0, 0, 0.8, 1800, 0, 1, 6],
                [0, 0, 1, 0, 0.95, 3000, 1, 1, 9],
                [0, 0, 0, 1, 0.6, 1200, 0, 1, 4],
            ],
            columns=self.FEATURE_COLUMNS,
        )
        synthetic_y = np.array([4_500_000, 1_200_000, 30_000_000, 150_000], dtype=float)
        fallback_model.fit(synthetic_x, synthetic_y)
        return fallback_model
