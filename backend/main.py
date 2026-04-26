# Component 3 - Patch Recommendation & Risk Prediction
# Author: Ramin
# Part of: Smart Contract Vulnerability Analysis System

"""FastAPI entrypoint for patch recommendation and risk prediction APIs."""

from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.patch_engine import PatchEngine
from app.risk_predictor import RiskPredictor


class PatchRequest(BaseModel):
    """Request model for patch recommendation endpoint."""

    contract_code: str
    vulnerability_type: str


class RiskRequest(BaseModel):
    """Request model for risk prediction endpoint."""

    contract_code: str
    vulnerability_type: str
    confidence: float = Field(ge=0.0, le=1.0)


app = FastAPI(title="Component 3 - Patch Recommendation & Risk Prediction")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

patch_engine = PatchEngine()
risk_predictor = RiskPredictor()


@app.get("/api/health")
def health_check():
    """Return backend health status."""
    return {"status": "ok"}


@app.post("/api/patch")
def recommend_patch(payload: PatchRequest):
    """Generate rule-based patch recommendations from contract code and vulnerability label."""
    try:
        patch_result = patch_engine.recommend_patch(payload.contract_code, payload.vulnerability_type)

        original_snippet = patch_result.get("original_snippet", "")
        patched_snippet = patch_result.get("patched_snippet", "")

        if original_snippet and original_snippet in payload.contract_code:
            patched_code = payload.contract_code.replace(original_snippet, patched_snippet, 1)
        else:
            patched_code = (
                payload.contract_code
                + "\n\n// ---- Recommended Patch Pattern ----\n"
                + patched_snippet
            )

        return {
            "original_code": payload.contract_code,
            "patched_code": patched_code,
            "explanation": patch_result.get("explanation", ""),
            "details": patch_result,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Patch generation failed: {exc}") from exc


@app.post("/api/risk")
def predict_risk(payload: RiskRequest):
    """Predict financial impact and risk classification using ML + risk heuristics."""
    try:
        return risk_predictor.predict_risk(
            contract_code=payload.contract_code,
            vulnerability_type=payload.vulnerability_type,
            confidence=payload.confidence,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Risk prediction failed: {exc}") from exc
