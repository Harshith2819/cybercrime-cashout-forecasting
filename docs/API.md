# API Documentation

Base URL: `http://127.0.0.1:8000`. Interactive Swagger documentation: `/docs`.

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/overview`, `/api/analytics` | GET | Dashboard and filtered analytics |
| `/api/hotspots`, `/api/scenario` | GET/POST | Ranked cells and scenario prediction |
| `/api/upload/validate`, `/api/upload/predict` | POST | Validate then score an uploaded CSV |
| `/api/alerts` | GET | Threshold-based alert list |
| `/api/model-comparison`, `/api/explainability`, `/api/backtest` | GET | Evaluation and explainability views |
| `/api/export/hotspots.csv`, `/api/export/report.pdf` | GET | Exports |

## Example scenario request

```json
{"forecast_date":"2025-06-24","city":"Mumbai","category":"KYC / OTP Fraud","amount":25000,"reporting_delay_hours":6,"bank":"Demo Bank"}
```

## Errors

`400` means invalid input and `503` means an optional package is missing.
