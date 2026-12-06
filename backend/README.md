# Backend handover

FastAPI backend for the coursework demonstration.

## Endpoints

- Dashboard data: `/api/overview`, `/api/analytics`
- Forecast: `/api/hotspots`, `/api/forecast`
- Supporting pages: `/api/data-quality`, `/api/model-card`, `/api/report-summary`, `/api/india-context`

## Run

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Open `http://localhost:8000/docs` for interactive API documentation.

The service trains its small demonstration models from the copied synthetic data when it starts. Do not treat its output as real-world intelligence.
