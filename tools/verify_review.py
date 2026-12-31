"""Check the structure, audio references and separation of the teaching-only pack."""
from pathlib import Path
import csv,io,sys,zipfile
expected={'lessons':184,'recitation':42,'recording-queue':5,'finals':160,'cases':46,'recall':69,
          'delayed-listening':12,'spoken':25,'families':16,'phonemes':9,'passages':9,'transforms':7,'pilot':42}
with zipfile.ZipFile(Path(sys.argv[1])) as z:
    assert not z.testzip()
    files=set(z.namelist())
    assert len(files)==len(z.namelist())
    assert not any(x.endswith(('.webm','.m4a','.ogg')) or 'backup' in x.lower() for x in files)
    def rows(key):
        data=list(csv.reader(io.StringIO(z.read(key+'.csv').decode('utf-8-sig'))))
        assert all(len(r)==len(data[0]) for r in data),key
        return data[1:]
    for key,n in expected.items():
        assert len(rows(key))==n,(key,len(rows(key)))
    audio={p for p in files if p.endswith('.mp3')}
    assert audio=={r[0] for r in rows('audio')}=={r[0] for r in rows('provenance')}
    for key,i in [('finals',5),('delayed-listening',3),('spoken',1)]:
        for r in rows(key):
            if r[i]:
                assert 'audio/'+r[i]+'.mp3' in audio,(key,r[i])
    for r in csv.DictReader(io.StringIO(z.read('docs/content/learning-journey.csv').decode('utf-8-sig'))):
        for clip in filter(None,r['صوت کارت آغاز'].split(',')):
            assert 'audio/'+clip+'.mp3' in audio,clip
    print('OK',len(audio),'recordings,',len(expected),'review tables')
