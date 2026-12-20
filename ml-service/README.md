# ParkEase Python ETA Prediction Service

Standalone Linear Regression microservice designed to integrate with `parkease/server` via `PYTHON_PREDICTION_API_URL`.

## Setup
```bash
pip install fastapi uvicorn scikit-learn numpy pydantic
uvicorn app:app --host 0.0.0.0 --port 8000
```

Enable it in `parkease/server/.env`:
```env
ENABLE_PYTHON_ML_API=true
PYTHON_PREDICTION_API_URL=http://localhost:8000/predict-eta
```
