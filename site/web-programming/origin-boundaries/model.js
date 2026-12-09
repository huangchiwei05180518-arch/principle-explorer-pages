"use strict";
function compareOrigins(a,b){
 const x=new URL(a),y=new URL(b);
 if(!['http:','https:'].includes(x.protocol)||!['http:','https:'].includes(y.protocol)) throw new Error('本練習只比較 http/https');
 return {same:x.origin===y.origin,left:x.origin,right:y.origin};
}
const scenarios={
 plain:{steps:['送出 GET 到另一來源','伺服器回 200，但沒有允許來源標頭','瀏覽器不把回應交給程式'],result:'請求可能已送達；程式不能讀取本文。不是 HTTP 200 就一定能讀。'},
 allowed:{steps:['送出 GET 到另一來源','伺服器回 200，允許此頁來源','程式取得回應，接著檢查 HTTP、JSON 與欄位'],result:'允許讀取不等於資料一定正確，也不等於已登入。'},
 preflight:{steps:['自訂 X-Lab 標頭觸發 OPTIONS 預檢','預檢缺少允許 X-Lab 的回應標頭','瀏覽器不送出後續 GET'],result:'這次停在預檢；不要混同沒有預檢的 GET 已送達。'},
 opaque:{steps:['以 no-cors 發出符合限制的跨來源 GET','瀏覽器給程式 opaque（不透明）回應','程式看見 status 0，不能讀本文或一般回應標頭'],result:'no-cors 不是解除權限的開關，不能拿來讀 JSON。'}
};
