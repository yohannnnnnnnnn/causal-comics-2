import os

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from services.physics import calculate_projectile
from services.lesson_engine import generate_lesson, OLLAMA_BASE_URL, OLLAMA_MODEL


app = FastAPI(
    title="CAUSAL COMICS 2 API",
    description="AI-powered interactive STEM learning platform.",
    version="0.1.0",
)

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


class LessonRequest(BaseModel):
    topic: str = Field(
        default="Projectile Motion",
        min_length=1,
        max_length=100,
    )
    student_level: str = Field(
        default="beginner",
        min_length=1,
        max_length=40,
    )
    use_ai: bool = True


class ProjectileRequest(BaseModel):
    initial_velocity: float = Field(
        default=20,
        ge=0,
        le=200,
    )
    angle_degrees: float = Field(
        default=45,
        ge=0,
        le=90,
    )
    gravity: float = Field(
        default=9.81,
        gt=0,
        le=30,
    )


@app.get("/")
async def root():
    return {
        "name": "CAUSAL COMICS 2",
        "message": "Learn it. Experiment with it. Master it.",
        "docs": "/docs",
    }


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "service": "causal-comics-2-api",
        "version": "0.1.0",
    }


@app.get("/api/ai/status")
async def ai_status():
    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(3.0, connect=2.0)
        ) as client:
            response = await client.get(
                f"{OLLAMA_BASE_URL}/api/tags"
            )

        response.raise_for_status()

        data = response.json()
        models = [
            model.get("name")
            for model in data.get("models", [])
            if isinstance(model, dict)
        ]

        return {
            "available": True,
            "provider": "ollama",
            "configured_model": OLLAMA_MODEL,
            "model_installed": OLLAMA_MODEL in models,
            "installed_models": models,
        }

    except (httpx.HTTPError, ValueError, TypeError):
        return {
            "available": False,
            "provider": "ollama",
            "configured_model": OLLAMA_MODEL,
            "model_installed": False,
            "installed_models": [],
            "message": "Ollama is unavailable. Fallback lessons remain enabled.",
        }


@app.post("/api/lesson")
async def create_lesson(request: LessonRequest):
    try:
        return await generate_lesson(
            topic=request.topic,
            student_level=request.student_level,
            use_ai=request.use_ai,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc


@app.post("/api/physics/projectile")
async def projectile_motion(request: ProjectileRequest):
    try:
        results = calculate_projectile(
            initial_velocity=request.initial_velocity,
            angle_degrees=request.angle_degrees,
            gravity=request.gravity,
        )

        return {
            "model": "ideal_projectile",
            "assumptions": [
                "Air resistance is ignored.",
                "Gravity is constant.",
                "Launch and landing heights are equal.",
            ],
            "results": results,
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc