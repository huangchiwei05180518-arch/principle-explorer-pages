(()=>{'use strict';
const kB=8.617333262e-5,energy=.80;
const notes={
ideal:['ok','紀錄甲：12 個正常位置均有 A；位置之間沒另畫原子。','四個原子之間本來就可能留有間隙；名單裡沒有位置空著。'],
vac:['vac','紀錄乙：第 2 排第 3 欄沒有原子，其餘正常位點有 A；位置之間沒另畫原子。','正常位點只佔了 11 個，少的是本應有 A 的第 2 排第 3 欄。沒有觀察到其他原子擠在間隙。'],
self:['self','紀錄丙：12 個正常位置都有 A；第 2、3 排與第 2、3 欄之間另有 A。','全部正常位點都已佔據，位於間隙的額外 A 和母體同種。局部視窗共有 13 顆 A。'],
sub:['sub','紀錄丁：第 2 排第 3 欄由菱形 B 佔據，其他 11 個正常位點有 A；間隙未見原子。','名單裡的第 2 排第 3 欄並未空著，只是佔據者由 A 改成 B。'],
pair:['pair','紀錄戊：第 2 排第 3 欄沒有原子；第 2、3 排與第 2、3 欄之間另有 A；其餘正常位點有 A。','11 個正常位點的 A 加上 1 個在間隙的 A，總數仍是 12，但空位和自間隙各一。']};
const atom=(x,y,b=false)=>b?'<g><path d="M'+x+' '+(y-16)+'l16 16 -16 16 -16 -16Z" fill="#815924"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="white" font-size="15">B</text></g>':'<g><circle cx="'+x+'" cy="'+y+'" r="14" fill="#326253"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="white" font-size="15">A</text></g>';
function geometry(s){let marks='';for(let row=0;row<3;row++)for(let col=0;col<4;col++){let chosen=row===1&&col===2;if(chosen&&(s==='vac'||s==='pair'))continue;marks+=atom(57+63*col,53+48*row,chosen&&s==='sub')}if(s==='self'||s==='pair')marks+=atom(151.5,125);return marks}
function guides(){let b='';for(let row=0;row<3;row++)for(let col=0;col<4;col++)b+='<circle cx="'+(57+63*col)+'" cy="'+(53+48*row)+'" r="19" stroke="#5b7567" stroke-width="1.4" stroke-dasharray="3 3" fill="none"/>';return b}
function sample(t,n){const f=Math.exp(-energy/(kB*t)),num=n*f;return {f,num,rate:num<1?'a':num<10?'b':num<100?'c':'d'}}
const siteFeedback=(s,g)=>!g?'先選一個判斷，再核對。':(g===notes[s][0]?'判斷正確。':'再用位點名單檢查。')+notes[s][2];
const sup=n=>String(n).split('').map(c=>({'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'}[c])).join('');
function sci(v){const [m,e]=v.toExponential(2).split('e');return m+'×10'+sup(Number(e));}
function countReply(t,n,g){if(!g)return '先估一個範圍，再核對。';let {f,num,rate}=sample(t,n);return (g===rate?'估對了。':'再比較數量級。')+'在 '+t+' K，分率約為 '+sci(f)+'；乘 '+sci(n)+' 個正常位點，平均約 '+(num<1000?Number(num.toPrecision(3)).toString():sci(num))+' 個空位。';}
if(typeof module!=='undefined'&&module.exports)module.exports={notes,geometry,guides,sample,siteFeedback,countReply,sci,kB};if(typeof document==='undefined')return;const el=id=>document.getElementById(id),s=el('site-sample'),sg=el('site-guess'),guide=el('show-guide'),temp=el('temp'),size=el('size'),cg=el('count-guess');
function resetSite(){el('site-atoms').innerHTML=geometry(s.value);el('site-observation').textContent=notes[s.value][1];sg.value='';el('site-feedback').textContent=''}
function resetCount(){cg.value='';el('count-feedback').textContent=''}
s.addEventListener('change',resetSite);sg.addEventListener('change',()=>el('site-feedback').textContent='');guide.addEventListener('change',()=>el('site-guides').style.display=guide.checked?'':'none');el('site-check').addEventListener('click',()=>el('site-feedback').textContent=siteFeedback(s.value,sg.value));temp.addEventListener('change',resetCount);size.addEventListener('change',resetCount);cg.addEventListener('change',()=>el('count-feedback').textContent='');el('count-check').addEventListener('click',()=>el('count-feedback').textContent=countReply(Number(temp.value),Number(size.value),cg.value));resetSite();resetCount();el('site-guides').style.display=guide.checked?'':'none';for(const id of ['site-options','site-question','thermo-lab'])el(id).hidden=false;
})();
