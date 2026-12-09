'use strict';
(function(){
const boxArea=640,R0=8,mark=6,ts=[0,2,4,6,8],bs=[8,16];
function state(b,t){const r2=Math.max(0,R0*R0-b*t),r=Math.sqrt(r2),a=Math.PI*r2;return {b,t,r,r2,a,other:boxArea-a,len:2*Math.PI*r,curv:r?1/r:null,seen:r>mark?'inside':r<mark?'outside':'boundary'};}
const pass1=s=>s.r?('圓形晶粒 A 還在，半徑 '+s.r.toFixed(2)+' μm。'):('圓形晶粒 A 已消失，這段晶界已不存在。');
function values(s){return pass1(s)+'界線長 '+s.len.toFixed(2)+' μm；A 面積 '+s.a.toFixed(2)+' μm²，外圍晶粒 B 在視窗內占 '+s.other.toFixed(2)+' μm²。'+(s.r?'曲率大小 '+s.curv.toFixed(3)+' μm⁻¹。':'消失後不再為這條界線定義曲率。');}
function diagram(s){const c=[111,95],scale=8,x=c[0]+scale*mark;let out='<g><rect x="15" y="15" width="256" height="160" fill="#ecf3ea" stroke="#375447" stroke-width="2"/><text x="232" y="39" fill="#315b4b" font-size="16">B</text>';
if(s.r>0)out+='<circle cx="'+c[0]+'" cy="'+c[1]+'" r="'+(s.r*scale).toFixed(3)+'" fill="#f4d3a0" stroke="#754a22" stroke-width="3"/><text x="96" y="80" fill="#573714" font-size="16">A</text>';
out+='<path d="M'+(x-5)+' 95h10m-5 -5v10" stroke="white" stroke-width="5"/><path d="M'+(x-5)+' 95h10m-5 -5v10" stroke="#272f52" stroke-width="2.5"/><path d="M'+(x+6)+' 98l13 8" fill="none" stroke="#35465c" stroke-width="1.2"/><text x="'+(x+21)+'" y="113" fill="#242e50" font-size="14">P</text><path d="M199 156h40m-40 -3v6m40 -6v6" fill="none" stroke="#314a3b" stroke-width="2"/><text x="201" y="149" fill="#314a3b" font-size="13">5 μm</text></g>';return out;}
function judge(s,v){if(!v)return '先選 P 的取向，再核對。';let who=s.seen==='inside'?'A':'B';return (v===s.seen?'有證據支持。':'再看十字中心。')+'P 到圓心固定是 6 μm；'+(s.r?'目前半徑 '+s.r.toFixed(2)+' μm，P 在'+(who==='A'?'圓內':'圓外')+'，':'圓形晶粒已消失，')+'此處屬於 '+who+'。探針沒有移動，界面經過它時，這個位置的晶格取向才改變。';}
if(typeof module!=='undefined')module.exports={state,diagram,values,judge,ts,bs};if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);let step=0;
function render(){const b=Number($('gr-rate').value),s=state(b,ts[step]);$('gr-time').value=''+step;$('gr-back').disabled=step===0;$('gr-next').disabled=step===ts.length-1;$('gr-picture').innerHTML=diagram(s);$('gr-metrics').textContent='累計 '+s.t+' min。'+values(s);$('gr-answer').value='';$('gr-feedback').textContent='';}
$('gr-rate').addEventListener('change',render);$('gr-time').addEventListener('change',()=>{step=Number($('gr-time').value);render();});$('gr-back').addEventListener('click',()=>{step=Math.max(0,step-1);render()});$('gr-next').addEventListener('click',()=>{step=Math.min(4,step+1);render()});$('gr-answer').addEventListener('change',()=>$('gr-feedback').textContent='');$('gr-check').addEventListener('click',()=>{$('gr-feedback').textContent=judge(state(Number($('gr-rate').value),ts[step]),$('gr-answer').value);});$('gr-controls').hidden=false;$('gr-question').hidden=false;render();
})();
