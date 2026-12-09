"""In-process tests: no sockets/listeners; wire bytes supplied by a test double."""
import io
import json
import unittest
from server import ActivityHandler, route_request


class MemoryConnection:
    def __init__(self, request):
        self.incoming = io.BytesIO(request)
        self.outgoing = bytearray()

    def makefile(self, mode, buffering=-1):
        return self.incoming

    def sendall(self, data):
        self.outgoing.extend(data)


class QuietHandler(ActivityHandler):
    def log_message(self, format, *args):
        pass


def exchange(method, target):
    request = (method + ' ' + target + ' HTTP/1.0\r\nHost: 127.0.0.1:8765\r\n\r\n').encode('ascii')
    connection = MemoryConnection(request)
    QuietHandler(connection, ('127.0.0.1', 12345), None)
    return bytes(connection.outgoing)


class ContractTests(unittest.TestCase):
    def test_valid_and_boundaries(self):
        for raw, fits in [('1', True), ('12', True), ('13', False), ('99', False), ('01', True)]:
            result = route_request('GET', '/activity?people=' + raw)
            self.assertEqual(result['status'], 200)
            self.assertEqual(result['body']['fits'], fits)
            self.assertEqual(result['body']['remaining'], 12)

    def test_missing_blank_duplicate_unknown(self):
        for target in ['/activity', '/activity?people=', '/activity?people',
                       '/activity?people=3&people=4', '/activity?people=3&x=1',
                       '/activity?x=3', '/activity?people=0', '/activity?people=100',
                       '/activity?people=%203', '/activity?people=+3',
                       '/activity?people=%EF%BC%93', '/activity?people=%FF',
                       '/activity?people=1&x=1&y=1&z=1&a=1',
                       'https://example.test/activity?people=3', '/activity#x', '/activity\n']:
            self.assertEqual(route_request('GET', target)['status'], 400, target)
        self.assertEqual(route_request('GET', '/activity?people=%33')['status'], 200)

    def test_routing_and_methods(self):
        self.assertEqual(route_request('GET', '/../../secret')['status'], 404)
        self.assertEqual(route_request('GET', '/')['status'], 404)
        for method in ['POST', 'HEAD', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']:
            self.assertEqual(route_request(method, '/activity?people=3')['status'], 405)
        self.assertEqual(route_request('POST', '/missing')['status'], 404)

    def test_wire_json_length(self):
        wire = exchange('GET', '/activity?people=3')
        header, body = wire.split(b'\r\n\r\n', 1)
        self.assertIn(b'200 OK', header)
        self.assertIn(b'Content-Type: application/json; charset=utf-8', header)
        self.assertIn(('Content-Length: ' + str(len(body))).encode(), header)
        self.assertNotIn(b'Access-Control-Allow-Origin', header)
        self.assertEqual(json.loads(body)['title'], '週六觀星')

    def test_405_allow_and_head(self):
        header, body = exchange('POST', '/activity?people=3').split(b'\r\n\r\n', 1)
        self.assertIn(b'405 Method Not Allowed', header)
        self.assertIn(b'Allow: GET', header)
        self.assertIn('只接受GET', json.loads(body)['error'])
        header, body = exchange('HEAD', '/activity?people=3').split(b'\r\n\r\n', 1)
        self.assertIn(b'405 Method Not Allowed', header)
        self.assertEqual(body, b'')

    def test_repeat_does_not_book(self):
        first = route_request('GET', '/activity?people=3')
        first['body']['remaining'] = 0
        self.assertEqual(route_request('GET', '/activity?people=3')['body']['remaining'], 12)


if __name__ == '__main__':
    unittest.main()
