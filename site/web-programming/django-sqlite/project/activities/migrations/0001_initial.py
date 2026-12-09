from django.db import migrations, models

class Migration(migrations.Migration):
    initial = True
    dependencies = []
    operations = [migrations.CreateModel(
        name='ActivityRecord',
        fields=[
            ('code', models.CharField(max_length=24, primary_key=True, serialize=False)),
            ('title', models.CharField(max_length=80)),
            ('location', models.CharField(max_length=80)),
        ],
        options={'ordering': ['code']},
    )]
