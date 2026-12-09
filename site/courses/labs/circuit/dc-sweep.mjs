import {vtcData} from '../cmos/device-tests/figures.mjs';
import {spiceProject} from './project.mjs?v=u7-4bit-1';

export function buildDCSweep(project,{input,output,step=0.001}={}){
 if(![0.001,0.0005].includes(step))throw Error('步距必須是 0.5 或 1 mV。');
 if(!project.nodes.some(n=>n.id===input&&n.type==='INPUT')||
    !project.nodes.some(n=>n.id===output&&n.type==='OUTPUT'))throw Error('請從目前電路挑一個輸入及一個輸出。');
 const {deck,signals}=spiceProject(project);
 const a=signals.find(n=>n.id===input),y=signals.find(n=>n.id===output);
 const others=project.nodes.filter(n=>n.type==='INPUT'&&n.id!==input);
 const fixed=others.map(n=>({id:n.id,name:n.name,volts:project.bits[n.id]?1.8:0}));
 const sources=new Map([[input,0],...fixed.map(n=>[n.id,n.volts])]);
 const lines=deck.split('\n').map(line=>{
  if(line.startsWith('.tran '))return '.dc Vin_'+input+' 0 1.8 '+step;
  if(line.startsWith('.save '))return '.save '+[...new Set([a.net,y.net])].map(n=>'v('+n+')').join(' ');
  const m=line.match(/^Vin_(\S+) (\S+) 0 /);
  if(m&&sources.has(m[1]))return m[0]+'DC '+sources.get(m[1]);
  return line;
 });
 return {deck:lines.join('\n'),input:a,output:y,fixed,step};
}

export function readDCSweep(result,plan){
 const c=new Map(result.variableNames.map((n,i)=>[n.toLowerCase(),result.data[i].values]));
 const x=c.get('v('+plan.input.net.toLowerCase()+')'),y=c.get('v('+plan.output.net.toLowerCase()+')');
 if(x?.length!==Math.round(1.8/plan.step)+1||y?.length!==x.length||x.some((v,i)=>!Number.isFinite(v)||(i>0&&v<=x[i-1]))||y.some(v=>!Number.isFinite(v)))throw Error('模擬器未回傳完整的直流取樣。');
 // The instructor's inverter criteria only describe a decreasing, single-transition curve.
 let metrics=null;
 if(y[0]-y.at(-1)>.9&&y.every((v,i)=>!i||v<=y[i-1]+1e-5)){
  const slopes=x.slice(1,-1).map((_,i)=>(y[i+2]-y[i])/(x[i+2]-x[i]));
  const changes=slopes.slice(1).filter((v,i)=>(v < -1)!==(slopes[i]<-1)).length;
  if(changes===2)try{
   metrics=vtcData({variableNames:['v(a)','v(y)'],data:[{values:x},{values:y}]});
  }catch{}
 }
 return {x,y,metrics};
}

export const sweepCsv=({x,y})=>'input_V,output_V\n'+x.map((v,i)=>v+','+y[i]).join('\n')+'\n';
export function sweepSvg({x,y,metrics}){
 const px=v=>55+v/1.8*377,py=v=>179-v/1.8*145;
 const trace=x.map((v,i)=>(i?'L':'M')+px(v).toFixed(2)+' '+py(y[i]).toFixed(2)).join(' ');
 const grids=[0,.45,.9,1.35,1.8].map(v=>'<path d="M'+px(v)+' 34V179 M55 '+py(v)+'H432" stroke="#d7e4df"/><text x="'+px(v)+'" y="198" text-anchor="middle">'+v+'</text><text x="47" y="'+(py(v)+4)+'" text-anchor="end">'+v+'</text>').join('');
 const points=metrics?[['VIL',metrics.l,7,14],['VIH',metrics.h,7,-7],['VM',metrics.m,7,-8]].map(([name,p,dx,dy])=>'<circle cx="'+px(p.x)+'" cy="'+py(p.y)+'" r="4" fill="#8b4216"/><text x="'+(px(p.x)+dx)+'" y="'+(py(p.y)+dy)+'">'+name+'</text>').join(''):'';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 220" role="img" aria-label="輸入電壓對輸出電壓的直流轉移曲線" font-family="system-ui,sans-serif" font-size="13" fill="#243b35"><title>直流轉移曲線</title><text x="12" y="18">輸出 (V)</text>'+grids+'<path d="M55 34V179H432" fill="none" stroke="#3f6058"/>'+(metrics?'<path d="M55 179L432 34" stroke="#789489" stroke-dasharray="4 5"/>':'')+'<path d="'+trace+'" fill="none" stroke="#18675a" stroke-width="2.5"/>'+points+'<text x="432" y="215" text-anchor="end">掃描輸入 (V)</text></svg>';
}
