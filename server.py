import http.server
import os

PORT = 8123
os.chdir(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    # allow an immediate restart after Ctrl+C (the previous socket may still be
    # in TIME_WAIT); the plain socketserver.TCPServer used before would fail
    # with "Address already in use" when started again right away.
    allow_reuse_address = True


if __name__ == '__main__':
    with Server(("127.0.0.1", PORT), Handler) as httpd:
        print(f"Serving at http://127.0.0.1:{PORT}", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")
