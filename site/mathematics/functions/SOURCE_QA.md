# 函數與映射候選

## 實讀來源
本機 MIT_6.042J_Fall2005/download_20261116_A/course/static_resources/284b2a98a400a3f3608fef9d1be01ebc_ln2.pdf，Week 2 §3.5 PDF pp11–14：函數、domain/codomain/graph、total/injective/surjective/bijective、像及有限Mapping Rule。PyMuPDF實讀；本篇採全函數慣例，不照抄部分函數定義，亦不沿用該講義搜尋位置奇偶例子。
173cd272b3b35d2c1998e996104e86f9_ln4.pdf §1.2–1.3（PDF p2）像、原像與滿射。原創補證合成、逆函數與原像集合恆等式。
現行 partial-orders 頁面與版型已讀；承接關係而非重寫偏序。後續來源逐章深度比對不宣稱全書完成。

## 範圍與檔案
index.html 7節、9道完整解答；style.css 沿既有米白深綠版型；model.mjs 純函數；app.mjs SVG箭頭與checkbox配對；test.mjs。
互動每次勾選、改對應域、重設都清舊檢查提示，保留未命中節點；非法關係不標單/滿射。文字替代配對清單與原生鍵盤操作。

## 待父代理核驗
已執行 node test.mjs 通過：3×3全部512關係（27全函數、6雙射）與0≤兩邊大小≤3全部關係，逆函數雙向合成、原像往返性質、無效與空集合邊界；node --check app.mjs通過。瀏覽器桌面/390px、鍵盤、回饋變更待實測；真觸控未測；未整合未發布，GitHub未操作。

## 整合
新增 /mathematics/functions/；課程registry由父代理決定單元歸屬，候選只返回 /courses/#discrete-math。連結現有logic-proof/sets/relations/partial-orders。沒有修改共享checkout。建議把前篇偏序文末續讀接入本篇；不承諾未製作的下一篇。
