"""Loopback teaching adapter. No files served, uploads, writes or CORS."""
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs
from service import dispatch

HOST = '127.0.0.1'
PORT = 8765


def bad(message):
    return {'status': 400, 'body': {'error': message}}


def route_request(method, target):
    if type(target) is not str or len(target) > 2048:
        return bad('請求目標過長或型別錯誤')
    # Do not silently normalize control characters or absolute URLs.
    for char in target:
        if ord(char) <= 32 or ord(char) == 127:
            return bad('請求目標含空白或控制字元')
    try:
        parts = urlsplit(target)
    except ValueError:
        return bad('無法解析請求目標')
    if parts.scheme or parts.netloc or parts.fragment or not target.startswith('/'):
        return bad('只接受本站路徑與查詢字串')
    if parts.path != '/activity':
        return dispatch(method, parts.path, None)
    if method != 'GET':
        return dispatch(method, parts.path, None)
    try:
        query = parse_qs(parts.query, keep_blank_values=True,
                         strict_parsing=True, max_num_fields=4,
                         encoding='utf-8', errors='strict')
    except (ValueError, UnicodeError):
        return bad('查詢格式錯誤或欄位過多')
    if len(query) != 1 or 'people' not in query:
        return bad('需且只接受people參數')
    values = query['people']
    if len(values) != 1:
        return bad('people不可重複')
    return dispatch('GET', parts.path, values[0])


class ActivityHandler(BaseHTTPRequestHandler):
    # Keep the standard HTTP/1.0 connection lifecycle, not a production server.
    def respond(self):
        result = route_request(self.command, self.path)
        raw = json.dumps(result['body'], ensure_ascii=False).encode('utf-8')
        self.send_response(result['status'])
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(raw)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Connection', 'close')
        if result['status'] == 405:
            self.send_header('Allow', 'GET')
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(raw)
        self.close_connection = True

    def do_GET(self):
        self.respond()

    def do_POST(self):
        self.respond()

    def do_HEAD(self):
        self.respond()

    def do_PUT(self):
        self.respond()

    def do_DELETE(self):
        self.respond()

    def do_PATCH(self):
        self.respond()

    def do_OPTIONS(self):
        self.respond()


def main():
    server = ThreadingHTTPServer((HOST, PORT), ActivityHandler)
    print('Open http://127.0.0.1:8765/activity?people=3 ; Ctrl+C stops', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
