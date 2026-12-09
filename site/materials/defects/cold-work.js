'use strict';
(function(){
const seq=[
['起點',0,0,0,'尚未施力，沒有塑性應變。'],
['首次屈服',.10,100,0,'首次正向屈服；繼續拉伸才會累積塑性應變。'],
['預拉終點',.54,140,.40,'總應變 0.54% 分成可回復的 0.14% 與塑性 0.40%。'],
['卸載至零',.40,0,.40,'應力回到零，0.14% 的彈性應變已回復，0.40% 的永久應變仍在。'],
['同向再拉',.47,70,.40,'目前只彈性再載；塑性應變仍是 0.40%。'],
['回到舊最高應力',.54,140,.40,'回到預拉終點。再增加載重，就會繼續產生塑性應變。'],
['繼續塑性變形',.76,160,.60,'越過前一次最高應力，塑性應變由 0.40% 增到 0.60%。']];
const gx=e=>46+e*293,gy=s=>157-s*.70;
function chart(k){let a=['<g fill="none" stroke="#526c60" stroke-width="1.5"><path d="M46 25v132h240"/></g><g fill="#234139" font-size="13"><text x="14" y="17">拉應力（MPa）</text><text x="111" y="198">總應變（%）</text></g>'];for(const e of [0,.2,.4,.6,.8]){let x=gx(e);a.push('<path d="M'+x+' 157v4" stroke="#536960"/><text x="'+x+'" y="178" font-size="13" text-anchor="middle" fill="#345046">'+e.toFixed(1)+'</text>');}for(const s of [0,50,100,150]){let y=gy(s);a.push('<path d="M42 '+y+'h4" stroke="#536960"/><text x="37" y="'+(y+4)+'" font-size="13" text-anchor="end" fill="#345046">'+s+'</text>');}
const coord=j=>gx(seq[j][1]).toFixed(2)+' '+gy(seq[j][2]).toFixed(2);
for(let i=1;i<=k;i++){const line='M'+coord(i-1)+'L'+coord(i),reload=i===4||i===5;if(reload)a.push('<path d="'+line+'" fill="none" stroke="#fffef7" stroke-width="3.2"/>');a.push('<path d="'+line+'" fill="none" stroke="'+(reload?'#295b83':i===3?'#8b4c28':'#285f4c')+'" stroke-width="'+(i===3?4.2:2.6)+'" '+(reload?'stroke-dasharray="4 3"':'')+'/>');}
a.push('<circle cx="'+gx(seq[k][1]).toFixed(2)+'" cy="'+gy(seq[k][2]).toFixed(2)+'" r="5.3" fill="#fff7d7" stroke="#703d23" stroke-width="2"/>');return a.join('');}
const cols={295:{0:'1.75',10:'1.74',60:'1.76'},4:{0:'0.0100',10:'0.0168',60:'0.0355'}};
const delta=(T,p)=>100*(+cols[T][p]/+cols[T][0]-1);
const judgeChoices={room:'295 K 的端點只差約 0.6%，和作者估計的每筆約 ±1% 精度相比很小；不能宣稱電阻率精確不變，也不能從這些值推出一條單調定律。',cold:'4 K 的 60% 壓下組相對未冷軋組約為 3.55 倍，差異遠大於報告的精度。這個比例不能搬到 295 K。',same:'屈服強度是開始（或依規定判準認定）明顯塑性變形時的應力，電阻率是材料對電流的阻礙，不是同一個物理量。'};
function judge(T,v){if(!v)return '先選目前溫度下支持的結論。';let key=+T===295?'room':'cold';return v===key?'判斷正確。'+judgeChoices[key]:'再比同溫資料。'+(v==='same'?judgeChoices.same:judgeChoices[key]);}
if(typeof module!=='undefined')module.exports={seq,gx,gy,chart,cols,delta,judge};if(typeof document==='undefined')return;const $=id=>document.getElementById(id);let k=2;function draw(){let a=seq[k];$('path').innerHTML=chart(k);$('stage').value=String(k);$('prev').disabled=!k;$('next').disabled=k===6;$('stage-note').textContent=a[0]+'：總應變 '+a[1].toFixed(2)+'%，應力 '+a[2]+' MPa，塑性應變 '+a[3].toFixed(2)+'%。'+a[4];}
$('stage').addEventListener('change',()=>{k=+$('stage').value;draw();});$('prev').addEventListener('click',()=>{if(k){k--;draw();}});$('next').addEventListener('click',()=>{if(k<6){k++;draw();}});
function read(){let T=+$('temperature').value,p=+$('reduction-percent').value,sign=delta(T,p)>0?'增加':delta(T,p)<0?'減少':'不變';$('values').textContent=T+' K、厚度壓下 '+p+'%：電阻率 '+cols[T][p]+' μΩ·cm。同溫未冷軋組為 '+cols[T][0]+' μΩ·cm。'+(p?'相對起點'+sign+'約 '+Math.abs(delta(T,p)).toFixed(1)+'%。':'這是比較的起點。');$('which').value='';$('feedback').textContent='';}
['temperature','reduction-percent'].forEach(id=>$(id).addEventListener('change',read));$('which').addEventListener('change',()=>{$('feedback').textContent='';});$('check').addEventListener('click',()=>{$('feedback').textContent=judge($('temperature').value,$('which').value);});['stage-controls','data-controls'].forEach(id=>$(id).hidden=false);draw();read();
})();
