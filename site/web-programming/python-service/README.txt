Python服務邏輯：純函式參考
需求：Python 3；無第三方套件、不需pip、不開連接埠。
把service.py、demo.py、test_service.py放同資料夾。
用VS Code開啟資料夾→終端機→新增終端機。
Windows: py --version / py demo.py / py test_service.py
其他系統: python3 --version / python3 demo.py / python3 test_service.py
若已將Python3設為python，也可用python代替。
無Python請先讀課文/固定互動，或從https://www.python.org/downloads/安裝官方Python3。
不要用python -O執行測試：-O會停用assert。

dispatch(method, path, raw_people)是純函式路由模型，不是HTTP伺服器。
path為已拆出的路徑，不帶query；raw_people為已拆出的單一參數字串。
本模型並未解析網址、處理重複query、回傳HTTP標頭或序列化JSON。
固定活動容量20、已占8；查詢不扣除名額。fits是能否容納的快照，不是預約成功。
接受1–2個ASCII數字，值1至99；01視為1，空白/正負號/全形數字/小數拒絕。
路徑先判斷404，再方法405，再參數400；有效查詢200，即使fits為False。
若接HTTP，405需Allow: GET等正確標頭，還需框架、URL解析和JSON回應接線。
生產環境需可靠資料來源、並發/交易控制、權限與正式錯誤處理；此例均未實作。

延伸：將容量20改為10（reserved仍8），邊界人數2符合、3不符合；
remaining_seats(10,8)==2，dispatch('GET','/activity','3')仍200但fits=False。
同步更新與12席有關測試預期，不要只改程式不改測試。
