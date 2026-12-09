"""Teaching only: fixed loopback fixtures; no credentials, arbitrary proxy or writes."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
CLIENT=Path(__file__).with_name('client.html').read_bytes()
DATA=json.dumps({'title':'星空觀察夜','seats':12},ensure_ascii=False).encode()
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.server.server_port==8000 and self.path=='/':
            self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.end_headers();self.wfile.write(CLIENT)
        elif self.server.server_port==8001 and self.path in ('/allow','/deny','/preflight'):
            self.send_response(200);self.send_header('Content-Type','application/json; charset=utf-8')
            if self.path=='/allow': self.send_header('Access-Control-Allow-Origin','http://127.0.0.1:8000')
            self.end_headers();self.wfile.write(DATA)
        else: self.send_error(404)
    def do_OPTIONS(self):
        self.send_response(204);self.end_headers() # deliberately no CORS permission
if __name__=='__main__':
    front=api=None
    try:
        front=ThreadingHTTPServer(('127.0.0.1',8000),Handler)
        api=ThreadingHTTPServer(('127.0.0.1',8001),Handler)
        Thread(target=api.serve_forever,daemon=True).start()
        print('Open http://127.0.0.1:8000/ ; Ctrl+C to stop',flush=True)
        front.serve_forever()
    except KeyboardInterrupt: pass
    finally:
        if front: front.server_close()
        if api: api.shutdown();api.server_close()
