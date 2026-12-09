// Zhou Shijie, CMOS Circuit and Logic Design, A5 printed p.5-6 (static NAND).
// Rail naming follows the figure; stimulus, bulk ties and device sizes are a teaching model.
export const devices=Object.freeze([
 ['MPleft','yb','y','vdd','vdd','p',130,86,true],
 ['MPright','y','yb','vdd','vdd','p',390,86,false],
 ['MNab','yb','ab','0','0','n',85,224,false],
 ['MNbb','yb','bb','0','0','n',175,224,true],
 ['MNa','y','a','x','0','n',390,202,false],
 ['MNb','x','b','0','0','n',390,272,false]
].map(Object.freeze));
export const cases=[[0,0,1,0],[0,1,1,0],[1,1,0,1],[1,0,1,0],[0,0,1,0]];
const vd=1.8;
const pwl=(j,inverse=false)=>'PWL(0 '+(inverse?1-cases[0][j]:cases[0][j])*vd+cases.slice(1).map((c,i)=>{
 const bit=n=>(inverse?1-n:n)*vd;
 return ' '+(i+1)*2+'n '+bit(cases[i][j])+' '+((i+1)*2+.04)+'n '+bit(c[j]);
}).join('')+')';
export function deck(){
 return ['Static DCVSL NAND: source A5 5-6; teaching stimulus only','VDD vdd 0 '+vd,
  'VA a 0 '+pwl(0),'VAB ab 0 '+pwl(0,true),'VB b 0 '+pwl(1),'VBB bb 0 '+pwl(1,true),
  ...devices.map(([id,d,g,s,b,p])=>[id,d,g,s,b,p==='p'?'PDEV':'NDEV','W='+ (p==='p'?'0.8u':'1.2u'),'L=.18u'].join(' ')),
  'CY y 0 10f','CYB yb 0 10f',
  '.model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)',
  '.model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)',
  '.tran 4p 10n 0 4p','.save v(a) v(b) v(y) v(yb)','.end',''].join('\n');
}
export function analyze(wave){
 const get=n=>wave.data.find(x=>x.name.toLowerCase()===n)?.values;
 const time=get('time'),values=['v(a)','v(b)','v(y)','v(yb)'].map(get);
 if(!time?.length||values.some(x=>x?.length!==time.length))throw Error('ngspice 未回傳完整兩軌資料。');
 const observed=cases.map((c,i)=>{
  const t=1.6+i*2,j=time.findIndex(a=>a>=t*1e-9);
  if(j<0)throw Error('缺少取樣點');
  return {input:c.slice(0,2),ns:time[j]*1e9,y:values[2][j],yb:values[3][j]};
 });
 return {time,values,observed};
}
export function nextSchematic(mos,net=deck()){
 const lines=net.split(/\r?\n/);
 if(devices.some(([id,d,g,s,b,p])=>!lines.some(l=>l.startsWith([id,d,g,s,b,p==='p'?'PDEV':'NDEV'].join(' ')+' '))))
  throw Error('圖與網表的接腳不相符。');
 const T=(x,y,t)=>'<text x="'+x+'" y="'+y+'">'+t+'</text>';
 const L=d=>'<path class="wire" d="'+d+'"/>';
 const node=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#31564c"/>';
 const gnd=(x,y)=>L('M'+(x-13)+' '+y+'h26m-21 6h16m-12 6h8');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 525 350" data-dcvsl="" role="img"><title>靜態 DCVSL NAND：左為反相輸出 Y̅，右為 Y</title><style>svg[data-dcvsl] :is(.wire,.channel,.gate-plate,.gate-bubble){stroke:#31564c;stroke-width:2.5;fill:none;stroke-linejoin:round}svg[data-dcvsl] text{font:17px system-ui,sans-serif;fill:#203940}</style>'+
  T(238,25,'VDD')+L('M130 38H390M130 38v32M390 38v32M130 102V167M390 102v84M69 167H191M85 167v41M175 167v41M85 240v69M175 240v69M68 309H193M130 309v12M390 218v38M390 288v33M130 157H29M390 157h92')+
  L('M182 86H237v30H390')+'<path d="M338 86H283V139H130" fill="none" stroke="#fff" stroke-width="7"/>'+L('M338 86H283V139H130')+
  L('M47 224H28M213 224h22M352 202h-25M352 272h-25')+gnd(130,321)+gnd(390,321)+
  [[130,157],[390,157],[130,139],[390,116],[85,167],[175,167],[85,309],[175,309],[130,309]].map(([x,y])=>node(x,y)).join('')+
  devices.map(([id,d,g,s,b,type,x,y,mirror])=>mos.transistor({id,type,x,y,mirror})).join('')+
  T(10,150,'Y̅ = AB')+T(417,150,'Y = (AB)̅')+T(12,231,'A̅')+T(241,231,'B̅')+T(305,207,'A')+T(305,278,'B')+'</svg>';
}
