/* Thin-source tracer fit is the data source. Fixed-surface threshold comparison is a separate model. */
(()=>{'use strict';
const D0=.012*1e-4,Q=40.3*4184,R=8.314462618,A=1800,lo=1450+273.15,hi=2200+273.15;
function D(k){if(!Number.isFinite(k)||k<lo||k>hi)throw RangeError('outside direct tracer interval');return D0*Math.exp(-Q/(R*k));}
function ratios(k){const r=D(k)/D(A);return {d:r,t:1/r,x:Math.sqrt(r)};}
const rx=v=>186+41*Math.log2(v),fmt=v=>v.toPrecision(3);
if(typeof module!=='undefined'&&module.exports){module.exports={D0,Q,R,A,lo,hi,D,ratios,rx,fmt};return;}
const $=id=>document.getElementById(id),keys=['d','t','x'],labels={d:'係數',t:'同深度的時間',x:'同時間的深度'},hot=$('hot'),feedback=$('feedback');
function clear(){feedback.textContent='';$('ratio-figure').hidden=true;$('retry').hidden=true;$('ratio-desc').textContent='倍率一代表與甲相同。';for(const k of keys){$('bar-'+k).removeAttribute('d');$('end-'+k).removeAttribute('x');}}
function setup(){
 const T=+hot.value,q=ratios(T);$('b-temp').textContent=T+' K';$('b-d').textContent=T===2000?'D ≈ 4.74 × 10⁻¹¹ m²/s':'D ≈ 1.19 × 10⁻¹⁰ m²/s';
 for(const k of keys){const s=$(k+'-guess');s.replaceChildren(...[['','先預測'],['t',fmt(q.t)+' 倍'],['same','1 倍'],['x',fmt(q.x)+' 倍'],['d',fmt(q.d)+' 倍']].map(([v,text])=>{const o=document.createElement('option');o.value=v;o.textContent=text;return o;}));s.value='';}
 clear();
}
function reveal(){
 if(keys.some(k=>!$(k+'-guess').value))return;
 const T=+hot.value,q=ratios(T),wrong=keys.filter(k=>$(k+'-guess').value!==k);
 keys.forEach((k,j)=>{const x=rx(q[k]),y=32+40*j;$('bar-'+k).setAttribute('d','M186 '+y+'H'+x.toFixed(3));$('end-'+k).setAttribute('x',(x-4).toFixed(3));});
 const vals='在 '+T+' K，D 是 '+fmt(q.d)+' 倍；同深度的時間是 '+fmt(q.t)+' 倍；同時間的深度是 '+fmt(q.x)+' 倍。';
 $('ratio-desc').textContent=vals+' 圓點是甲、方點是乙，每一格代表倍率加倍。';
 $('ratio-figure').hidden=false;$('retry').hidden=false;
 feedback.textContent=(wrong.length?'再核對「'+wrong.map(k=>labels[k]).join('、')+'」。':'三項預測吻合。')+vals+' 時間要用倒數讓 Dt 不變；深度要對 D 的倍率開平方。';
}
hot.addEventListener('change',setup);for(const k of keys)$(k+'-guess').addEventListener('change',clear);
$('predictions').addEventListener('submit',e=>{e.preventDefault();reveal();});$('retry').addEventListener('click',()=>{setup();$('d-guess').focus({preventScroll:true});});
document.querySelectorAll('.exp-controls').forEach(x=>x.hidden=false);setup();
})();
