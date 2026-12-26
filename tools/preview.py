"""Build the site and show it on this computer: python tools/preview.py, then open http://localhost:8000

Works like "python -m http.server", but also accepts the two forms, so the whole order can be tried here.
What is typed into a form is thrown away: no email is sent. Only Netlify sends the emails.
Changed a file? Run python tools/make-deploy.py in another window and reload the page.
"""
import subprocess
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PORT = 8000


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        found = Path(super().translate_path(path))
        page = found.with_name(found.name + ".html")
        return str(page if not found.exists() and page.is_file() else found)  # Netlify too serves /om from om.html

    def do_POST(self):
        self.rfile.read(int(self.headers.get("Content-Length", 0)))
        self.do_GET()  # Netlify too answers with the page named in the form's action

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # always show the latest change
        super().end_headers()


class Server(ThreadingHTTPServer):
    allow_reuse_address = False  # on Windows, True lets two previews share the port and answer at random


if __name__ == "__main__":
    if subprocess.run([sys.executable, str(ROOT / "tools" / "make-deploy.py")]).returncode:
        raise SystemExit(1)
    try:
        server = Server(("127.0.0.1", PORT), partial(Handler, directory=str(ROOT / "deploy")))
    except OSError:
        raise SystemExit(f"Port {PORT} is busy. Is another preview already running?")
    print(f"Open http://localhost:{PORT} and stop with Ctrl+C", flush=True)
    server.serve_forever()
