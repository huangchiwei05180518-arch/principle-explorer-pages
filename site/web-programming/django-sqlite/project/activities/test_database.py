from io import StringIO
from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.test import TestCase, override_settings
from .models import ActivityRecord

@override_settings(ALLOWED_HOSTS=['testserver', '127.0.0.1'])
class DatabaseTests(TestCase):
    def seed(self):
        call_command('seed_demo', stdout=StringIO())
    def test_empty(self):
        response = self.client.get('/activity/saved/')
        self.assertContains(response, '還沒有活動')
    def test_seed_repeat(self):
        self.seed()
        self.seed()
        self.assertEqual(ActivityRecord.objects.count(), 2)
        self.assertEqual(ActivityRecord.objects.get(pk='moon').title, '月面觀察')
    def test_seed_preserves_other_records(self):
        ActivityRecord.objects.create(code='third', title='第三場', location='教室')
        self.seed()
        self.assertEqual(ActivityRecord.objects.count(), 3)
    def test_primary_key_unique(self):
        self.seed()
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                ActivityRecord.objects.create(code='moon', title='另一場', location='教室')
    def test_read_only_sorted_and_escape(self):
        self.seed()
        ActivityRecord.objects.create(code='a', title='<script>alert(1)</script>', location='<b>教室</b>')
        response = self.client.get('/activity/saved/')
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, '&lt;script&gt;alert(1)&lt;/script&gt;')
        self.assertNotContains(response, '<script>')
        self.assertEqual(response['Cache-Control'], 'no-store')
        self.assertLess(response.content.index(b'alert'), response.content.index(b'moon'))
        self.assertEqual(ActivityRecord.objects.count(), 3)
    def test_reject_queries_methods(self):
        self.seed()
        self.assertEqual(self.client.get('/activity/saved/?x=1').status_code, 400)
        for method in ['POST','PUT','PATCH','DELETE','OPTIONS','HEAD']:
            r = self.client.generic(method, '/activity/saved/')
            self.assertEqual(r.status_code, 405)
            self.assertEqual(r['Allow'], 'GET')
        self.assertEqual(ActivityRecord.objects.count(), 2)
        self.assertEqual(self.client.get('/activity/saved').status_code, 404)
