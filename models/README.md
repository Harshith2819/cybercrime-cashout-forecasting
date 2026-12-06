# Model artifacts

This folder contains the reproducible trained artifacts produced from the supplied synthetic event and cell data:

- `hotspot_classifier.joblib` — classifier used for synthetic cell-risk ranking.
- `count_regressor.joblib` — regressor used for synthetic next-day event-count estimation.
- `metadata.json` — feature list, recorded metrics, random seed, and data-status note.

Regenerate the artifacts from the project root with:

```powershell
python scripts/train_artifacts.py
```

These artifacts are for the academic prototype only. They must not be treated as models trained for real policing or banking decisions.
