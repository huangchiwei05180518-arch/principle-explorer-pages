from django.db import models

class ActivityRecord(models.Model):
    code = models.CharField(max_length=24, primary_key=True)
    title = models.CharField(max_length=80)
    location = models.CharField(max_length=80)
    class Meta:
        ordering = ['code']
