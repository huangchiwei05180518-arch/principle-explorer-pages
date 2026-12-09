from django.test import SimpleTestCase, override_settings
from django.urls import resolve, reverse
from .service import remaining_seats


@override_settings(ALLOWED_HOSTS=['testserver', '127.0.0.1'])
class ActivityTests(SimpleTestCase):
    def test_route(self):
        self.assertEqual(reverse('activity'), '/activity/')
        self.assertEqual(resolve('/activity/').url_name, 'activity')
        self.assertEqual(self.client.get('/activity').status_code, 404)
        self.assertEqual(self.client.get('/').status_code, 404)

    def test_success_and_capacity(self):
        for people, fits in [('1', True), ('12', True), ('13', False), ('99', False), ('01', True)]:
            response = self.client.get('/activity/?people=' + people)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()['fits'], fits)
            self.assertEqual(response.json()['remaining'], 12)
            self.assertEqual(response['Content-Type'], 'application/json')
            self.assertEqual(response['Cache-Control'], 'no-store')
            self.assertNotIn('Access-Control-Allow-Origin', response)

    def test_parameter_errors(self):
        for query in ['', 'people=', 'people', 'people=0', 'people=100',
                      'people=-1', 'people=1.5', 'people=%EF%BC%93',
                      'people=3&people=4', 'people=3&x=1', 'x=3',
                      'people=1&a=1&b=1&c=1&d=1', 'people=' + '1' * 2049]:
            response = self.client.get('/activity/?' + query)
            self.assertEqual(response.status_code, 400, query)
            self.assertIn('error', response.json())

    def test_known_non_get_methods(self):
        for method in ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']:
            response = self.client.generic(method, '/activity/?people=3')
            self.assertEqual(response.status_code, 405)
            self.assertEqual(response['Allow'], 'GET')
            self.assertIn('error', response.json())
        response = self.client.head('/activity/?people=3')
        self.assertEqual(response.status_code, 405)
        self.assertEqual(response['Allow'], 'GET')
        self.assertEqual(response.content, b'')

    def test_no_booking_and_boolean_rejected(self):
        self.assertEqual(remaining_seats(0, 0), 0)
        with self.assertRaises(ValueError):
            remaining_seats(True, 0)
        first = self.client.get('/activity/?people=3').json()
        first['remaining'] = 0
        self.assertEqual(self.client.get('/activity/?people=3').json()['remaining'], 12)

    def test_unapproved_host(self):
        response = self.client.get('/activity/?people=3', HTTP_HOST='unapproved.invalid')
        self.assertEqual(response.status_code, 400)


@override_settings(ALLOWED_HOSTS=['testserver', '127.0.0.1'])
class TemplateTests(SimpleTestCase):
    def test_route_and_template(self):
        self.assertEqual(reverse('board'), '/activity/board/')
        response = self.client.get(reverse('board'))
        self.assertTemplateUsed(response, 'activities/board.html')
        self.assertContains(response, '外套')
        self.assertEqual(response['Content-Type'], 'text/html; charset=utf-8')
        self.assertEqual(response['Cache-Control'], 'no-store')
    def test_empty_and_condition(self):
        response = self.client.get('/activity/board/?case=empty')
        self.assertContains(response, '清單尚未公布')
        self.assertContains(response, '活動資訊尚未公布')
        self.assertNotContains(response, '外套')
    def test_escape(self):
        response = self.client.get('/activity/board/?case=literal')
        self.assertContains(response, '&lt;b&gt;觀星&lt;/b&gt; &amp; 月亮')
        self.assertContains(response, '&lt;script&gt;alert(1)&lt;/script&gt;')
        self.assertNotContains(response, '<script>')
        self.assertNotContains(response, '<b>觀星</b>')
    def test_bad_queries(self):
        for query in ['case=', 'case=unknown', 'case=normal&case=empty', 'x=1', 'a=1&b=2&c=3&d=4&e=5', 'case='+'x'*300]:
            self.assertEqual(self.client.get('/activity/board/?'+query).status_code, 400)
    def test_methods_and_slash(self):
        self.assertEqual(self.client.get('/activity/board').status_code, 404)
        response = self.client.post('/activity/board/')
        self.assertEqual(response.status_code, 405)
        self.assertEqual(response['Allow'], 'GET')
        self.assertEqual(self.client.head('/activity/board/').content, b'')
