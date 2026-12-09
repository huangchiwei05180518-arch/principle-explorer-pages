'use strict';
const examples={
 ok:{request:'GET /activity?people=3',steps:['拆出路徑/activity與query people=3','parse_qs得到people: ["3"]，恰好一個值','純邏輯回remaining=12、fits=True','字典編成JSON，再轉UTF-8位元組'],response:'200 OK\nContent-Type: application/json; charset=utf-8\n\n{"title":"週六觀星","remaining":12,"requested":3,"fits":true}'},
 missing:{request:'GET /activity',steps:['路徑正確','query為空','缺少people → 不呼叫名額計算'],response:'400 Bad Request\n\n{"error":"需且只接受people參數"}'},
 duplicate:{request:'GET /activity?people=3&people=4',steps:['parse_qs保留兩個值：["3","4"]','不選第一個，也不選最後一個','拒絕模糊輸入'],response:'400 Bad Request\n\n{"error":"people不可重複"}'},
 method:{request:'POST /activity?people=3',steps:['do_POST被標準庫呼叫','路徑存在但不支援POST','不讀取上傳、不寫資料'],response:'405 Method Not Allowed\nAllow: GET\n\n{"error":"此模型只接受GET"}'},
 head:{request:'HEAD /activity?people=3',steps:['do_HEAD接到請求','本教具不支援HEAD查詢，回405','依HEAD規則只傳標頭，不傳錯誤本文'],response:'405 Method Not Allowed\nAllow: GET\n\n（沒有本文）'}
};
document.getElementById('run').addEventListener('click',function(){
 const x=examples[document.getElementById('case').value];
 document.getElementById('request').textContent=x.request;
 const list=document.getElementById('steps');list.replaceChildren();
 for(const text of x.steps){const li=document.createElement('li');li.textContent=text;list.append(li);}
 document.getElementById('response').textContent=x.response;
});
