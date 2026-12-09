'use strict';
const samples={
 valid:{input:'GET /activity/?people=3',steps:['config.urls匹配activity/，交給app.urls','app.urls剩餘空路徑 → activity(request)','request.GET.getlist("people")得到["3"]','純邏輯 → JsonResponse'],result:'200 · remaining=12 · fits=true'},
 duplicate:{input:'GET /activity/?people=3&people=4',steps:['路由相同，仍進activity view','getlist保留兩個值["3","4"]','重複參數拒絕，不挑第一個或最後一個'],result:'400 · people不可重複'},
 slash:{input:'GET /activity?people=3',steps:['此契約要求尾斜線','APPEND_SLASH=False，不自動導向','沒有匹配到view'],result:'404 · 本頁不保證此錯誤本文是JSON'},
 method:{input:'POST /activity/?people=3',steps:['URL匹配後進入view','方法不是GET','不進入業務查詢，也不建立報名'],result:'405 · Allow: GET'},
 full:{input:'GET /activity/?people=13',steps:['人數13合法','剩12席，13人放不下','查詢成功，不是預約失敗交易'],result:'200 · remaining=12 · fits=false'}
};
document.getElementById('run').addEventListener('click',function(){
 const s=samples[document.getElementById('case').value];
 document.getElementById('request').textContent=s.input;
 const list=document.getElementById('steps');list.replaceChildren();
 for(const text of s.steps){const li=document.createElement('li');li.textContent=text;list.append(li);}
 document.getElementById('result').textContent=s.result;
});
