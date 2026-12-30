"""Rebuild both offline L0 editions. Usage: python3 tools/export_l0.py DESTINATION"""
from pathlib import Path
import subprocess
import sys

root=Path(__file__).resolve().parents[1]
folder=Path(sys.argv[1]).resolve()
folder.mkdir(parents=True,exist_ok=True)
for command in [['tools/build_course.py'], ['build.py'], ['tools/l0_reader.py',folder/'Lisan-L0-Study.html']]:
    subprocess.run([sys.executable,*command],cwd=root,check=True)
app=(root/'Lisan.html').read_bytes()
assert app.count(b'<body>')==1
(folder/'Lisan-L0.html').write_bytes(app.replace(b'<body>',b'<body data-start="l0">',1))
