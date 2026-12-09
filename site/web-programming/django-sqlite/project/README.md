# Django teaching data → SQLite
Use a NEW extracted directory. This is a local educational application, not production.
Python 3.11+ and Django 5.2.x. Install requirements.txt inside an isolated venv.
Windows: .\.venv\Scripts\python.exe (Linux/macOS: ./.venv/bin/python).
Run in the directory containing manage.py:
1. python manage.py check
2. python manage.py migrate
3. python manage.py seed_demo
4. python manage.py test activities
5. python manage.py runserver 127.0.0.1:8766 --noreload

Open http://127.0.0.1:8766/activity/saved/
Stop with Ctrl+C and restart without seed_demo: the same records remain.
The SQLite file is teaching.sqlite3 beside manage.py; do not commit/share it.
No production data, login, admin, sessions or POST endpoints. The public example SECRET_KEY is not a credential and MUST NOT be reused in production.
Old routes preserved: /activity/?people=3 and /activity/board/?case=normal.
seed_demo restores only moon/stars and preserves all other codes. Repeated runs do not duplicate these records.
Initial migration is included; do not create a second initial migration.
Tests use a separate temporary test database; do not delete your own file to test empty state.
Verified in an isolated Linux environment with Django 5.2.19: check, migration consistency, 17 framework tests, repeat seed and cross-process SQLite persistence passed. Eleven real WSGI/loopback HTTP cases passed; the listener was stopped and its port released. This is not a Windows, manage.py runserver, or real-device UI verification.
