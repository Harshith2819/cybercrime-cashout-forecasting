import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
import main

def test_no_future_labels_in_features():
    banned = {'y', 'y_amount', 'target_has_event', 'event_id', 'withdrawal_time'}
    assert not banned.intersection(main.FEATURES)
def test_chronological_split():
    assert main.TRAIN.day.max() < main.TEST.day.min()
