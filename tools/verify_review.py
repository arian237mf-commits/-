"""Check every table and referenced recording in a teaching-only review archive."""
from collections import Counter
from pathlib import Path
import csv
import io
import sys
import zipfile

journey = 'docs/content/learning-journey'
audit = 'docs/content/Lisan-L1-audit'
expected = {
    'lessons': 184, 'recitation': 42, 'recording-queue': 5, 'finals': 160,
    'cases': 46, 'recall': 69, 'delayed-listening': 12, 'spoken': 25,
    'families': 16, 'phonemes': 9, 'passages': 9, 'transforms': 7, 'pilot': 42,
    'audio': 529, 'provenance': 529, 'tajwid': 9, journey: 184, audit: 130,
}
with zipfile.ZipFile(Path(sys.argv[1])) as z:
    assert not z.testzip()
    files = set(z.namelist())
    assert len(files) == len(z.namelist())
    assert not any(x.lower().endswith(('.webm', '.m4a', '.ogg')) or 'backup' in x.lower() for x in files)
    assert {x for x in files if x.endswith('.json')} == {'data/audio.json', 'data/syllables.json'}
    assert {'LICENSES.txt', 'QURAN-NOTICE.txt', 'README.fa.md', 'PILOT.fa.md', 'STATUS.fa.md'} <= files
    assert {x[:-4] for x in files if x.endswith('.csv')} == set(expected)
    tables = {}
    for key, count in expected.items():
        stream = io.StringIO(z.read(key + '.csv').decode('utf-8-sig'))
        header, *rows = csv.reader(stream)
        assert len(rows) == count, (key, len(rows))
        assert all(len(row) == len(header) for row in rows), key
        tables[key] = rows

    audio = {p for p in files if p.endswith('.mp3')}
    assert len(audio) == expected['audio']
    assert audio == {r[0] for r in tables['audio']} == {r[0] for r in tables['provenance']}
    assert all(p.startswith('audio/') and z.getinfo(p).file_size for p in audio)
    for key, i in [('finals', 5), ('delayed-listening', 3), ('spoken', 1)]:
        for row in tables[key]:
            if row[i]:
                assert 'audio/' + row[i] + '.mp3' in audio, (key, row[i])
    assert Counter((r[0], r[1]) for r in tables['finals']) == {
        (level, skill): 20 for level in ('L0', 'L1') for skill in 'RWGL'
    }
    assert {r[0] for r in tables['tajwid']} == {r[0] for r in tables['recitation']}
    for row in tables['recitation']:
        if row[0] == '1':
            assert row[3] in audio, row[:2]

    lessons = tables[journey]
    assert [r[:3] for r in lessons] == [r[:3] for r in tables['lessons']]
    assert len({r[2] for r in lessons}) == len(lessons)
    assert [(r[1], r[2], r[3]) for r in lessons if r[0] == 'L1'] == [
        (r[0], r[1], r[3]) for r in tables[audit]
    ], 'Rebuild the L1 audit after updating lessons'
    for row in lessons:
        for clip in filter(None, row[7].split(',')):
            assert 'audio/' + clip + '.mp3' in audio, clip
    print('OK', len(audio), 'recordings,', len(tables), 'CSV tables')
