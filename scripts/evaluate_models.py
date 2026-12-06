from pathlib import Path
import json, sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
import main
print(json.dumps({'holdout_metrics': main.METRICS, 'models': main.model_comparison()}, indent=2))
