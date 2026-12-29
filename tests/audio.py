"""Offline speech integrity check. Requires ffmpeg. Never downloads publisher audio."""
from array import array
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[1]
items = json.loads((root / 'data/listening.js').read_text(encoding='utf-8').removeprefix('window.LISTENING = '))
assert len({x['id'] for x in items}) == len(items)
for x in items:
    assert x['level'] in range(6) and x['ask'].strip() and x['title'].strip()
    if 'clip' in x:
        assert x['answer'] != x['wrong']
    else:
        assert x['url'].startswith('https://')
        if x['kind'] != 'scene':
            assert x['stream'].startswith('https://') and x['seconds'] > 0
durations = {x['clip']: x['seconds'] for x in items if 'clip' in x}
paths = sorted((root / 'audio').glob('*.mp3'))
assert set(durations).issubset({p.stem for p in paths})
assert {x for x in durations if not x.startswith('goal_')} == {p.stem for p in paths if p.stem.startswith(('ear_', 'voice_'))}
voices = [x for x in items if x.get('voice')]
assert len({x['source'] for x in voices}) == len(voices)
assert all(x['transcript'].strip() and x['topic'] for x in voices)


def check(path):
    pcm = subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-i', str(path),
                                   '-f', 's16le', '-ar', '16000', '-ac', '1', '-'])
    duration = len(pcm) / 32000
    peak = max(map(abs, array('h', pcm)), default=0)
    assert duration > .05 and peak >= 150, (path, duration, peak)
    if path.stem in durations:
        assert abs(duration - durations[path.stem]) < 1, (path, duration)
    return duration


with ThreadPoolExecutor(max_workers=4) as pool:
    elapsed = sum(pool.map(check, paths))
print(len(paths), 'decoded MP3 files,', round(elapsed), 'seconds', Counter(x['kind'] for x in items))
