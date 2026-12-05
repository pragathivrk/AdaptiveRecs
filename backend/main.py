import csv
import os
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse


DATA_DIR = Path(os.getenv("ADAPTIVERECS_DATA_DIR", "../dashboard/data")).resolve()
SAMPLE_DIR = Path(os.getenv("ADAPTIVERECS_SAMPLE_DIR", "../frontend/src/data/sample")).resolve()
STATIC_DIR = Path(os.getenv("ADAPTIVERECS_STATIC_DIR", "../frontend/dist")).resolve()
SAMPLE_FILES = {"recommendations.csv", "interests.csv"}
app = FastAPI(title="AdaptiveRecs API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", "http://127.0.0.1:5173",
        "http://localhost:5175", "http://127.0.0.1:5175",
    ],
    allow_methods=["GET"],
    allow_headers=["*"],
)


@lru_cache(maxsize=8)
def read_csv(path_string: str, modified: int) -> list[dict[str, str]]:
    path = Path(path_string)
    with path.open("r", newline="", encoding="utf-8-sig") as file:
        return list(csv.DictReader(file))


def data_file(name: str) -> tuple[Path | None, bool]:
    path = DATA_DIR / name
    if path.is_file():
        return path, False
    sample_path = SAMPLE_DIR / name
    if name in SAMPLE_FILES and sample_path.is_file():
        return sample_path, True
    return None, False


def rows(name: str, required: bool = True) -> list[dict[str, str]]:
    path, _ = data_file(name)
    if path is None:
        if required:
            raise HTTPException(
                status_code=503,
                detail=f"{name} is missing from {DATA_DIR}. Run the Spark export step and copy the CSV there.",
            )
        return []
    return read_csv(str(path), path.stat().st_mtime_ns)


def as_number(value: str, column: str, filename: str) -> float:
    try:
        return float(value)
    except (TypeError, ValueError) as error:
        raise HTTPException(
            status_code=500,
            detail=f"{filename} contains a non-numeric {column} value.",
        ) from error


def user_rows(filename: str, user_id: int, key_columns: tuple[str, ...]) -> list[dict]:
    selected = [row for row in rows(filename) if int(row["user_id"]) == user_id]
    if not selected:
        raise HTTPException(status_code=404, detail=f"No {filename.removesuffix('.csv')} rows for user {user_id}.")
    return [
        {key: row[key] for key in key_columns}
        for row in selected
    ]


@app.get("/api/health")
def health():
    return {"status": "ok", "data_directory": str(DATA_DIR)}


@app.get("/api/models/scores")
def model_scores():
    result = {}
    for model in ("traditional", "adaptive", "ml"):
        data = rows(f"{model}.csv", required=model != "ml")
        if not data:
            result[model] = None
            continue
        row = data[0]
        result[model] = {
            metric: as_number(row.get(metric), metric, f"{model}.csv")
            for metric in ("precision", "recall", "ndcg")
        }
        result[model]["userCount"] = (
            int(as_number(row["n_users"], "n_users", f"{model}.csv"))
            if row.get("n_users") else None
        )
    return result


@app.get("/api/significance")
def significance():
    data = rows("significance.csv", required=False)
    if not data:
        return {"available": False, "rows": []}
    normalized = []
    for row in data:
        if row.get("model_a") and row.get("model_b"):
            normalized.append(row)
        elif row.get("traditional_mean") and row.get("adaptive_mean"):
            # Accept the two-model significance export produced before the ML ranker.
            normalized.append({
                "model_a": "traditional",
                "model_b": "adaptive",
                "metric": row["metric"],
                "n_users": row["n_users"],
                "model_a_mean": row["traditional_mean"],
                "model_b_mean": row["adaptive_mean"],
                "mean_difference": row["mean_difference"],
                "ci_low": row["ci_low"],
                "ci_high": row["ci_high"],
                "p_adjusted": row["p_adjusted"],
                "significant_05": row["significant_05"],
            })
    keys = (
        "model_a", "model_b", "metric", "n_users", "model_a_mean", "model_b_mean", "mean_difference",
        "ci_low", "ci_high", "p_adjusted", "significant_05",
    )
    return {"available": bool(normalized), "rows": [{key: row[key] for key in keys} for row in normalized]}


@app.get("/api/metrics/behavior")
def behavior_metrics():
    data = rows("behavior.csv", required=False)
    if not data:
        return {"available": False}
    row = data[0]
    return {
        "available": True,
        "mean_watch_time_seconds": as_number(row.get("mean_watch_time_seconds"), "mean_watch_time_seconds", "behavior.csv"),
        "mean_completion_rate": as_number(row.get("mean_completion_rate"), "mean_completion_rate", "behavior.csv"),
        "n_interactions": int(as_number(row.get("n_interactions"), "n_interactions", "behavior.csv")),
        "valid_duration_interactions": int(as_number(row.get("valid_duration_interactions"), "valid_duration_interactions", "behavior.csv")),
    }


@app.get("/api/users")
def users():
    recommendations = rows("recommendations.csv")
    interests = rows("interests.csv")
    recommendation_ids = {int(row["user_id"]) for row in recommendations}
    interest_ids = {int(row["user_id"]) for row in interests}
    return {
        "is_sample": data_file("recommendations.csv")[1] or data_file("interests.csv")[1],
        "users": [
            {
                "user_id": user_id,
                "has_recommendations": user_id in recommendation_ids,
                "has_interests": user_id in interest_ids,
            }
            for user_id in sorted(recommendation_ids | interest_ids)
        ]
    }


@app.get("/api/users/{user_id}/interests")
def user_interests(user_id: int):
    data = user_rows("interests.csv", user_id, ("tag", "interest_score", "interaction_count"))
    return {
        "user_id": user_id,
        "is_sample": data_file("interests.csv")[1],
        "interests": [
            {
                "tag": row["tag"],
                "score": as_number(row["interest_score"], "interest_score", "interests.csv"),
                "interactions": int(as_number(row["interaction_count"], "interaction_count", "interests.csv")),
            }
            for row in data
        ],
    }


@app.get("/api/users/{user_id}/recommendations")
def user_recommendations(user_id: int):
    data = user_rows(
        "recommendations.csv", user_id,
        ("rank", "video_id", "recommendation_score"),
    )
    return {
        "user_id": user_id,
        "is_sample": data_file("recommendations.csv")[1],
        "recommendations": [
            {
                "rank": int(as_number(row["rank"], "rank", "recommendations.csv")),
                "videoId": int(as_number(row["video_id"], "video_id", "recommendations.csv")),
                "score": as_number(row["recommendation_score"], "recommendation_score", "recommendations.csv"),
            }
            for row in data
        ],
    }


@app.get("/{path:path}", include_in_schema=False)
def frontend(path: str):
    """Serve the built React app when packaged in the public deployment image."""
    index = STATIC_DIR / "index.html"
    if not index.is_file():
        raise HTTPException(status_code=404, detail="Frontend build is not available.")

    requested = (STATIC_DIR / path).resolve()
    if requested != STATIC_DIR and STATIC_DIR not in requested.parents:
        raise HTTPException(status_code=404, detail="Not found.")
    if requested.is_file():
        return FileResponse(requested)
    return FileResponse(index)
