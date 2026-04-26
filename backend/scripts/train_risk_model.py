# Component 3 - Patch Recommendation & Risk Prediction
# Author: Ramin
# Part of: Smart Contract Vulnerability Analysis System

"""Standalone training script for the Random Forest risk model."""

from __future__ import annotations

from pathlib import Path
from typing import Dict, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split


HISTORICAL_LOSS_AVG: Dict[str, float] = {
    "reentrancy": 4_500_000.0,
    "integer_overflow": 1_200_000.0,
    "delegatecall": 30_000_000.0,
    "timestamp_dependency": 150_000.0,
}

FEATURE_COLUMNS = [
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


def generate_synthetic_data(sample_count: int = 500, seed: int = 42) -> pd.DataFrame:
    """Generate synthetic training data aligned with real-world hack magnitudes.

    Args:
        sample_count: Number of samples to generate.
        seed: Random seed for reproducibility.

    Returns:
        A DataFrame with engineered features and financial loss target.
    """
    rng = np.random.default_rng(seed)
    vulnerabilities = list(HISTORICAL_LOSS_AVG.keys())

    rows = []
    for _ in range(sample_count):
        vuln = rng.choice(vulnerabilities, p=[0.30, 0.28, 0.20, 0.22])
        confidence = float(np.clip(rng.beta(3.2, 1.8), 0.05, 1.0))

        contract_length = int(np.clip(rng.normal(2200, 900), 300, 8000))
        has_external_calls = int(rng.random() < (0.85 if vuln in {"reentrancy", "delegatecall"} else 0.35))
        has_state_mutations = int(rng.random() < 0.78)
        function_count = int(np.clip(rng.poisson(6) + 1, 1, 35))

        base_loss = HISTORICAL_LOSS_AVG[vuln]
        noise = rng.normal(1.0, 0.35)
        confidence_factor = 0.55 + 0.9 * confidence
        complexity_factor = 0.75 + (contract_length / 8000.0) + (function_count / 50.0)
        external_call_factor = 1.18 if has_external_calls else 0.88
        mutation_factor = 1.10 if has_state_mutations else 0.92

        financial_loss_usd = max(
            25_000.0,
            base_loss * noise * confidence_factor * complexity_factor * external_call_factor * mutation_factor,
        )

        rows.append(
            {
                "vulnerability_type": vuln,
                "confidence": confidence,
                "contract_length": contract_length,
                "has_external_calls": has_external_calls,
                "has_state_mutations": has_state_mutations,
                "function_count": function_count,
                "financial_loss_usd": float(financial_loss_usd),
            }
        )

    return pd.DataFrame(rows)


def build_feature_matrix(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series]:
    """Convert raw synthetic data into model-ready features and target arrays."""
    features = pd.DataFrame()
    features["vuln_reentrancy"] = (df["vulnerability_type"] == "reentrancy").astype(float)
    features["vuln_integer_overflow"] = (df["vulnerability_type"] == "integer_overflow").astype(float)
    features["vuln_delegatecall"] = (df["vulnerability_type"] == "delegatecall").astype(float)
    features["vuln_timestamp_dependency"] = (df["vulnerability_type"] == "timestamp_dependency").astype(float)
    features["confidence"] = df["confidence"].astype(float)
    features["contract_length"] = df["contract_length"].astype(float)
    features["has_external_calls"] = df["has_external_calls"].astype(float)
    features["has_state_mutations"] = df["has_state_mutations"].astype(float)
    features["function_count"] = df["function_count"].astype(float)

    target = df["financial_loss_usd"].astype(float)
    return features[FEATURE_COLUMNS], target


def train_and_save_model() -> None:
    """Train model from existing dataset when available, else generate synthetic data."""
    backend_root = Path(__file__).resolve().parent.parent
    data_path = backend_root / "data" / "risk_training_data.csv"
    model_path = backend_root / "models" / "risk_model.pkl"

    data_path.parent.mkdir(parents=True, exist_ok=True)
    model_path.parent.mkdir(parents=True, exist_ok=True)

    if data_path.exists():
        df = pd.read_csv(data_path, comment="#")
        data_source = "existing dataset"
    else:
        df = generate_synthetic_data(sample_count=500, seed=42)
        df.to_csv(data_path, index=False)
        data_source = "generated synthetic dataset"

    x, y = build_feature_matrix(df)
    x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=0.2, random_state=42)

    model = RandomForestRegressor(
        n_estimators=300,
        max_depth=14,
        min_samples_split=4,
        min_samples_leaf=2,
        random_state=42,
    )
    model.fit(x_train, y_train)

    predictions = model.predict(x_test)
    r2 = r2_score(y_test, predictions)
    mae = mean_absolute_error(y_test, predictions)

    feature_importances = dict(zip(FEATURE_COLUMNS, model.feature_importances_))

    joblib.dump(
        {
            "model": model,
            "feature_columns": FEATURE_COLUMNS,
            "metrics": {"r2": r2, "mae": mae},
            "feature_importances": feature_importances,
        },
        model_path,
    )

    print("=" * 70)
    print("Component 3 Risk Model Training Summary")
    print("=" * 70)
    print(f"Samples used: {len(df)} ({data_source})")
    print(f"Model: RandomForestRegressor (n_estimators=300)")
    print(f"Accuracy (R^2): {r2:.4f}")
    print(f"MAE (USD): ${mae:,.2f}")
    print("Feature importances:")
    for feature, importance in sorted(feature_importances.items(), key=lambda item: item[1], reverse=True):
        print(f"  - {feature}: {importance:.4f}")
    print(f"Training data saved: {data_path}")
    print(f"Model saved: {model_path}")


if __name__ == "__main__":
    train_and_save_model()
