本機HTTP接線：Python 3.10以上，僅標準庫。
解壓四檔到專用資料夾，VS Code開啟資料夾及終端機。
Windows: py --version ; py test_server.py ; py server.py
macOS/Linux: python3 --version ; python3 test_server.py ; python3 server.py
已有python指向Python3.10以上也可使用python。
測試不開socket；server.py才綁127.0.0.1:8765。Ctrl+C停止。
網址：http://127.0.0.1:8765/activity?people=3
若8765占用，只停止自己認得的舊實驗；不終止不明程式。
不要改成0.0.0.0，不要部署此教學伺服器上線。

前端課程網站的固定教具不是後端；正式HTTP測試需跑本機下載檔。
無上傳、無寫資料、無任意檔案服務、無CORS允許，GET不扣席次。
缺參數、空白、重複people、未知欄位均400；有效詢問13人仍200 fits false。
本例支援GET；對常見的POST/HEAD/PUT/DELETE/PATCH/OPTIONS回405及Allow: GET。
其他未實作方法由標準庫回501；低層非法HTTP可能由標準庫回HTML錯誤，不保證JSON。
HEAD即使錯誤也不傳本文。根路徑/與favicon.ico可回404，非啟動失敗。
網址片段#不由瀏覽器傳送；純函式拒絕fragment是額外防護。
只讀固定容量20、已占8；查詢可容納與預約成功是不同事。

Windows使用curl.exe，其他系統curl：
curl.exe -i "http://127.0.0.1:8765/activity?people=3"
curl.exe -i "http://127.0.0.1:8765/activity?people=3&people=4"
curl.exe -i -X POST "http://127.0.0.1:8765/activity?people=3"
curl.exe -I "http://127.0.0.1:8765/activity?people=3"
缺curl可用瀏覽器驗GET，405可由python測試驗證，不宣稱做過實際POST。

延伸把/activity路徑改為/seats：修改service.dispatch的路徑判斷，
server.route_request的路徑判斷，以及測試中有效路徑；不改404反例。
舊/activity此時應404，新/seats?people=3應200；輸入契約與405仍要成立。
