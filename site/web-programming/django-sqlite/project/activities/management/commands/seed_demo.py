from django.core.management.base import BaseCommand
from django.db import transaction
from activities.models import ActivityRecord

class Command(BaseCommand):
    help = 'Create or restore two fixed teaching records; never delete other records.'
    @transaction.atomic
    def handle(self, *args, **options):
        for code, title, location in [
            ('moon', '月面觀察', '校園廣場'),
            ('stars', '星座辨認', '校園廣場'),
        ]:
            ActivityRecord.objects.update_or_create(
                code=code, defaults={'title': title, 'location': location})
        self.stdout.write('Demo records ready: moon, stars')
