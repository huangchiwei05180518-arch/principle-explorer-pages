import {colors,label,svg,wire} from '../workspace/svg.mjs';

const reports=[
  {label:'Ripple',dmax:253,dmin:47,area:94},
  {label:'Grouped',dmax:230,dmin:28,area:107},
  {label:'Grouped + hold fix',dmax:233,dmin:40,area:null}
];
const limits={period:250,skew:15,setup:30,hold:20};
const modes=['compare','hold'];
export function slack({dmax,dmin}){
  const {period,skew,setup,hold}=limits;
  return {setup:period+skew-setup-dmax,hold:dmin-skew-hold};
}
export function adder(a,b,grouped){
  const p=Array.from({length:4},(_,i)=>((a^b)>>i)&1);
  const g=p.map((_,i)=>((a&b)>>i)&1);
  const carries=[0];
  for(let i=0;i<4;i++){
    carries.push(grouped&&i%2===1?g[i]|(p[i]&g[i-1])|(p[i]&p[i-1]&carries[i-1]):g[i]|(p[i]&carries[i]));
  }
  return p.reduce((sum,bit,i)=>sum+((bit^carries[i])<<i),carries[4]<<4);
}
export function initial(params){
  const mode=modes.includes(params.get('mode'))?params.get('mode'):'compare';
  return {mode,alt:params.get('alt')==='1'};
}
export const parameters=({mode,alt})=>({mode,alt:Number(alt)});
export function update(state,key,value){
  if(key==='mode'&&modes.includes(value)) return {mode:value,alt:false};
  if(key==='alt'&&['0','1'].includes(value)) return {...state,alt:value==='1'};
  return state;
}
const signed=value=>value>0?'+'+value:String(value);
function chart(mode,{label:name,area,...delays}){
  const title=name+' · synthetic report';
  const metrics=slack(delays),x0=231,x=value=>x0+4*value;
  const body=['setup','hold'].map((kind,i)=>{
    const value=metrics[kind],y=80+53*i, left=Math.min(x0,x(value));
    const textX=value>=0?x(value)+7:x(value)-7;
    return label(13,y+19,kind==='setup'?'Setup slack':'Hold slack','font-size="16"')+
      `<rect x="${left}" y="${y}" width="${Math.abs(x(value)-x0)}" height="23" fill="${value<0?colors[1]:colors[0]}"/>`+
      label(textX,y+17,signed(value)+' ps',`font-size="16" font-weight="bold" text-anchor="${value>=0?'start':'end'}"`);
  }).join('')+
  wire(`M${x0} 54V170`,'#66776e','stroke-dasharray="4 3"')+label(x0,51,'0','text-anchor="middle"')+
  label(13,195,mode==='hold'?`Max ${delays.dmax} ps · Min ${delays.dmin} ps`:`Cell area ${area} grid units`,'font-size="16"');
  return svg(396,213,title,label(12,23,title,'font-size="18" font-weight="bold"')+body);
}
export function frame({mode,alt}){
  const fix=mode==='hold',report=reports[Number(fix)+Number(alt)],metrics=slack(report);
  const graphic=()=>chart(mode,report);
  const note=fix?(alt?'這對暫存器的 setup、hold 都過。接著重跑全設計。':'當前 hold 差 7 ps。先定位最短資料支線。'):
    alt?'分組進位改善 setup，hold 尚差 7 ps。':'逐級進位的 hold 通過，setup 尚差 18 ps。';
  return {
    controls:[
      {kind:'select',key:'mode',label:'教學報告案例',value:mode,options:[{value:'compare',label:'比較兩種進位'},{value:'hold',label:'修正短路徑'}]},
      {key:'alt',label:'對照報告',value:String(Number(alt)),options:(fix?['修改前','修改後']:['逐級進位','分組進位']).map((label,i)=>({value:String(i),label}))}
    ],
    views:[{id:'report',label:'教學報告餘裕',graphic:graphic()}],note,
    exports:[{label:'當步 SVG',name:`design-report-${mode}-${Number(alt)}.svg`,content:graphic},
      {label:'報告 JSON',name:'vlsi-report.json',type:'application/json',content:()=>JSON.stringify({synthetic:true,limits,report,metrics},null,2)+'\n'}]
  };
}
