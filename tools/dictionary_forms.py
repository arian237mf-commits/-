"""Build the offline word-to-entry index from the six bundled Arabic texts."""
import base64
import collections
import gzip
import json
from pathlib import Path
import re
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'data/dictionary.js'
DEST = ROOT / 'data/dictionary-forms.js'
MARKS = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640]')
LETTERS = str.maketrans('یىکأإآٱ', 'ييكاااا')
TOKEN = re.compile('[ء-غف-ي]{2,}')


def unpack(blob):
    return json.loads(gzip.decompress(base64.b64decode(blob)))


def make_index(source):
    # Two-letter shards let phones open only a fraction of the index per lookup.
    shards = collections.defaultdict(dict)
    i = 0
    for chunk in source['chunks']:
        for text in unpack(chunk):
            plain = MARKS.sub('', unicodedata.normalize('NFC', text)).translate(LETTERS)
            for token in set(TOKEN.findall(plain)):
                key = re.sub('^[وف]?ال(?=..)', '', token)[:2]
                shards[key].setdefault(token, []).append(i)
            i += 1
    if i != len(unpack(source['index'])):
        raise ValueError('Dictionary entry offsets changed')
    for entries in shards.values():
        for ids in entries.values():
            for j in range(len(ids)-1, 0, -1):
                ids[j] -= ids[j-1]
    return shards


def main():
    data = json.loads(SOURCE.read_text(encoding='utf-8').removeprefix('window.MUAJAM='))
    shards = make_index(data)
    print(sum(map(len, shards.values())), 'written forms in', len(shards), 'shards')
    prefix = 'window.MUAJAM_FORMS='
    if '--check' in sys.argv:
        packed = json.loads(DEST.read_text(encoding='utf-8').removeprefix(prefix))
        if packed.keys() != shards.keys() or any(unpack(packed[k]) != v for k, v in shards.items()):
            sys.exit('Stale search index. Run python3 tools/dictionary_forms.py')
        return
    packed = {}
    for key, entries in sorted(shards.items()):
        raw = json.dumps(entries, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
        packed[key] = base64.b64encode(gzip.compress(raw, compresslevel=6, mtime=0)).decode()
    DEST.write_text(prefix + json.dumps(packed, ensure_ascii=False) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
