# Website handover

This folder contains all React website files for GitHub deployment.

## Files

| File | Purpose |
|---|---|
| `src/main.jsx` | Complete React single-page application and dashboard screens |
| `src/styles.css` | White-background responsive styling |
| `package.json` | Website dependencies and run commands |
| `index.html` | Vite application entry page |
| `.env.example` | API address configuration example |

## Features completed

- Dashboard KPI cards and daily-trend chart
- Forecast map with adjustable top-k hotspot cells
- Analytics page for category and hourly patterns
- Data-quality page
- Model-evaluation/model-card page
- Methodology and project-coverage page
- Scenario prediction form with explanation context
- CSV upload validation and data-quality results
- Threshold-based synthetic alert centre
- Model-comparison table and historical-vs-predicted backtest chart
- Leaflet-based India map with synthetic geographic cell markers and filters
- Filterable analytics and responsive white UI

## Run

```powershell
npm install
npm run dev
```

The Python backend must be running at `http://localhost:8000`. If it uses a different address, copy `.env.example` to `.env` and update `VITE_API_BASE`.

If the backend is temporarily unavailable, the site now opens in **Offline demo mode** using clearly labelled built-in synthetic example data. Start the backend for calculations from `data/events.csv` and `data/cells.csv`.

For the complete map and live API features, allow browser access to OpenStreetMap tiles. The marker data are still synthetic and must not be represented as real ATM or crime locations.

## GitHub push checklist

1. Push this `website` folder together with the project `backend` folder.
2. Do not commit `node_modules`, `.env`, virtual environments or generated model files.
3. Keep the synthetic-data disclaimer on every forecast screen.
