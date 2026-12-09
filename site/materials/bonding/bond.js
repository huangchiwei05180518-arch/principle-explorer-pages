(()=>{'use strict';
const $=id=>document.getElementById(id),r=$('r'),model=$('model'),svg=$('liveplot'),X=x=>64+(x-.22)/.18*328,Y=y=>165-(y+2.25)/2.70*129,ns='http://www.w3.org/2000/svg';
function calc(x,a,D=2){const q=Math.exp(-a*(x-.25));return{u:D*(1-q)**2-D,f:-2*D*a*q*(1-q),k:2*D*a*a}}
function s(type,p,t){const e=document.createElementNS(ns,type);for(const [k,v] of Object.entries(p))e.setAttribute(k,v);if(t)e.textContent=t;svg.append(e);return e;}
function line(x1,y1,x2,y2,c='#adbeb3',dash=''){s('line',{x1,y1,x2,y2,stroke:c,'stroke-dasharray':dash})}
function label(x,y,t,anchor='start'){s('text',{x,y,'text-anchor':anchor,fill:'#1b423b','font-size':15,'font-family':'system-ui, sans-serif'},t)}
function plot(x,a){
 svg.replaceChildren();s('title',{},'原子對位能隨距離改變');s('desc',{},'井底在 0.250 奈米，位能負 2 電子伏特。實心圓為目前的讀數。');
 for(const h of [0,-1,-2]){line(64,Y(h),392,Y(h),'#9eafa5',h===0?'5 3':'2 4');label(53,Y(h)+5,String(h),'end')}
 line(64,35,64,169,'#234c40');line(64,169,393,169,'#234c40');
 for(const v of [.22,.25,.30,.35,.40]){const x1=X(v);line(x1,169,x1,174,'#234c40');label(x1,194,v.toFixed(2),'middle')}
 label(63,22,'位能 U（eV／對）');label(391,217,'核距 r（nm）','end');
 let pts=[];for(let i=0;i<=180;i++){let v=.22+i*.001;pts.push([X(v).toFixed(2),Y(calc(v,a).u).toFixed(2)].join(','))}
 s('polyline',{points:pts.join(' '),fill:'none',stroke:'#175f51','stroke-width':3});
 const xx=X(.25),yy=Y(-2);s('polygon',{points:[xx+','+(yy-7),(xx+7)+','+yy,xx+','+(yy+7),(xx-7)+','+yy].join(' '),fill:'#fff',stroke:'#175f51','stroke-width':2});
 let mx=X(x),my=Y(calc(x,a).u);line(mx,my,mx,169,'#8d421b','3 3');s('circle',{cx:mx,cy:my,r:4.5,fill:'#963e17',stroke:'#fff','stroke-width':1});
}
function update(){const x=Number(r.value)/1000,a=Number(model.value),m=calc(x,a),direction=x===.25?'平衡，淨內力為零':x<.25?'向右排斥，距離趨於增加':'向左吸引，距離趨於縮短';$('rightAtom').setAttribute('cx',45+750*x);$('separation').setAttribute('x',45+750*x);$('separation').textContent=x.toFixed(3)+' nm';r.setAttribute('aria-valuetext',x.toFixed(3)+' 奈米');$('r-out').textContent=x.toFixed(3)+' nm';$('metrics').textContent='位能 '+m.u.toFixed(3)+' eV／對；內力 '+(m.f>0?'+':'')+m.f.toFixed(2)+' eV/nm（'+direction+'）；井底剛性 '+m.k+' eV/nm²。';plot(x,a)}
function clear(){$('feedback').textContent=''}
r.addEventListener('input',()=>{clear();update()});model.addEventListener('change',()=>{clear();update()});document.querySelectorAll('[data-pos]').forEach(b=>b.addEventListener('click',()=>{r.value=b.dataset.pos;clear();update()}));$('answer').addEventListener('change',clear);
$('check').addEventListener('click',()=>{const v=$('answer').value;$('feedback').textContent=!v?'先選一項預測，再核對。':(v==='more'?'答對了。':'再比較一次：')+'在指定的 0.255 nm，窄井需要 6.89 eV/nm 的外力，寬井只需 2.63 eV/nm；同樣的小位移在窄井引起較大的能量斜率。'});
update();document.querySelector('.interactive').hidden=false;
})();
