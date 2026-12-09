/* Planar fixed-source profile; no measured curves or material constants. Units: μm, s. */
(()=>{'use strict';
const D=1,C0=1,CS=5,REF_X=5,REF_T=25;
function erfc(z){
 if(z<0||!Number.isFinite(z))throw RangeError('nonnegative finite coordinate required');
 if(z===0)return 1;
 // Composite Simpson integration of the remaining Gaussian area, not 1 minus two nearly equal numbers.
 const hi=Math.max(10,z+3),n=400,h=(hi-z)/n;let sum=Math.exp(-z*z)+Math.exp(-hi*hi);
 for(let i=1;i<n;i++){const u=z+i*h;sum+=(i%2?4:2)*Math.exp(-u*u);}
 return 2/Math.sqrt(Math.PI)*h*sum/3;
}
function C(x,t){if(!(x>=0&&Number.isFinite(x)&&t>0&&Number.isFinite(t)))throw RangeError('x≥0, t>0');return C0+(CS-C0)*erfc(x/(2*Math.sqrt(D*t)));}
const REF_C=C(REF_X,REF_T);
function measure(mode,t){const x=mode==='probe'?REF_X:REF_X*Math.sqrt(t/REF_T);return {x,c:C(x,t)};}
const px=x=>40+286*x/40,py=c=>170-34*(c-1);
function pathAt(t){return Array.from({length:101},(_,k)=>{const x=.4*k;return(k?'L':'M')+px(x).toFixed(2)+' '+py(C(x,t)).toFixed(2);}).join(' ');}
if(typeof module!=='undefined'&&module.exports){module.exports={erfc,C,measure,pathAt,px,py,REF_C};return;}
const $=id=>document.getElementById(id),mode=$('mode'),time=$('time'),guess=$('guess'),later=$('later-line'),dot=$('later-dot'),desc=$('chart-desc'),feedback=$('feedback'),label=$('guess-label');
const choices={probe:[['rise','升高'],['fall','降低'],['same','不變']],level:[['deeper','往更深處'],['shallower','往更淺處'],['same','留在原處']]};
function clearResult(){
 const probe=mode.value==='probe',t=Number(time.value);
 later.setAttribute('visibility','hidden');dot.setAttribute('visibility','hidden');later.removeAttribute('d');dot.removeAttribute('x');dot.removeAttribute('y');
 $('view-chart').hidden=true;$('legend-later').hidden=true;$('retry').hidden=true;feedback.textContent='';
 $('guide').setAttribute('visibility','hidden');$('guide').removeAttribute('d');
 desc.textContent='25 秒實線由表面 5 向內下降；5 微米處圓點約 2.918。'+t+' 秒曲線尚未顯示。';
 label.textContent=probe?'從 25 s 到 '+t+' s，固定在 5 μm，濃度會升高、降低，還是不變？':'從 25 s 到 '+t+' s，若要讀到和圓點相同的濃度，要往深處、淺處，還是留在原處？';
}
function setup(){
 const ph=document.createElement('option');ph.value='';ph.textContent='先選你的預測';
 guess.replaceChildren(ph,...choices[mode.value].map(([v,name])=>{const o=document.createElement('option');o.value=v;o.textContent=name;return o;}));
 guess.value='';clearResult();
}
function reveal(){
 if(!guess.value){guess.focus();return;}const probe=mode.value==='probe',t=Number(time.value),p=measure(mode.value,t),value=probe?p.c.toFixed(3):String(p.x),key=probe?(p.c>REF_C?'rise':p.c<REF_C?'fall':'same'):(p.x>REF_X?'deeper':p.x<REF_X?'shallower':'same');
 $('guide').setAttribute('d',probe?'M75.75 34V170':'M40 '+py(REF_C).toFixed(2)+'H326');$('guide').setAttribute('visibility','visible');
 later.setAttribute('d',pathAt(t));later.setAttribute('visibility','visible');dot.setAttribute('x',(px(p.x)-4).toFixed(2));dot.setAttribute('y',(py(p.c)-4).toFixed(2));dot.setAttribute('visibility','visible');
 const result=probe?'固定 5 μm，沿垂直點線讀：25 s 為 2.918，'+t+' s 約 '+value+'（10²⁴ 個/m³）。探針沒有移動；持續供料後，同一深度積下更多 X。':'固定圓點濃度約 2.918，沿水平點線讀：25 s 在 5 μm，'+t+' s 在 '+value+' μm；同門檻的位置改變了。';
 desc.textContent='實線 25 秒，圓點為參考；虛線 '+t+' 秒，方點為新讀數。'+result;
 $('legend-later').textContent='虛線 ■：'+t+' s，方點是這次讀數。';$('view-chart').hidden=false;$('legend-later').hidden=false;$('retry').hidden=false;
 feedback.textContent=(guess.value===key?'預測吻合。':'對照方點，再看一次讀尺。')+result;
}
mode.addEventListener('change',setup);time.addEventListener('change',setup);guess.addEventListener('change',clearResult);
$('prediction').addEventListener('submit',e=>{e.preventDefault();reveal();});
$('retry').addEventListener('click',()=>{guess.value='';clearResult();guess.focus({preventScroll:true});});
document.querySelectorAll('[data-enhance]').forEach(e=>e.hidden=false);setup();
})();
