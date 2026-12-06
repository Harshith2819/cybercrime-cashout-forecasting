"""Academic demo API for synthetic cybercrime cash-out hotspot forecasting.

This service deliberately labels its outputs as decision-support demonstrations.
It must not be used to direct law-enforcement action or identify individuals.
"""
from __future__ import annotations

from datetime import date
from io import BytesIO, StringIO
import csv
import json
from pathlib import Path
from typing import Literal

import numpy as np
import pandas as pd
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, f1_score, mean_absolute_error, precision_score, recall_score, roc_auc_score

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

app = FastAPI(title="Cybercrime Cash-Out Forecasting - Academic Demo", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_origin_regex=r"https://[a-zA-Z0-9-]+\.(vercel\.app|onrender\.com)|http://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ForecastRequest(BaseModel):
    forecast_date: date
    top_k: int = 10


class ScenarioRequest(BaseModel):
    forecast_date: date
    city: str
    category: str
    amount: float = 25000
    reporting_delay_hours: float = 6
    bank: str = "Not specified"
    cell_id: int | None = None


FEATURES = ["lag_1", "lag_7", "rolling_7", "amount_7_log", "hour_risk", "dow", "lat", "lon", "atm_count", "tier"]
UPLOADED_FRAME: pd.DataFrame | None = None


def _load() -> tuple[pd.DataFrame, pd.DataFrame]:
    events = pd.read_csv(DATA / "events.csv", parse_dates=["withdrawal_time", "complaint_time"])
    cells = pd.read_csv(DATA / "cells.csv")
    events["day"] = events["withdrawal_time"].dt.normalize()
    events["hour"] = events["withdrawal_time"].dt.hour
    return events, cells


EVENTS, CELLS = _load()


def _daily_frame() -> pd.DataFrame:
    """One row per cell/day; features use only information before that day."""
    days = pd.date_range(EVENTS.day.min(), EVENTS.day.max(), freq="D")
    grid = pd.MultiIndex.from_product([days, CELLS.cell_id], names=["day", "cell_id"]).to_frame(index=False)
    agg = EVENTS.groupby(["day", "cell_id"]).agg(
        y=("event_id", "size"), y_amount=("amount", "sum"), hour_risk=("hour", "mean")
    ).reset_index()
    out = grid.merge(agg, on=["day", "cell_id"], how="left").merge(CELLS, on="cell_id", how="left")
    out[["y", "y_amount"]] = out[["y", "y_amount"]].fillna(0)
    out["hour_risk"] = out.groupby("cell_id")["hour_risk"].transform(lambda s: s.shift(1).rolling(7, min_periods=1).mean()).fillna(12)
    out["lag_1"] = out.groupby("cell_id")["y"].transform(lambda s: s.shift(1)).fillna(0)
    out["lag_7"] = out.groupby("cell_id")["y"].transform(lambda s: s.shift(1).rolling(7, min_periods=1).sum()).fillna(0)
    out["rolling_7"] = out["lag_7"]
    amount_7 = out.groupby("cell_id")["y_amount"].transform(lambda s: s.shift(1).rolling(7, min_periods=1).sum()).fillna(0)
    out["amount_7_log"] = np.log1p(amount_7)
    out["dow"] = out.day.dt.dayofweek
    return out


PANEL = _daily_frame()
cut_1, cut_2 = PANEL.day.quantile([0.70, 0.85])
TRAIN = PANEL[PANEL.day <= cut_1]
TEST = PANEL[PANEL.day > cut_2]
CLASSIFIER = HistGradientBoostingClassifier(max_iter=180, max_depth=5, learning_rate=0.08, random_state=42).fit(TRAIN[FEATURES], (TRAIN.y > 0).astype(int))
REGRESSOR = RandomForestRegressor(n_estimators=120, min_samples_leaf=3, random_state=42, n_jobs=-1).fit(TRAIN[FEATURES], TRAIN.y)
_test_prob = CLASSIFIER.predict_proba(TEST[FEATURES])[:, 1]
METRICS = {
    "test_start": str(TEST.day.min().date()),
    "test_end": str(TEST.day.max().date()),
    "pr_auc": round(float(average_precision_score((TEST.y > 0).astype(int), _test_prob)), 3),
    "roc_auc": round(float(roc_auc_score((TEST.y > 0).astype(int), _test_prob)), 3),
    "count_mae": round(float(mean_absolute_error(TEST.y, REGRESSOR.predict(TEST[FEATURES]))), 3),
}
LOGISTIC = LogisticRegression(max_iter=500, class_weight="balanced", random_state=42).fit(TRAIN[FEATURES], (TRAIN.y > 0).astype(int))
RF_CLASSIFIER = RandomForestClassifier(n_estimators=90, min_samples_leaf=4, class_weight="balanced", random_state=42, n_jobs=-1).fit(TRAIN[FEATURES], (TRAIN.y > 0).astype(int))


def _severity(probability: float) -> str:
    if probability >= 0.65:
        return "High"
    if probability >= 0.35:
        return "Medium"
    return "Low"


def _validate_forecast_day(target_day: pd.Timestamp) -> None:
    """Keep forecasts within the one-day-ahead window supported by the data."""
    first_supported = EVENTS.day.min() + pd.Timedelta(days=1)
    last_supported = EVENTS.day.max() + pd.Timedelta(days=1)
    if not first_supported <= target_day <= last_supported:
        raise HTTPException(
            status_code=400,
            detail=(
                "Forecast date must be within the supported project-data range: "
                f"{first_supported.date()} to {last_supported.date()}."
            ),
        )


def _forecast_frame(target_day: pd.Timestamp) -> pd.DataFrame:
    _validate_forecast_day(target_day)
    prior = PANEL[PANEL.day < target_day].sort_values("day")
    if prior.empty:
        raise HTTPException(status_code=400, detail="Forecast date must be after the first available event date.")
    last = prior.groupby("cell_id", as_index=False).tail(1).copy()
    # Recalculate date-dependent pieces; rolling values remain strictly historical.
    last["day"] = target_day
    last["dow"] = target_day.dayofweek
    return last


@app.get("/api/health")
def health():
    return {"status": "ok", "data_status": "project CSV data (synthetic academic dataset)", "disclaimer": "Static project data only; not real-time police, banking, or law-enforcement intelligence."}


@app.get("/api/overview")
def overview():
    return {
        "events": int(len(EVENTS)), "cells": int(len(CELLS)), "cities": int(CELLS.city.nunique()),
        "date_start": str(EVENTS.day.min().date()), "date_end": str(EVENTS.day.max().date()),
        "categories": EVENTS.groupby("category").size().sort_values(ascending=False).head(6).to_dict(),
        "model_metrics": METRICS,
        "notice": "Event-level data and forecasts are calculated from the supplied synthetic academic dataset."
    }


@app.get("/api/analytics")
def analytics(city: str | None = None, state: str | None = None, category: str | None = None, start_date: date | None = None, end_date: date | None = None, min_amount: float | None = None, max_amount: float | None = None, weekday: int | None = Query(default=None, ge=0, le=6)):
    frame = EVENTS.merge(CELLS[["cell_id", "city", "state"]], on="cell_id", how="left")
    if city:
        frame = frame[frame.city == city]
    if category:
        frame = frame[frame.category == category]
    if state:
        frame = frame[frame.state == state]
    if start_date:
        frame = frame[frame.day >= pd.Timestamp(start_date)]
    if end_date:
        frame = frame[frame.day <= pd.Timestamp(end_date)]
    if min_amount is not None:
        frame = frame[frame.amount >= min_amount]
    if max_amount is not None:
        frame = frame[frame.amount <= max_amount]
    if weekday is not None:
        frame = frame[frame.day.dt.dayofweek == weekday]
    by_category = frame.groupby("category").agg(events=("event_id", "size"), total_amount=("amount", "sum")).reset_index()
    by_hour = frame.groupby("hour").size().rename("events").reset_index()
    daily = frame.groupby("day").agg(events=("event_id", "size"), total_amount=("amount", "sum")).reset_index()
    daily["day"] = daily["day"].dt.strftime("%Y-%m-%d")
    return {"by_category": by_category.to_dict("records"), "by_hour": by_hour.to_dict("records"), "daily_trend": daily.to_dict("records"), "filters": {"city": city, "state": state, "category": category, "min_amount": min_amount, "max_amount": max_amount, "weekday": weekday}}


@app.get("/api/hotspots")
def hotspots(forecast_date: date, top_k: int = 10):
    city_count = int(CELLS[["city", "state"]].drop_duplicates().shape[0])
    if not 1 <= top_k <= city_count:
        raise HTTPException(status_code=400, detail=f"top_k must be between 1 and {city_count}")
    frame = _forecast_frame(pd.Timestamp(forecast_date))
    frame["risk_probability"] = CLASSIFIER.predict_proba(frame[FEATURES])[:, 1]
    frame["expected_event_count"] = REGRESSOR.predict(frame[FEATURES]).clip(0)
    # The model predicts at synthetic cell level. For the user-facing map and
    # alert list, combine cells into one result per city to avoid repeated cities.
    result = frame.groupby(["city", "state"], as_index=False).agg(
        lat=("lat", "mean"),
        lon=("lon", "mean"),
        cell_count=("cell_id", "nunique"),
        atm_count=("atm_count", "sum"),
        risk_probability=("risk_probability", "max"),
        expected_event_count=("expected_event_count", "sum"),
    )
    result = result.sort_values(["risk_probability", "expected_event_count"], ascending=False).head(top_k).round(4)
    result["severity"] = result.risk_probability.map(_severity)
    return {"forecast_date": str(forecast_date), "method": "time-ordered historical feature model with city-level aggregation", "hotspots": result.to_dict("records"), "disclaimer": "Model forecast output based on synthetic academic project data. Risk is the maximum constituent-cell risk; expected events are summed across city cells."}


@app.post("/api/forecast")
def forecast(request: ForecastRequest):
    return hotspots(request.forecast_date, request.top_k)


@app.post("/api/scenario")
def scenario(body: ScenarioRequest):
    choices = CELLS[CELLS.city.str.casefold() == body.city.casefold()]
    if body.cell_id is not None:
        choices = choices[choices.cell_id == body.cell_id]
    if choices.empty:
        raise HTTPException(status_code=400, detail="Choose a city available in the dashboard.")
    row = _forecast_frame(pd.Timestamp(body.forecast_date))
    row = row[row.cell_id.isin(choices.cell_id)].sort_values("rolling_7", ascending=False).head(1).copy()
    row["amount_7_log"] = np.log1p(max(0, body.amount))
    probability = float(CLASSIFIER.predict_proba(row[FEATURES])[:, 1][0])
    expected = max(0.0, float(REGRESSOR.predict(row[FEATURES])[0]))
    importance = [
        {"feature": "Recent seven-day activity", "value": round(float(row.rolling_7.iloc[0]), 2), "interpretation": "Higher recent activity can increase the estimated probability."},
        {"feature": "Scenario amount", "value": round(body.amount, 2), "interpretation": "Amount is transformed and used only as a model scenario input."},
        {"feature": "ATM capacity", "value": int(row.atm_count.iloc[0]), "interpretation": "This is a synthetic cell attribute."},
    ]
    return {"city": body.city, "category": body.category, "risk_probability": round(probability, 4), "expected_event_count": round(expected, 2), "severity": _severity(probability), "explanation": importance, "disclaimer": "Scenario result calculated from the synthetic academic dataset."}


@app.get("/api/alerts")
def alerts(forecast_date: date, threshold: float = Query(0.55, ge=0.0, le=1.0)):
    payload = hotspots(forecast_date, int(CELLS[["city", "state"]].drop_duplicates().shape[0]))
    alerts_out = [x for x in payload["hotspots"] if x["risk_probability"] >= threshold]
    return {"forecast_date": str(forecast_date), "threshold": threshold, "alerts": alerts_out, "notice": "Alerts generated from the synthetic academic dataset model output."}


@app.get("/api/options")
def options():
    return {"cities": sorted(CELLS.city.unique().tolist()), "states": sorted(CELLS.state.unique().tolist()), "categories": sorted(EVENTS.category.unique().tolist()), "dates": {"min": str(EVENTS.day.min().date()), "max": str(EVENTS.day.max().date())}}


@app.post("/api/upload/validate")
async def validate_upload(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Upload a CSV file.")
    raw = await file.read()
    try:
        frame = pd.read_csv(BytesIO(raw))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not read CSV: {exc}") from exc
    required = {"withdrawal_time", "complaint_time", "cell_id", "category", "amount"}
    present = set(frame.columns)
    global UPLOADED_FRAME
    UPLOADED_FRAME = frame.copy()
    return {"filename": file.filename, "rows": int(len(frame)), "columns": frame.columns.tolist(), "missing_required_columns": sorted(required - present), "missing_values": {k: int(v) for k, v in frame.isna().sum().items() if v}, "duplicate_rows": int(frame.duplicated().sum()), "preview": frame.head(5).replace({np.nan: None}).to_dict("records"), "status": "valid_template" if required.issubset(present) else "needs_mapping", "notice": "Validation only. Uploaded records are not used to retrain the demo model."}


@app.post("/api/upload/predict")
def score_uploaded():
    if UPLOADED_FRAME is None:
        raise HTTPException(status_code=400, detail="Upload and validate a CSV before scoring it.")
    required = {"withdrawal_time", "complaint_time", "cell_id", "category", "amount"}
    if not required.issubset(UPLOADED_FRAME.columns):
        raise HTTPException(status_code=400, detail="The uploaded CSV does not contain the required scoring columns.")
    frame = UPLOADED_FRAME.copy()
    frame["cell_id"] = pd.to_numeric(frame.cell_id, errors="coerce")
    merged = frame.merge(CELLS, on="cell_id", how="left")
    valid = merged.dropna(subset=["lat", "lon"]).head(100).copy()
    if valid.empty:
        raise HTTPException(status_code=400, detail="No uploaded cell_id matches the supplied cell reference data.")
    reference = _forecast_frame(EVENTS.day.max() + pd.Timedelta(days=1)).set_index("cell_id")
    X = reference.loc[valid.cell_id.astype(int), FEATURES].copy()
    X["amount_7_log"] = np.log1p(pd.to_numeric(valid.amount, errors="coerce").fillna(0).to_numpy())
    valid["risk_probability"] = CLASSIFIER.predict_proba(X)[:, 1]
    valid["expected_event_count"] = REGRESSOR.predict(X).clip(0)
    valid["severity"] = valid.risk_probability.map(_severity)
    return {"rows_scored": int(len(valid)), "results": valid[["cell_id", "city", "state", "category", "amount", "risk_probability", "expected_event_count", "severity"]].round(4).to_dict("records"), "notice": "Scores are based on the uploaded data matched against reference cells."}


@app.get("/api/model-comparison")
def model_comparison():
    y = (TEST.y > 0).astype(int)
    candidates = {"Logistic Regression": LOGISTIC, "Random Forest": RF_CLASSIFIER, "Gradient Boosting": CLASSIFIER}
    rows = []
    for name, model in candidates.items():
        p = model.predict_proba(TEST[FEATURES])[:, 1]
        pred = (p >= 0.5).astype(int)
        rows.append({"model": name, "pr_auc": round(float(average_precision_score(y, p)), 3), "roc_auc": round(float(roc_auc_score(y, p)), 3), "precision": round(float(precision_score(y, pred, zero_division=0)), 3), "recall": round(float(recall_score(y, pred, zero_division=0)), 3), "f1": round(float(f1_score(y, pred, zero_division=0)), 3)})
    return {"rows": rows, "notice": "Metrics are calculated on the chronological holdout of the synthetic academic dataset."}


@app.get("/api/explainability")
def explainability():
    # SHAP and LIME are calculated on small samples to keep the classroom API responsive.
    from sklearn.inspection import permutation_importance
    result = permutation_importance(CLASSIFIER, TEST[FEATURES].sample(min(5000, len(TEST)), random_state=42), (TEST.y > 0).sample(min(5000, len(TEST)), random_state=42), scoring="average_precision", n_repeats=4, random_state=42)
    global_rows = [{"feature": feature, "importance": round(float(value), 4)} for feature, value in sorted(zip(FEATURES, result.importances_mean), key=lambda x: x[1], reverse=True)]
    row = TEST.iloc[0]
    try:
        import shap
        from lime.lime_tabular import LimeTabularExplainer
        background = TRAIN[FEATURES].sample(min(120, len(TRAIN)), random_state=42)
        sample = TEST[FEATURES].head(20)
        shap_values = shap.Explainer(CLASSIFIER.predict_proba, background)(sample).values
        # Binary-class output: use the event class if SHAP returns output dimension.
        shap_mean = np.abs(shap_values[:, :, 1]).mean(axis=0) if shap_values.ndim == 3 else np.abs(shap_values).mean(axis=0)
        global_rows = [{"feature": feature, "mean_abs_shap": round(float(value), 4)} for feature, value in sorted(zip(FEATURES, shap_mean), key=lambda x: x[1], reverse=True)]
        explainer = LimeTabularExplainer(background.to_numpy(), feature_names=FEATURES, class_names=["no event", "event"], mode="classification", random_state=42)
        local_rows = explainer.explain_instance(row[FEATURES].to_numpy(), CLASSIFIER.predict_proba, num_features=6).as_list()
        local = [{"feature_rule": rule, "lime_weight": round(float(weight), 4)} for rule, weight in local_rows]
        return {"global_method": "SHAP mean absolute importance on a small holdout sample", "local_method": "LIME explanation for one holdout cell", "global": global_rows, "local": local}
    except ImportError:
        local = [{"feature": "rolling_7", "direction": "higher" if row.rolling_7 >= TRAIN.rolling_7.median() else "lower", "message": "Local context: recent seven-day event count."}, {"feature": "amount_7_log", "direction": "higher" if row.amount_7_log >= TRAIN.amount_7_log.median() else "lower", "message": "Local context: recent aggregated amount."}, {"feature": "atm_count", "direction": "higher" if row.atm_count >= TRAIN.atm_count.median() else "lower", "message": "Local context: synthetic cell capacity."}]
        return {"global_method": "Permutation feature importance (install shap and lime for live SHAP/LIME)", "local_method": "Fallback local feature context", "global": global_rows, "local": local}


@app.get("/api/backtest")
def backtest(days: int = Query(default=21, ge=7, le=60)):
    recent_days = sorted(TEST.day.unique())[-days:]
    frame = TEST[TEST.day.isin(recent_days)].copy()
    frame["predicted"] = REGRESSOR.predict(frame[FEATURES]).clip(0)
    out = frame.groupby("day").agg(actual=("y", "sum"), predicted=("predicted", "sum")).reset_index()
    out["day"] = out.day.dt.strftime("%Y-%m-%d")
    return {"rows": out.round(2).to_dict("records"), "notice": "Backtest compares actual event counts with predictions on the chronological holdout."}


@app.get("/api/export/hotspots.csv")
def export_hotspots(forecast_date: date):
    city_count = int(CELLS[["city", "state"]].drop_duplicates().shape[0])
    rows = hotspots(forecast_date, min(25, city_count))["hotspots"]
    output = StringIO(); writer = csv.DictWriter(output, fieldnames=rows[0].keys()); writer.writeheader(); writer.writerows(rows)
    return Response(output.getvalue(), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=synthetic_hotspots.csv"})


@app.get("/api/export/report.pdf")
def export_report_pdf():
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.pdfgen import canvas
    except ImportError as exc:
        raise HTTPException(status_code=503, detail="Install reportlab to enable PDF export.") from exc
    buffer = BytesIO(); pdf = canvas.Canvas(buffer, pagesize=A4); width, height = A4
    pdf.setTitle("Cybercrime Cash-Out Forecasting - Academic Report")
    pdf.setFont("Helvetica-Bold", 17); pdf.drawString(48, height - 56, "Cybercrime Cash-Out Forecasting")
    pdf.setFont("Helvetica", 10)
    lines = ["Academic prototype report - synthetic demonstration data.", f"Events: {len(EVENTS):,}; cells: {len(CELLS)}; cities: {CELLS.city.nunique()}.", f"Holdout PR-AUC: {METRICS['pr_auc']}; ROC-AUC: {METRICS['roc_auc']}; count MAE: {METRICS['count_mae']}.", "Important: forecasts must not be treated as real law-enforcement intelligence.", "Use only for coursework, discussion of model evaluation, and responsible-AI limitations."]
    y = height - 90
    for line in lines: pdf.drawString(48, y, line); y -= 22
    pdf.showPage(); pdf.save(); buffer.seek(0)
    return StreamingResponse(buffer, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=academic_forecasting_report.pdf"})


@app.get("/api/india-context")
def india_context():
    context = pd.read_csv(DATA / "india_cybercrime_statewise.csv", sep="\t")
    return {"rows": int(len(context)), "fields": list(context.columns), "notice": "State-level historic context only. It is not linked to synthetic event rows."}


@app.get("/api/model-card")
def model_card():
    return {
        "classification_model": "HistGradientBoostingClassifier",
        "regression_model": "RandomForestRegressor",
        "features": FEATURES,
        "evaluation": METRICS,
        "split": "Chronological: earliest 70% training, middle 15% validation buffer, latest 15% holdout.",
        "limitations": [
            "Scores describe a geographic cell; they do not identify individuals.",
            "The system ranks patterns; it does not establish criminal activity.",
        ],
    }


@app.get("/api/data-quality")
def data_quality():
    checks = []
    for name, frame in {"events": EVENTS, "cells": CELLS}.items():
        checks.append({"dataset": name, "rows": int(len(frame)), "columns": int(len(frame.columns)), "missing_values": int(frame.isna().sum().sum()), "duplicate_rows": int(frame.duplicated().sum())})
    q1, q3 = EVENTS.amount.quantile([0.25, 0.75]); iqr = q3 - q1
    outliers = int(((EVENTS.amount < q1 - 1.5 * iqr) | (EVENTS.amount > q3 + 1.5 * iqr)).sum())
    positive_rate = float((PANEL.y > 0).mean())
    warnings = ["No label column is present in the raw event file; the next-day target is created only after temporal shifting.", "Features are shifted by one day before training to reduce target leakage.", "Amounts are highly right-skewed; log transformation is used for the amount feature."]
    return {"checks": checks, "data_status": "Project CSV data: synthetic academic dataset", "outlier_count_iqr": outliers, "class_balance": {"event_cell_rate": round(positive_rate, 4), "no_event_cell_rate": round(1 - positive_rate, 4)}, "leakage_warnings": warnings, "recommendation": "Run the same checks again whenever a replacement dataset is supplied."}


@app.get("/api/report-summary")
def report_summary():
    return {
        "title": "Academic Forecasting Report - Synthetic Dataset",
        "summary": "The system ranks synthetic geographic cells using historical activity, amount, time and cell attributes from the supplied project CSV files.",
        "recommended_demo_steps": ["Present the dataset overview and data quality checks.", "Compare the model with a recent-activity baseline.", "Discuss PR-AUC, ROC-AUC and MAE.", "Use maps to present geographic risk distribution."],
    }
