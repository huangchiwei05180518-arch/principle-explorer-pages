import {deviceRows} from './model.mjs';
const bg='#fffdf7',dark='#25443c';
const t=(x,y,s,a='')=>'<text x="'+x+'" y="'+y+'" '+a+'>'+s+'</text>';
const p=(d,net)=>'<path d="'+d+'" data-net="'+net+'" fill="none"/>';
const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="3.7" fill="'+dark+'"/>';
const ground=(x,y,net)=>p('M'+(x-12)+' '+y+'h24m-20 5h16m-12 5h8',net);
function circuit(symbols,row){
 const high=i=>row?row.v[i]>.9:false,x=160,w=296;
 const at=[[x,75],[w,75],[x,170],[x,240],[x,312]];
 const glyphs=deviceRows.map(([id,dr,g,s,bulk,m],i)=>{
  const [xx,yy]=at[i],type=m==='PDEV'?'p':'n';
  return '<g data-mos="'+id+'" data-d="'+dr+'" data-g="'+g+'" data-s="'+s+'">'+
   symbols.transistor({id,x:xx,y:yy,type,mirror:i===1,on:[!!row&&!high(0),true,high(1),high(2),high(0)][i]})+'</g>';
 }).join('');
 const cap=(x,y,net,capLabel)=>p('M'+x+' '+y+'v17m-13 0h26m-26 9h26m-13 0v15',net)+ground(x,y+41,'0')+t(x+17,y+36,capLabel);
 return '<g class="schematic">'+t(15,24,'電路接線','font-weight="700" font-size="20"')+
  p('M160 59V43M296 59V43','vdd')+t(160,39,'VDD','text-anchor="middle"')+t(296,39,'VDD','text-anchor="middle"')+
  p('M160 91V154M296 91V120H160M296 120H377','y')+dot(160,120)+dot(296,120)+t(383,125,'Out')+cap(235,120,'y','COut')+dot(235,120)+
  p('M160 186V224M160 207H240','x')+dot(160,207)+cap(240,207,'x','CX')+t(187,202,'X')+
  p('M160 256V296','tail')+p('M160 328V349','0')+ground(160,349,'0')+
  p('M48 75H108M48 75V312H122','phi')+dot(48,75)+t(26,81,'φ')+
  p('M70 170H122','a')+t(53,176,'A')+p('M70 240H122','b')+t(53,246,'B')+
  p('M348 75H373V91','0')+ground(373,91,'0')+
  t(264,175,'弱 PMOS','font-weight="700"')+t(264,197,'長通道、閘接地','font-size="15"')+t(264,220,'B 全程為 0','font-size="15"')+
  glyphs+'</g>';
}
const palette=['#1e5b7c','#91571c','#687775','#215b42','#963a63'];
function wave(r,s){
 const left=65,right=493,width=right-left;
 const x=t=>left+t/11*width,base=i=>81+52*i,y=(i,v)=>base(i)-v*16;
 const guides=[0,2,4,6,8,10,11].map(v=>'<path d="M'+x(v)+' 43V313" stroke="#dce3d9"/>'+t(x(v),337,String(v),'text-anchor="middle"')).join('');
 const names=['φ','A','B','Out','X'];
 const data=r.signals.map((series,i)=>{
  const line=Array.from(r.time,(sec,j)=>(j?'L':'M')+x(sec*1e9).toFixed(2)+' '+y(i,series[j]).toFixed(2)).join('');
  return '<path d="M'+left+' '+base(i)+'H'+right+'" stroke="#aebeb2"/>'+
   t(11,base(i)-7,names[i],'font-weight="700" fill="'+palette[i]+'"')+
   '<path d="'+line+'" fill="none" stroke="'+palette[i]+'" stroke-width="2.1"/>';
 }).join('');
 const cur=x(s.t);
 return '<g>'+t(14,24,'同步波形','font-weight="700" font-size="20"')+t(495,26,'各列 0–1.8 V','text-anchor="end" font-size="14"')+guides+
  '<path d="M'+cur+' 42V308" stroke="#aa4e26" stroke-width="1.7" stroke-dasharray="4 3"/>'+data+
  s.v.map((v,i)=>'<circle cx="'+cur+'" cy="'+y(i,v)+'" r="3.5" fill="'+bg+'" stroke="'+palette[i]+'" stroke-width="2"/>').join('')+
  t(495,359,'時間（ns）','text-anchor="end"')+t(14,360,'游標 '+s.ns+' ns：Out '+s.v[3].toFixed(3)+' V，X '+s.v[4].toFixed(3)+' V','font-size="14"')+'</g>';
}
export function diagram(symbols,result=null,ns=7.4){
 const sample=result?.samples.find(s=>s.ns===ns);
 const width=result?960:430;
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' 390" role="img" aria-label="'+
  (result?'長通道弱 PMOS 與同步 SPICE 波形；B 保持低，Out 在第二次評估下降，接著回升':'長通道弱 PMOS，閘極直接接地，與預充 PMOS 並聯')+
  '" font-family="system-ui,sans-serif" font-size="17" fill="'+dark+'"><style>.schematic path,.gate-bubble{stroke:'+dark+';stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.mos-device[data-state=on] .channel{stroke:#21874e;stroke-width:3.5}.gate-bubble{fill:'+bg+'}.mos-device path{fill:none}</style><rect width="'+width+'" height="390" fill="'+bg+'"/>'+
  circuit(symbols,sample)+(result?'<path d="M430 14V370" stroke="#c1d1c6"/><g transform="translate(448 0)">'+wave(result,sample)+'</g>':'')+'</svg>';
}
