'use strict';
(()=>{
function account(n){let groups=[],total=0;for(let k=1;k<n;k++){const sign=k%2?-1:1,qty=n-k,subtotal=sign*qty/k;groups.push({k,qty,sign,subtotal});total+=subtotal}return {groups,total,numPairs:n*(n-1)/2}}
function shell(n){let s=0,series=[];for(let k=1;k<=n;k++){let term=2*(k%2?-1:1)/k;s+=term;series.push({k,s,term})}return series}
if(typeof module!=='undefined'&&module.exports)module.exports={account,shell};
if(typeof document==='undefined')return;
const q=id=>document.getElementById(id),svgText=(x,y,s,more='')=>'<text x="'+x+'" y="'+y+'" '+more+'>'+s+'</text>',fixed=x=>(x>0?'+':'')+x.toFixed(3).replace('-','−'),nice=n=>({2:'−1',3:'−3/2',4:'−7/3'})[n];
function pairs(){const n=Number(q('ion-count').value),m=account(n),xs=Array.from({length:n},(_,i)=>180+(i-(n-1)/2)*73);let g='';
 for(let k=n-1;k>=1;k--)for(let i=0;i<n-k;i++){
 const x1=xs[i],x2=xs[i+k],y0=67,depth=28*k;
 g+='<path d="M'+x1+' '+y0+'Q'+(x1+x2)/2+' '+(y0+depth*1.65)+' '+x2+' '+y0+'" fill="none" stroke="'+(k%2?'#356b58':'#9a592b')+'" stroke-width="2.6" '+(k%2?'':'stroke-dasharray="5 4"')+'/>';
 }
 for(let i=0;i<n;i++){let x=xs[i];g+=svgText(x,27,'離子 '+(i+1),'text-anchor="middle" font-size="16" fill="#24493f"')+'<circle cx="'+x+'" cy="60" r="16" fill="'+(i%2?'#dcece2':'#f2e5d5')+'" stroke="#4e695d"/>'+svgText(x,66,i%2?'−':'+','text-anchor="middle" font-size="21" font-weight="700" fill="#24493f"')}
 q('pair-chart').innerHTML='<title>全段離子對，不重複</title>'+g;q('pair-caption').textContent=n+' 個離子，共 '+m.numPairs+' 條線。實線連異號（吸引），虛線連同號（排斥）；兩者都算。';q('pair-guess').value='';q('pair-result').textContent='';
}
function verify(){const n=Number(q('ion-count').value),m=account(n),guess=q('pair-guess').value;
 if(!guess){q('pair-result').textContent='先選擇全段總能，再核對有哪些距離。';return}
 const out=m.groups.map(g=>'距離 '+(g.k===1?'a':g.k+'a')+'：'+g.qty+' 對 × '+(g.sign<0?'(−':'(+')+'1'+(g.k===1?'':'/'+g.k)+')').join('；');
 q('pair-result').textContent=(Math.abs(+guess-m.total)<1e-9?'判斷正確。':'再檢查：同號與較遠的離子對都算，只記一次。')+out+'。全段合計 '+nice(n)+' U₀。';
}
function chart(){const n=Number(q('shell-n').value),series=shell(n),end=series[n-1],x=k=>47+(k-1)*26,y=v=>27+(-.75-v)*83,limit=-2*Math.log(2);let g='<path d="M40 16V142H342" stroke="#496257" fill="none"/>';
 for(const v of [-1,-1.5,-2])g+='<path d="M40 '+y(v)+'H342" stroke="#d6dfd8"/>'+svgText(35,y(v)+5,String(v).replace('-','−'),'text-anchor="end" font-size="14" fill="#314f44"');
 g+='<path d="M40 '+y(limit)+'H342" stroke="#965420" stroke-width="2" stroke-dasharray="5 3"/><polyline points="'+series.map(v=>x(v.k)+','+y(v.s)).join(' ')+'" fill="none" stroke="#286650" stroke-width="2.5"/>';
 for(const v of series)g+='<circle cx="'+x(v.k)+'" cy="'+y(v.s)+'" r="'+(v.k===n?4.6:2.1)+'" fill="#286650"/>';
 for(const k of [1,3,6,9,12])g+=svgText(x(k),163,k,'text-anchor="middle" font-size="15" fill="#314f44"');
 q('sum-chart').innerHTML='<title>中央離子的殼層累計值，虛線是負二倍自然對數二</title>'+g;q('shell-value').value=n;q('shell-n').setAttribute('aria-valuetext','左右各取到第 '+n+' 層');q('shell-result').textContent='第 '+n+' 層：兩個'+(n%2?'異號':'同號')+'鄰居，各距 '+(n===1?'a':n+'a')+'；本層加入 '+fixed(end.term)+' U₀。中心與這 '+(2*n)+' 個鄰居的累計為 '+fixed(end.s)+' U₀，'+(end.s<limit?'比':'高於')+(end.s<limit?'完整鏈極限更負。':'完整鏈極限（較不負）。');
}
q('ion-count').addEventListener('change',pairs);q('pair-guess').addEventListener('change',()=>{q('pair-result').textContent=''});q('pair-check').addEventListener('click',verify);q('shell-n').addEventListener('input',chart);pairs();chart();q('pairs-lab').hidden=false;q('shell-lab').hidden=false;
})();
