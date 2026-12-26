"""FastAPI microservice exposing Wachemo University PostgreSQL-driven Python ML models."""

from __future__ import annotations

import platform
import time
from typing import Any, Dict, List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from db import test_db_connection
from ml_models import ml_suite

app = FastAPI(
    title="Wachemo University PostgreSQL Python ML Service",
    description="Scikit-Learn NLP Chatbot, RandomForest Room Compatibility Scorer, and Predictive Maintenance Engine backed by PostgreSQL",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    query: str = ""
    language: str = "en"
    context: Optional[Dict[str, Any]] = None


class RecommendRoomRequest(BaseModel):
    student: Dict[str, Any] = Field(default_factory=dict)
    rooms: Optional[List[Dict[str, Any]]] = None


class ClassifyComplaintRequest(BaseModel):
    description: str
    category: str = ""


class PredictMaintenanceRequest(BaseModel):
    dormitories: Optional[List[Dict[str, Any]]] = None
    complaints: Optional[List[Dict[str, Any]]] = None


@app.get("/api/ml/health")
def ml_health() -> Dict[str, Any]:
    db_info = test_db_connection()
    return {
        "status": "ONLINE",
        "engine": "Python Scikit-Learn ML + PostgreSQL Engine",
        "pythonVersion": platform.python_version(),
        "postgres": db_info,
        "modelsLoaded": True,
        "metrics": ml_suite.metrics,
    }


@app.get("/api/ml/metrics")
def ml_metrics() -> Dict[str, Any]:
    return ml_suite.metrics


@app.post("/api/ml/retrain")
def ml_retrain() -> Dict[str, Any]:
    started = time.perf_counter()
    metrics = ml_suite.train_from_database(save_bundle=True)
    return {
        "status": "RETRAINED",
        "durationMs": round((time.perf_counter() - started) * 1000, 2),
        "metrics": metrics,
    }


@app.post("/api/ml/chat")
def ml_chat(req: ChatRequest) -> Dict[str, Any]:
    started = time.perf_counter()
    res = ml_suite.predict_chat(req.query, req.language, req.context)
    res["responseTimeMs"] = round((time.perf_counter() - started) * 1000, 2)
    res["poweredBy"] = "PYTHON_ML_POSTGRESQL"
    return res


@app.post("/api/ml/recommend-room")
def ml_recommend_room(req: RecommendRoomRequest) -> Dict[str, Any]:
    return ml_suite.score_room_candidates(req.student, req.rooms)


@app.post("/api/ml/classify-complaint")
def ml_classify_complaint(req: ClassifyComplaintRequest) -> Dict[str, Any]:
    return ml_suite.classify_complaint_severity(req.description, req.category)


@app.post("/api/ml/predict-maintenance")
def ml_predict_maintenance(req: PredictMaintenanceRequest) -> Dict[str, Any]:
    return ml_suite.predict_maintenance_risks(req.dormitories, req.complaints)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
