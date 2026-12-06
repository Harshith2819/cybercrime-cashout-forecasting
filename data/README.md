# Data folder

| File | Use | Status |
|---|---|---|
| `events.csv` | Synthetic cash-out events used for model training | Synthetic demo data |
| `cells.csv` | Synthetic geographic-cell coordinates and ATM attributes | Synthetic demo data |
| `india_cybercrime_statewise.csv` | India state-level historical context | Separate aggregate context only |

The state-level file must not be row-joined to the event data because they have no valid shared case, transaction or location key.
