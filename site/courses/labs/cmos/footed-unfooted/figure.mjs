import {deck,cases,mos} from './model.mjs';
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const tx=(x,y,s,a='')=>'<text x="'+x+'" y="'+y+'" '+a+'>'+esc(s)+'</text>';
const line=(d,style='')=>'<path d="'+d+'" class="'+style+'" fill="none"/>';
export function diagram(symbols){
 const exact=deck();let content='';
 for(let i=0;i<cases.length;i++){
  const c=cases[i],x=175+i*314,m=mos(c),lab=i?'無底部開關':'有底部開關';
  if(m.some(row=>!exact.includes(row.join(' ')+' W=')))throw Error('圖與網表端點不同');
  const tran=(j,y,type,gate)=>symbols.transistor({x,y,type,id:m[j][0]})+line('M'+(x-symbols.gateOffset(type))+' '+y+'h-13')+tx(x-symbols.gateOffset(type)-19,y+4,gate,'text-anchor="end"');
  content+=tx(x,28,lab,'text-anchor="middle" font-size="20" font-weight="700"')+tx(x,58,'VDD','text-anchor="middle"');
  content+=line('M'+x+' 65v19m0 32v40m0 32v'+(c.clocked?36:133));
  content+=tran(0,100,'p','φ')+tran(1,172,'n','A')+line('M'+x+' 140h65')+tx(x+70,144,i?'Y無':'Y有')+'<circle cx="'+x+'" cy="140" r="4" fill="#395e55"/>';
  if(c.clocked){content+=tran(2,240,'n','φ')+line('M'+x+' 256v65');}
  content+=line('M'+(x-13)+' 321h26m-21 7h16m-12 6h8');
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 350" role="img" aria-label="有底部開關與無底部開關的動態閘，同一輸入 A，只有左圖的下拉路需要時脈開啟"><rect width="640" height="350" fill="#fffdf7"/><style>path,.gate-bubble{stroke:#395e55;stroke-width:2.7;fill:none;stroke-linecap:round;stroke-linejoin:round}text{font:18px system-ui,sans-serif;fill:#263d38}</style>'+content+'</svg>';
}
export function plot({t,series,samples}){
 const x=ns=>95+ns*1e9/8*520,colors=['#2b584c','#80632c','#245b92','#b24632','#245b92','#b24632'];
 const labels=['φ','A','Y有','Y無','I有','I無'];
 const m=Math.max(1,...series[4].map(Math.abs),...series[5].map(Math.abs));const y=(v,i)=>72+i*37-v*(i<4?14:27/m);
 const trace=series.map((s,i)=>'<path d="M95 '+y(0,i)+'H615" stroke="#cbd4cd" fill="none"/>'+tx(13,y(0,i)-8,labels[i])+'<path d="'+Array.from(t,(tt,j)=>(j?'L':'M')+x(tt).toFixed(2)+' '+y(s[j],i).toFixed(2)).join('')+'" stroke="'+colors[i]+'" stroke-width="2" fill="none"/>').join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 305" role="img" aria-label="兩案共用 A 與 φ；預充突波只讓無底部開關的輸出下降且出現供電電流" font-family="system-ui" font-size="14"><rect width="640" height="305" fill="#fffdf7"/>'+tx(13,23,'前四列：V　後兩列：µA（電源流入電路為正）')+samples.map(({ns})=>'<line x1="'+x(ns*1e-9)+'" x2="'+x(ns*1e-9)+'" y1="35" y2="269" stroke="#ccbfa6"/>').join('')+trace+[0,2,4,6,8].map(n=>tx(x(n*1e-9)-4,291,String(n))).join('')+tx(622,291,'ns')+'</svg>';
}
