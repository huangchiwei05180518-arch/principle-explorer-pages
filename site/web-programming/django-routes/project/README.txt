隔離環境與Django路由・完整參考候選
驗證界線：2026-11-18雲端Linux獨立環境已實裝Django5.2.19，check、6項框架測試、真HTTP與runserver啟停通過；Windows實機未驗。
另已完成桌面與340px瀏覽器固定互動測試；它只示範契約，不取代框架與真HTTP測試。

目錄：manage.py、requirements.txt、config/、activities/。
需求：本專案鎖定組合使用Python3.11以上。Django5.2本身支援3.10以上，
但這份asgiref3.13.0要求3.11，所以專案起點提高，不是任意降低套件條件。
官方PyPI核對：Django5.2.19，asgiref3.13.0，sqlparse0.6.1，Windows tzdata2026.6。
這是精確版本快照，沒有雜包，不是帶hash的可驗證離線映像；安裝需網路。

Windows PowerShell，先確認python --version。
若python可用：python -m venv .venv
若python不可用但py --version有效，才以py替代；py launcher存在不保證有解譯器。
以下均直接指定虛擬環境python，不需要Activate.ps1，不更改執行政策：
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m django --version
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py test activities
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8766 --noreload

macOS/Linux：python3 --version，確認3.11以上。
python3 -m venv .venv
./.venv/bin/python -m pip install -r requirements.txt
./.venv/bin/python -m django --version
./.venv/bin/python -m pip check
./.venv/bin/python manage.py check
./.venv/bin/python manage.py test activities
./.venv/bin/python manage.py runserver 127.0.0.1:8766 --noreload

上述供讀者在自己的獲准環境重現；作者測試為雲端Linux，不代表你的電腦已驗證。若安裝未授權，停在靜態閱讀。
不得用全域pip install代替；不得為了通過而pip freeze整個既有環境。
Python venv並不是惡意程式沙箱。套件必須來自可信官方套件來源。

瀏覽器：http://127.0.0.1:8766/activity/?people=3
注意尾斜線；/activity沒有斜線回404，不自動重新導向。
13人仍200 fits false，0或缺值或重複people回400。GET不扣席次。
POST/PUT/PATCH/DELETE/OPTIONS到活動路徑回405及Allow: GET；HEAD405無本文。
根路徑/與其他未知路徑404可能是HTML，不保證所有錯誤JSON。
停止：服務終端Ctrl+C；8766被占時不終止未知程序。

無資料庫、登入、session、上傳、寫入或CORS。沒有migrate步驟，不建立db.sqlite3。
SECRET_KEY為公開教學常值，未用於帳號或簽章；不可搬到正式環境。
未設CSRF中介層因沒有可接受的寫入方法；新增寫入前需另設完整CSRF/認證/權限。
runserver只綁127.0.0.1；不可改0.0.0.0或當正式部署。

延伸：將外部路徑activity/改為seats/，修改config/urls.py的前綴。
不改activities的空路徑，不改純service.py的內部契約/activity。
更新reverse('activity')預期為/seats/及測試請求路徑；原/activity/應404。
view名稱及name='activity'可保留，因為URL名字不是外部路徑字串。
