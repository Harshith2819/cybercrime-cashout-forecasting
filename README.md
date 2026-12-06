# Cybercrime Cash-Out Location Forecasting

An end-to-end supervised-learning coursework project with a FastAPI backend, React white-background dashboard, Jupyter workflow, and an accountable-use report.

## What is included

```
backend/     FastAPI service: analytics, historical-feature forecasts and CSV scoring
website/     React/Vite dashboard with forecast map, analytics and model views
notebooks/   Reproducible EDA, geographic features, classification, regression and tuning workflow
data/        Supplied synthetic event/cell data and separate India statewise context data
```

## Important data statement

`events.csv` and `cells.csv` came from the supplied GitHub cash-out project and are **synthetic**. The map’s points are synthetic geographic cells. The project must be described as an academic decision-support prototype, not real law-enforcement intelligence.

`india_cybercrime_statewise.csv` is a separate aggregate historic dataset. It is intentionally not joined to event-level data because there is no valid common transaction/case identifier.

## Run locally

Use two terminals from this project folder. A root `package.json` is included, so `npm run dev` also works directly from the project folder after the website packages are installed.

### 1. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Open `http://localhost:8000/docs` to inspect the API.

### 2. Frontend

```powershell
cd website
npm install
npm run dev
```

Or, from the project root:

```powershell
npm run install:website
npm run dev
```

Open the address shown by Vite, normally `http://localhost:5173`.

## Core API routes

| Route | Purpose |
|---|---|
| `GET /api/overview` | Dataset and holdout-metric summary |
| `GET /api/analytics` | Category and hourly aggregations |
| `GET /api/hotspots?forecast_date=2025-06-24&top_k=8` | Ranked synthetic geographic-cell forecast |
| `GET /api/india-context` | Validates the separate India state-level context file |
| `GET /api/data-quality` | Missing-value and duplicate checks |
| `GET /api/model-card` | Models, features, metrics and limitations |
| `POST /api/scenario` | Custom synthetic scenario prediction with explanations |
| `POST /api/upload/validate` | Validate an uploaded CSV without retraining |
| `GET /api/alerts` | Threshold-based synthetic alert list |
| `GET /api/model-comparison` | Logistic Regression, Random Forest and Gradient Boosting metrics |
| `GET /api/export/hotspots.csv` and `/api/export/report.pdf` | Downloadable results and academic report |

## ML workflow and syllabus alignment

- Unit I: EDA, missing-data checks, temporal/geographic features, leakage prevention.
- Unit II: HistGradientBoosting classification with PR-AUC and ROC-AUC.
- Unit III: ensemble models, time-aware randomized tuning, permutation importance; optional SHAP/LIME cells.
- Unit IV: Random Forest regression for next-day event count and MAE.
- Unit V: daily aggregation with a documented ARIMA/SARIMA extension.
- Unit VI: chronological evaluation, reusable features, FastAPI deployment and model-facing React UI.

Run the notebook from the project root so it locates `data/`. It does not contain pre-filled accuracy claims: results are computed when you run it.

## Before presenting

1. Run all notebook cells and record only the resulting metrics.
2. Compare the model against a recent-activity baseline.
3. Explain the synthetic-data limitation before any forecast screen.
4. Do not claim that a forecast is evidence about a person, bank or real locality.

## Website features

- Offline demo mode if the API is unavailable.
- Leaflet/OpenStreetMap India view with synthetic cell markers, popup details, city and severity filters, and a top-k control.
- Scenario prediction form including date, city, optional cell, category, bank text, amount and complaint-delay context.
- CSV validation and in-memory scoring of compatible uploaded rows; it does not overwrite or retrain the baseline model.
- Search and live filters for city, state, category, amount, weekday and date range.
- Data-quality checks for missing values, duplicates, amount outliers, class balance and temporal-leakage safeguards.
- Alerts with low/medium/high severity and an adjustable threshold control.
- Model comparison, holdout backtest chart, permutation-importance screen, and reproducible SHAP/LIME notebook cells.
- Responsive mobile layout.

## Submission package

| Folder | Contents |
|---|---|
| `docs/` | Project report, API guide, UML/architecture diagrams, deployment guide and viva outline |
| `database/` | MySQL database schema for persistent storage |
| `scripts/` | Joblib artifact training and model-evaluation commands |
| `tests/` | API, validation and leakage smoke tests |
| `notebooks/` | Reproducible EDA, modelling, SHAP/LIME and time-series workflow |

Run `python scripts/train_artifacts.py` to create Joblib models and metadata under `models/`. Run `pip install -r backend/requirements.txt` once, then `pytest tests`, to execute the basic test suite.

