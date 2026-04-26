@echo off
REM Component 3 - Patch Recommendation & Risk Prediction
REM Author: Ramin
REM Part of: Smart Contract Vulnerability Analysis System

echo Component 3 - Ramin ^| Backend: http://localhost:8000 ^| Frontend: http://localhost:3000

start "Component3 Backend" cmd /k "cd /d %~dp0backend && pip install -r requirements.txt && python scripts/train_risk_model.py && uvicorn main:app --reload --port 8000"
start "Component3 Frontend" cmd /k "cd /d %~dp0frontend && npm install && npm start"
