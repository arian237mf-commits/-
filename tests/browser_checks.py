"""Run the browser suite against localhost and the portable file."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import sys
from threading import Thread

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(test, *args):
    print(f"Testing {test}", flush=True)
    subprocess.run([sys.executable, ROOT / "tests" / f"{test}.py", *args],
                   cwd=ROOT, check=True)


if __name__ == "__main__":
    if not (ROOT / "Lisan.html").is_file():
        sys.exit("Build Lisan.html with python3 build.py first.")
    previous = [Path(p).resolve(strict=True) for p in sys.argv[1:]]
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(ROOT))) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            for test in ("l0", "transfer", "production", "journey", "practicum", "words", "l2", "l3", "l4"):
                run(test, f"http://127.0.0.1:{server.server_port}/")
        finally:
            server.shutdown()
            worker.join()
    run("written")
    run("continuity", ROOT / "index.html", *previous)
