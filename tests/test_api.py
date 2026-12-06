from fastapi.testclient import TestClient
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from main import app
client = TestClient(app)

def test_health(): assert client.get('/api/health').status_code == 200
def test_hotspots(): assert client.get('/api/hotspots?forecast_date=2025-06-24&top_k=5').status_code == 200
