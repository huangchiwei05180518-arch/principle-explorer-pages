from http.server import BaseHTTPRequestHandler, HTTPServer

class HelloHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        raw = '你好，瀏覽器！'.encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        self.send_header('Content-Length', str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

if __name__ == '__main__':
    with HTTPServer(('127.0.0.1', 8765), HelloHandler) as server:
        print('開啟 http://127.0.0.1:8765/；Ctrl+C 停止')
        server.serve_forever()
