<!-- Component 3 - Patch Recommendation & Risk Prediction -->
<!-- Author: Ramin -->
<!-- Part of: Smart Contract Vulnerability Analysis System -->

# Component 3 - Patch Recommendation & Risk Prediction

## Project Overview
Component 3 is the remediation and financial impact intelligence layer of the Smart Contract Vulnerability Analysis System. It receives vulnerable contract findings from an upstream detector, generates patch recommendations using secure coding templates, and predicts potential exploit-related financial loss using a Random Forest Regressor.

Core capabilities:
- Rule-based patch recommendation for high-risk Solidity vulnerability classes
- Financial loss prediction using synthetic training data grounded in real-world incidents
- Risk classification (CRITICAL/HIGH/MEDIUM/LOW) and explainable breakdown outputs
- Full React dashboard with upload, patch review, and risk report visualizations

## System Architecture (ASCII)
```text
+-------------------------+        +--------------------------------+
| Sithum's Component      |        | Component 3 Backend (FastAPI)  |
| Vulnerability Detector  | -----> | /api/patch  -> PatchEngine     |
| (type + confidence)     |        | /api/risk   -> RiskPredictor   |
+-------------------------+        +----------------+---------------+
                                                     |
                                                     v
                                      +-------------------------------+
                                      | ML Model (RandomForest)       |
                                      | backend/models/risk_model.pkl |
                                      +-------------------------------+
                                                     |
                                                     v
+---------------------------+        +--------------------------------+
| Component 3 Frontend      | <----> | FastAPI JSON Responses         |
| React + Tailwind + Charts |        | patch + risk + explanations    |
+---------------------------+        +----------------+---------------+
                                                     |
                                                     v
                                      +-------------------------------+
                                      | Dulan's Downstream Component  |
                                      | Receives patched code + risk  |
                                      +-------------------------------+
```

## Folder Structure
```text
Desktop/
└── Component3_Ramin/
    ├── backend/
    │   ├── app/
    │   ├── models/
    │   ├── scripts/
    │   ├── data/
    │   ├── main.py
    │   └── requirements.txt
    ├── frontend/
    │   ├── public/
    │   ├── src/
    │   ├── package.json
    │   └── tailwind.config.js
    ├── README.md
    └── start_all.bat
```

## How To Run
1. Open Command Prompt on Windows.
2. Navigate to the project root:
   ```bash
   cd Desktop\Component3_Ramin
   ```
3. Run:
   ```bash
   start_all.bat
   ```

What `start_all.bat` does:
- Backend terminal:
  - `cd backend`
  - `pip install -r requirements.txt`
  - `python scripts/train_risk_model.py`
  - `uvicorn main:app --reload --port 8000`
- Frontend terminal:
  - `cd frontend`
  - `npm install`
  - `npm start`

## API Documentation
Base URL: `http://localhost:8000`

### Health Check
- Method: `GET`
- Endpoint: `/api/health`

Response:
```json
{
  "status": "ok"
}
```

### Patch Recommendation
- Method: `POST`
- Endpoint: `/api/patch`

Request:
```json
{
  "contract_code": "function withdraw(uint amount) external { ... }",
  "vulnerability_type": "reentrancy"
}
```

Response:
```json
{
  "original_code": "...",
  "patched_code": "...",
  "explanation": "Detected an external value transfer pattern...",
  "details": {
    "vulnerability_type": "reentrancy",
    "original_snippet": "...",
    "patched_snippet": "...",
    "explanation": "...",
    "references": ["SWC-107", "OpenZeppelin ReentrancyGuard docs"]
  }
}
```

### Risk Prediction
- Method: `POST`
- Endpoint: `/api/risk`

Request:
```json
{
  "contract_code": "function withdraw(uint amount) external { ... }",
  "vulnerability_type": "reentrancy",
  "confidence": 0.91
}
```

Response:
```json
{
  "financial_loss_usd": 4922301.12,
  "attack_probability": 0.7735,
  "risk_level": "CRITICAL",
  "severity_score": 8.19,
  "explanation": "The contract appears exposed to reentrancy...",
  "breakdown": {
    "base_severity": 9.0,
    "confidence_weight": 0.91,
    "historical_loss_avg": 4500000.0
  }
}
```

## ML Model Features
The Random Forest model uses these inputs:

| Feature | Type | Description |
|---|---|---|
| vulnerability_type | One-hot encoded | `reentrancy`, `integer_overflow`, `delegatecall`, `timestamp_dependency` |
| confidence | float (0-1) | Detector confidence from previous component |
| contract_length | int | Number of characters in the contract source |
| has_external_calls | bool/int | Heuristic flag for `.call`, `transfer`, `send` usage |
| has_state_mutations | bool/int | Heuristic flag for assignment/mutation patterns |
| function_count | int | Count of `function` declarations |

Training notes:
- 500 synthetic samples generated with realistic variance
- Historical loss anchors:
  - Reentrancy: $4,500,000
  - Integer Overflow: $1,200,000
  - Delegatecall: $30,000,000
  - Timestamp Dependency: $150,000
- Model artifact saved as `backend/models/risk_model.pkl`

## Tech Stack
| Layer | Technology |
|---|---|
| Backend API | FastAPI, Uvicorn |
| ML / Data | scikit-learn, numpy, pandas, joblib |
| Frontend | React 18, React Router v6, Tailwind CSS |
| UI Animation | Framer Motion |
| Charts | Recharts |
| API Client | Axios |
| Code Display | react-syntax-highlighter |
| Upload | react-dropzone |
| Icons | lucide-react |

## Integration Instructions
### Input from Sithum's Component
Expected payload into Component 3:
- `contract_code` (full Solidity source)
- `vulnerability_type` (detected class)
- `confidence` (detection confidence)

Integration pattern:
- Sithum's service can call `POST /api/patch` first for remediation output.
- Then call `POST /api/risk` with the same code + confidence for risk quantification.

### Output to Dulan's Component
Component 3 provides:
- `patched_code` and remediation `explanation` from `/api/patch`
- `risk_level`, `financial_loss_usd`, `attack_probability`, `severity_score`, and `breakdown` from `/api/risk`

Recommended downstream contract:
- Dulan's component should consume both API outputs and persist:
  - selected patch version
  - risk tier and key financial metrics
  - explanation metadata for analyst review

## Notes
- No API keys or secrets are hardcoded.
- Frontend includes graceful error states when backend is unavailable.
- Charts and UI palette follow the centralized design tokens defined in `src/styles/global.css`.
