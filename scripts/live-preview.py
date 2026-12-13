"""Build and serve only the reviewed storefront. Never serve the checkout."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from subprocess import run
import sys
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]


class Preview(SimpleHTTPRequestHandler):
    def list_directory(self, path):
        self.send_error(404)

    def end_headers(self):
        self.send_header('X-Robots-Tag', 'noindex, nofollow, noarchive')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--cloud', action='store_true', help='Bind on a private Cloud preview portal')
    args = parser.parse_args()
    with TemporaryDirectory() as tmp:
        site = Path(tmp) / 'site'
        def build(script, *params, cwd=root):
            run([sys.executable, root / 'scripts' / script, *params], cwd=cwd, check=True)
        build('check-catalog-backup.py')
        build('stage-public.py', site)
        build('build-thumbnails.py', cwd=site)
        build('stage-public.py', site, '--verify')
        host = '0.0.0.0' if args.cloud else '127.0.0.1'
        with ThreadingHTTPServer((host, 3000), partial(Preview, directory=str(site))) as server:
            print('Preview ready on port 3000', flush=True)
            server.serve_forever()
