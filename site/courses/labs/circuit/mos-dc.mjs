import {compileMos} from './mos-transient.mjs';
import {readDCSweep,sweepSvg} from './dc-sweep.mjs?v=u7-4bit-1';
import {vtcFigure,dataCsv} from '../cmos/device-tests/figures.mjs';

export const inverterGraph=()=>({
 version:1,title:'CMOS inverter teaching model',nets:['0','vdd','a','y'],
 parts:[
  {id:'Vdd',kind:'dc',p:'vdd',n:'0',v:1.8},
  {id:'Vin',kind:'pwl',p:'a',n:'0',points:[['0',0],['1n',0],['1.05n',1.8],['3n',1.8]]},
  {id:'MP',kind:'mos',d:'y',g:'a',s:'vdd',b:'vdd',model:'PDEV',w:2,l:.18},
  {id:'MN',kind:'mos',d:'y',g:'a',s:'0',b:'0',model:'NDEV',w:1,l:.18},
  {id:'Cload',kind:'cap',p:'y',n:'0',ff:20},
 ],
 probes:['a','y'].map(net=>({kind:'voltage',net})),tran:{step:'5p',stop:'3n',max:'5p'},
});

const sources=p=>p.parts.filter(x=>x.kind==='dc'||x.kind==='pwl');
export const sweepSources=p=>sources(p).filter(x=>x.n==='0');
export const sweepOutputs=p=>p.nets.filter(n=>n!=='0'&&p.parts.some(part=>(part.kind==='mos'?['d','g','s','b']:['p','n']).some(k=>part[k]===n)));
export function mosDCSweep(project,{source,output,step}){
 const original=compileMos(project);
 const from=sweepSources(project).find(p=>p.id===source);
 if(!from||!sweepOutputs(project).includes(output)||from.p===output)throw Error('請選接地參考的電壓源，以及不同的輸出網路。');
 if(step!==.0005&&step!==.001)throw Error('步距須為 0.5 或 1 mV。');
 const dc=original.trimEnd().split('\n');
 const fixed=sources(project).filter(p=>p!==from).map(p=>({...p,volts:p.kind==='pwl'?p.points[0][1]:p.v}));
 const values=new Map([[from.id,0],...fixed.map(p=>[p.id,p.volts])]);
 for(let i=1;i<dc.length;i++){
  const [id,p,n]=dc[i].split(' ');
  if(values.has(id))dc[i]=[id,p,n,'DC',values.get(id)].join(' ');
  else if(dc[i].startsWith('.tran '))dc[i]='.temp 25\n.dc '+source+' 0 1.8 '+step;
  else if(dc[i].startsWith('.save '))dc[i]='.save v('+from.p+') v('+output+')';
 }
 return {deck:dc.join('\n')+'\n',input:{net:from.p},output:{net:output},step,fixed};
}
export function readMosDC(raw,plan){
 const data=readDCSweep(raw,plan);
 // Retain original slope columns even when an edited circuit has no inverter noise margin.
 const slope=data.x.map((_,i)=>i>0&&i<data.x.length-1?(data.y[i+1]-data.y[i-1])/(data.x[i+1]-data.x[i-1]):null);
 if(data.y.some(v=>v<-.005||v>1.805))throw Error('輸出超出這個 0–1.8 V 教學曲線的繪圖範圍。');
 return {...data,slope};
}
export function mosDCExports(data,plan){
 return {svg:data.metrics&&plan.input.net==='a'&&plan.output.net==='y'?vtcFigure(data.metrics):sweepSvg(data),csv:dataCsv('vtc',data).replace(/^A_V,Y_V,/,plan.input.net+'_V,'+plan.output.net+'_V,'),cir:plan.deck};
}
