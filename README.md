# Cybercrime Cash-Out Location Forecasting

A frontend-only supervised-learning coursework dashboard. The Vite/React website reads the bundled synthetic project CSV files in the browser and can be deployed to Vercel without a Python server.

## Important data statement

`events.csv` and `cells.csv` are synthetic academic project data. The dashboard is a classroom prototype, not a police, banking, or real-time intelligence system.

## Run locally

```powershell
npm run dev
```

Open the Vite address shown in the terminal, normally `http://localhost:5173`.

## Deploy to Vercel

Import the GitHub repository into Vercel and select these settings:

```text
Root Directory: website
Framework Preset: Vite
Build Command: npm run build
Output Directory: dist
```

No environment variables and no backend deployment are required.

## Included project work

- `website/` — Vite/React dashboard and bundled CSV data
- `data/` — source synthetic event/cell data and separate state-level context
- `notebooks/` — EDA, modelling, explainability and time-series coursework
- `docs/` — report, diagrams and viva material

## Browser-only limitations

The website can display and aggregate project data, calculate illustrative city rankings, validate a CSV locally, and show saved model results. Python model training, Joblib inference, persistent uploads, and database storage are intentionally not part of this static deployment. Use the Jupyter notebook when retraining or evaluating models.
