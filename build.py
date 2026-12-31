"""Build Lisan.html (one offline file) and sw.js (offline cache for the hosted copy). Standard library only."""
import base64, gzip, hashlib, json, re, sys
from mimetypes import guess_type
from pathlib import Path

R = Path(__file__).resolve().parent
rd = lambda n: (R / n).read_text(encoding="utf-8")
uri = lambda p, m: f"data:{m};base64," + base64.b64encode((R / p).read_bytes()).decode()
html = rd("index.html")
asset_urls = re.compile(r"""url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)""")
assets = []


def inline_css_asset(match):
    path = next(group for group in match.groups() if group is not None)
    if path.startswith(("data:", "#")):
        return match[0]
    mime, _ = guess_type(path)
    if mime is None:
        raise ValueError(f"Unknown CSS asset type: {path}")
    assets.append(path)
    return f"url({uri(path, mime)})"


css = asset_urls.sub(inline_css_asset, rd("style.css"))
assets = list(dict.fromkeys(assets))
html = html.replace('<link rel="stylesheet" href="style.css">', "<style>" + css + "</style>")
html = html.replace('<link rel="manifest" href="manifest.webmanifest">\n', "")
manifest = json.loads(rd("manifest.webmanifest"))
for path in ["icon.svg", *re.findall(r'href="(vendor/lisan/[^"]+\.png)"', html)]:
    html = html.replace(f'href="{path}"', f'href="{uri(path, guess_type(path)[0])}"')
share = "vendor/lisan/share.png"
html = html.replace(f'<meta property="og:image" content="{share}">\n', "")
installation = [*(icon["src"] for icon in manifest["icons"]), "vendor/lisan/favicon-32.png",
                "vendor/lisan/apple-touch-icon.png", share]
catalog = json.loads(rd("data/lisan-art.js").removeprefix("window.LISAN_ART = "))
art = {
    key: [guess_type(path)[0], base64.b64encode(gzip.compress((R / path).read_bytes(), compresslevel=6, mtime=0)).decode()]
    for key, (path, _, _) in catalog["files"].items()
}
inline = {p.stem: uri(f"audio/{p.name}", "audio/mpeg") for p in sorted((R / "audio").glob("*.mp3"))}
pdf = {"lib": uri("vendor/pdf.min.mjs", "text/javascript"), "worker": uri("vendor/pdf.worker.min.mjs", "text/javascript")}
payloads = {
    "vendor/fflate.js": "<script>window.AUDIO_INLINE=" + json.dumps(inline) + ";window.PDF_INLINE=" + json.dumps(pdf) + "</script>\n",
    "data/lisan-art.js": "<script>window.LISAN_ASSETS=" + json.dumps(art) + "</script>\n",
}
names = re.findall(r'<script src="(.*?)"></script>', html)
for n in names:
    code = rd(n).replace("</script", "<\\/script").replace("<!--", "<\\!--")
    html = html.replace(f'<script src="{n}"></script>', payloads.get(n, "") + "<script>" + code + "</script>")
html += "\n<!--\n" + rd("LICENSES.txt").replace("--", "- -") + "\n-->\n"
portable = R / "Lisan.html"
if "--check" in sys.argv:
    # Python/zlib versions can produce different gzip headers or streams.
    # Compare the decoded artwork and every other byte of the actual download.
    def unpack(source):
        start = source.index("<script>window.LISAN_ASSETS=") + len("<script>window.LISAN_ASSETS=")
        stop = source.index("</script>", start)
        images = json.loads(source[start:stop])
        return (source[:start], source[stop:], {
            key: (mime, hashlib.sha256(gzip.decompress(base64.b64decode(data))).digest())
            for key, (mime, data) in images.items()
        })

    if not portable.is_file():
        sys.exit("Run python3 build.py before checking the local release file.")
    previous = portable.read_text(encoding="utf-8")
    if previous != html and unpack(previous) != unpack(html):
        sys.exit("Lisan.html is stale. Rebuild with python3 build.py.")
    if portable.stat().st_size >= 2 * 1024 ** 3:
        sys.exit("Portable file must be smaller than the GitHub Releases asset limit of 2 GiB.")
else:
    portable.write_text(html, encoding="utf-8", newline="\n")

files = list(dict.fromkeys([
    "index.html", "style.css", "manifest.webmanifest", *installation, *names, *assets,
    *(path for path, _, _ in catalog["files"].values()),
    "vendor/pdf.min.mjs", "vendor/pdf.worker.min.mjs",
    *(f"audio/{p.name}" for p in sorted((R / "audio").glob("*.mp3"))),
]))
version = hashlib.sha256(b"".join((R / f).read_bytes() for f in [*files, "src/offline.js"])).hexdigest()[:12]
(R / "sw.js").write_text(f"""const V = 'lisan-{version}'
const FILES = {json.dumps(files)}
const AUDIO_DIGESTS = {json.dumps({f: hashlib.sha256((R / f).read_bytes()).hexdigest() for f in files if f.startswith('audio/')})}
{rd("src/offline.js")}""", encoding="utf-8")
print("Lisan.html", (R / "Lisan.html").stat().st_size, "version", version)
