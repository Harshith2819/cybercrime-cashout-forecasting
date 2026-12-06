from pathlib import Path
import json, sys
import joblib
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
import main

out = Path(__file__).resolve().parents[1] / 'models'; out.mkdir(exist_ok=True)
joblib.dump(main.CLASSIFIER, out / 'hotspot_classifier.joblib')
joblib.dump(main.REGRESSOR, out / 'count_regressor.joblib')
(out / 'metadata.json').write_text(json.dumps({'features': main.FEATURES, 'metrics': main.METRICS, 'random_seed': 42, 'data_status': 'synthetic academic demo'}, indent=2))
print(f'Saved artifacts to {out}')
