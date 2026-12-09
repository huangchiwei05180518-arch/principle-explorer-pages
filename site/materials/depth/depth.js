'use strict';
const models={SC:{n:1,r:0.5,path:1,label:'邊',spheres:2},BCC:{n:2,r:Math.sqrt(3)/4,path:Math.sqrt(3),label:'體對角線',spheres:3},FCC:{n:4,r:Math.sqrt(2)/4,path:Math.sqrt(2),label:'面對角線',spheres:3}};
function packing(kind,a){const m=models[kind],r=m.r*a;return {r,apf:m.n*4*Math.PI*r**3/(3*a**3),path:m.path*a};}
function coord(angle,u=.5,v=.5,a=.4,b=.4){const t=angle*Math.PI/180;return {x:u*a+v*b*Math.cos(t),y:v*b*Math.sin(t)};}
if(typeof module!=='undefined')module.exports={packing,coord};
if(typeof document!=='undefined'){
 const q=id=>document.getElementById(id);
 function pack(){const kind=q('structure').value,a=+q('latticeA').value,m=models[kind],v=packing(kind,a);q('packingResult').textContent=`${kind}：a=${a.toFixed(3)} nm；r=${v.r.toFixed(4)} nm；APF=${v.apf.toFixed(4)}（${(v.apf*100).toFixed(2)}%）`;
 const xs=m.spheres===2?[200,400]:[100,300,500];q('contact').innerHTML=xs.map(x=>`<circle cx="${x}" cy="110" r="100" fill="#8fbbaa" stroke="#1d6256"/>`).join('')+`<path d="M${xs[0]} 110 H${xs.at(-1)}" stroke="#a64d2e" stroke-width="4"/><text x="300" y="253" text-anchor="middle">${m.label}：${v.path.toFixed(4)} nm = ${m.spheres===2?'2r':'4r'}</text>`;}
 function oblique(){const angle=+q('gamma').value,v=coord(angle),t=angle*Math.PI/180,ox=190,oy=260,s=350,ax=s*.4,bx=s*.4*Math.cos(t),by=-s*.4*Math.sin(t);q('coordinateResult').textContent=`γ=${angle}°；P=(0.5,0.5)；x=${v.x.toFixed(5)} nm，y=${v.y.toFixed(5)} nm；距離=${Math.hypot(v.x,v.y).toFixed(5)} nm`;
 q('obliqueSvg').innerHTML=`<path d="M${ox+ax} ${oy} l${bx} ${by} l${-ax} 0" fill="none" stroke="#77988c" stroke-dasharray="5 5"/><path d="M${ox} ${oy} h${ax}" stroke="#1467ac" stroke-width="4"/><path d="M${ox} ${oy} l${bx} ${by}" stroke="#ae542d" stroke-width="4"/><path d="M${ox} ${oy} l${s*v.x} ${-s*v.y}" stroke="#153f3b" stroke-width="2"/><circle cx="${ox+s*v.x}" cy="${oy-s*v.y}" r="7" fill="#153f3b"/><text x="${ox+s*v.x+12}" y="${oy-s*v.y-12}">P</text><text x="${ox+ax/2}" y="${oy+28}">A</text><text x="${ox+bx-24}" y="${oy+by-10}">B</text><text x="${ox-20}" y="${oy+23}">O</text>`;}
 q('structure').addEventListener('change',pack);q('latticeA').addEventListener('input',pack);q('gamma').addEventListener('input',oblique);pack();oblique();
}
