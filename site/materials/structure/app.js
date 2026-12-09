'use strict';
const idealRatio=Math.sqrt(8/3);
function hcp(q){const inter=Math.sqrt(1/3+q*q/4),r=Math.min(1,inter)/2;return {inter,r,apf:2*4*Math.PI*r**3/3/(Math.sqrt(3)/2*q)};}
if(typeof module!=='undefined')module.exports={hcp,idealRatio};
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);
 function stack(){const seq=$('sequence').value,n=+$('layer').value,ch=seq[n-1],shift={A:0,B:1/3,C:2/3}[ch],colors={A:'#126357',B:'#bd623a',C:'#66529c'};$('stackResult').textContent=`第${n}層：${ch}；從第一層開始為 ${seq.slice(0,n).split('').join(' → ')}。`;
 let svg='';for(let j=-1;j<4;j++)for(let i=-1;i<5;i++){const x=75+i*70+j*35,y=50+j*60.6218;if(x>20&&x<420&&y>15&&y<260)svg+=`<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="#9caea6" stroke-width="2"/>`;const xx=x+105*shift,yy=y+60.6218*shift;if(xx>20&&xx<420&&yy>15&&yy<260)svg+=`<circle cx="${xx}" cy="${yy}" r="6" fill="${colors[ch]}"/>`;}$('stackSvg').innerHTML=svg;}
 function ratio(exact){const q=typeof exact==='number'?exact:+$('ratioInput').value,v=hcp(q),isIdeal=Math.abs(q-idealRatio)<1e-8; $('ratioResult').textContent=`c/a=${q.toFixed(6)}；同層距離=1，層間距離=${v.inter.toFixed(6)}；rmax=${v.r.toFixed(6)}；APF=${v.apf.toFixed(5)}。${isIdeal?'理想值：12個等距最近鄰。':q<idealRatio?'上下層六顆較近，同層六顆稍遠。':'同層六顆較近，上下層六顆稍遠。'}`;}
 $('sequence').addEventListener('change',stack);$('layer').addEventListener('input',stack);$('ratioInput').addEventListener('input',()=>ratio());$('ideal').addEventListener('click',()=>{$('ratioInput').value=idealRatio;ratio(idealRatio)});stack();ratio(idealRatio);
}
