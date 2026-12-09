'use strict';
(()=>{
function mix(d,state){
 const r=Math.hypot(d,2), w0=(1+d/r)/2, b=state==='low'?w0:1-w0;
 return {a:1-b,b,ea:d/2,eb:-d/2,lo:-r/2,hi:r/2};
}
const cases={
 co2:{atoms:['O','C','O'],angle:180,left:1,right:1,inward:false,caption:'兩個氧等價，兩支化學箭頭由碳分別指向兩端氧，等長反向。',answer:'zero',why:'兩條 C=O 鍵各自偏極，但等長且反向，向量和為零；孤立的線形 CO₂ 沒有永久分子偶極。'},
 water:{atoms:['H','O','H'],angle:104.5,left:1,right:1,inward:true,caption:'氧在上方折角，兩個氫在下方。兩支等長化學箭頭都從氫指向氧，鍵角約 104.5°。',answer:'up',why:'左右分量抵消，向上分量相加；淨化學箭頭沿角平分線指向氧，而非指向其中一顆氫。'},
 toy:{atoms:['X','M','Y'],angle:180,left:1,right:.5,inward:false,caption:'假設兩端都比 M 更吸引電子，左鍵的極性箭頭長度是右鍵的兩倍；這不是指定真實材料。',answer:'left',why:'方向相反但長度不等。若左為 1、右為 0.5，合成剩下朝左的 0.5，不能只因分子是直線就說沒有偶極。'}
};
function resultant(m){const h=m.angle*Math.PI/360,s=m.inward?-1:1;return {x:s*(m.right-m.left)*Math.sin(h),y:s*(m.right+m.left)*Math.cos(h)}}
if(typeof module!=='undefined'&&module.exports)module.exports={mix,cases,resultant};
if(typeof document==='undefined')return;
const q=id=>document.getElementById(id),svgText=(x,y,s,opts='')=>'<text x="'+x+'" y="'+y+'" '+opts+'>'+s+'</text>';
function renderMix(){const d=Number(q('mismatch').value),state=q('state').value,m=mix(d,state),y=e=>84-22*e,fmt=x=>(x>0?'+':'')+x.toFixed(2),pct=x=>(x*100).toFixed(1)+'%';
 q('mix-d').value=fmt(d);q('mismatch').setAttribute('aria-valuetext','d 等於 '+fmt(d));
 const E=(x1,x2,e,sel=false)=>'<path d="M'+x1+' '+y(e)+'H'+x2+'" stroke="'+(sel?'#176451':'#526963')+'" stroke-width="'+(sel?6:3)+'"/>'+(sel?'<circle cx="'+x1+'" cy="'+y(e)+'" r="5" fill="#176451"/>':'');
 const svg=q('level-chart');svg.innerHTML='<title>兩端局部能量與兩個混合能階</title><path d="M30 148V16m-4 7 4-7 4 7" stroke="#38544b" fill="none"/><path d="M39 84H340" stroke="#8b9c93" stroke-dasharray="3 4"/>'+E(57,110,m.ea)+E(250,303,m.eb)+E(143,213,m.lo,state==='low')+E(143,213,m.hi,state==='high')+'<g fill="#204b40" font-size="16" text-anchor="middle">'+svgText(22,174,'E/t')+svgText(83,174,'局部 A')+svgText(178,174,'混合態')+svgText(276,174,'局部 B')+svgText(327,79,'0')+'</g>';
 q('wa-bar').style.width=pct(m.a);q('wb-bar').style.width=pct(m.b);
 const who=m.a===m.b?'兩端等權；非零耦合仍將兩個能階分開。':(m.a>m.b?'A 的成分較大。':'B 的成分較大。');
 q('mix-result').textContent=(state==='low'?'低能態':'高能態')+'：A（實色）'+pct(m.a)+'、B（斜紋）'+pct(m.b)+'。'+who+' 能量以 t 計：局部 A '+fmt(m.ea)+'、局部 B '+fmt(m.eb)+'；混合態 '+fmt(m.lo)+' 和 '+fmt(m.hi)+'。';
}
function arrow(x1,y1,x2,y2,len){const dx=x2-x1,dy=y2-y1,n=Math.hypot(dx,dy),ux=dx/n,uy=dy/n,nx=-uy,ny=ux;const cx=(x1+x2)/2,cy=(y1+y2)/2-11;const a=[cx-ux*len/2,cy-uy*len/2],b=[cx+ux*len/2,cy+uy*len/2];return '<path d="M'+a.join(' ')+'L'+b.join(' ')+'m'+(-ux*7+nx*4)+' '+(-uy*7+ny*4)+'L'+b.join(' ')+'l'+(-ux*7-nx*4)+' '+(-uy*7-ny*4)+' M'+[a[0]-nx*5,a[1]-ny*5].join(' ')+'l'+(nx*10)+' '+(ny*10)+'" stroke="#955021" stroke-width="2.5" fill="none"/>'}
function renderMol(){const key=q('molecule').value,m=cases[key];let c=[180,m.inward?36:81],h=m.angle*Math.PI/360,L=[180-115*Math.sin(h),c[1]+115*Math.cos(h)],R=[180+115*Math.sin(h),L[1]];
 let s='<title>'+m.caption+'</title><path d="M'+L.join(' ')+'L'+c.join(' ')+'L'+R.join(' ')+'" fill="none" stroke="#73857a" stroke-width="3"/>';
 for(const [i,p,w] of [[0,L,m.left],[2,R,m.right]]){s+=m.inward?arrow(...p,...c,58*w):arrow(...c,...p,58*w);}
 [L,c,R].forEach((p,i)=>{s+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="18" fill="#f8faf6" stroke="#b7c7bd"/>'+svgText(p[0],p[1]+7,m.atoms[i],'font-size="21" font-weight="650" text-anchor="middle" fill="#214b3d"')});q('mol-chart').innerHTML=s;q('mol-caption').textContent=m.caption;q('direction').value='';q('dir-result').textContent='';
}
q('mismatch').addEventListener('input',renderMix);q('state').addEventListener('change',renderMix);q('molecule').addEventListener('change',renderMol);q('direction').addEventListener('change',()=>{q('dir-result').textContent=''});q('check-dir').addEventListener('click',()=>{const a=q('direction').value,m=cases[q('molecule').value];q('dir-result').textContent=a?((a===m.answer?'判斷正確。':'再對照圖上的方向和長度。')+m.why):'請先選一個合成方向，再核對。'});renderMix();renderMol();q('mix-lab').hidden=false;q('geom-lab').hidden=false;
})();
