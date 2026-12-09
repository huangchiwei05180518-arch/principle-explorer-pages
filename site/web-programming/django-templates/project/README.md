# Django 模板與 HTML 回應
獨立教學專案；不要覆蓋原作業。Python3.11+，沿用前篇精確依賴快照。
在允許安裝的環境建立venv，再 pip install -r requirements.txt。
Windows直接使用 .\.venv\Scripts\python.exe；Linux用 ./.venv/bin/python。
依序執行 manage.py check、manage.py test activities、manage.py runserver 127.0.0.1:8766 --noreload。
開 http://127.0.0.1:8766/activity/board/ ，另測 ?case=empty 與 ?case=literal。
原 /activity/?people=3 JSON 仍保留。無資料庫、登入、POST寫入或報名。
公開教學SECRET_KEY不可當正式秘密。只綁loopback；結束Ctrl+C，不停止別人的程序。
本專案已在隔離雲端 Linux、Django 5.2.19 完成 check、11 項框架測試與 10 個真 loopback HTTP 案例；監聽器已關閉並確認埠釋放。Windows 實機、實體手機及公開後端未驗證。頁內固定展示不是框架測試。
