import {mosDCSweep,readMosDC,mosDCExports,sweepSources,sweepOutputs} from './mos-dc.mjs';

export function mountMosDC(host,{project,runDeck,download,option}){
 const q=k=>host.querySelector('[data-mosdc="'+k+'"]');
 const input=q('source'),out=q('output'),step=q('step'),run=q('run'),plot=q('plot'),status=q('status'),files=q('files');
 let revision=0,payload=null;
 function clear(){
  revision++;payload=null;run.disabled=false;plot.replaceChildren();files.hidden=true;
  status.textContent='請執行目前接線的 DC 掃描。';
 }
 function refresh(reset=false){
  const g=project(), sv=input.value,ov=out.value, src=sweepSources(g),ys=sweepOutputs(g);
  input.replaceChildren(...src.map(p=>option(p.id,p.id+' → '+p.p)));
  input.value=!reset&&src.some(p=>p.id===sv)?sv:(src.find(x=>x.id.toLowerCase()==='vin')??src.find(x=>x.kind==='pwl')??src[0])?.id??'';
  out.replaceChildren(...ys.map(n=>option(n)));
  out.value=!reset&&ys.includes(ov)?ov:(ys.includes('y')?'y':g.probes.find(p=>p.kind==='voltage'&&p.net!==src.find(x=>x.id===input.value)?.p)?.net??ys.at(-1)??'');
  clear();
 }
 for(const control of [input,out,step])control.onchange=clear;
 run.onclick=async()=>{
  clear();const token=revision;run.disabled=true;status.textContent='正在執行 ngspice DC…';
  try{
   const g=project(),plan=mosDCSweep(g,{source:input.value,output:out.value,step:Number(step.value)});
   const data=readMosDC(await runDeck(plan.deck),plan);
   if(token!==revision)return;
   payload=mosDCExports(data,plan);plot.innerHTML=payload.svg;
   const fmt=v=>v.toFixed(4)+' V',m=data.metrics,fixed=plan.fixed.map(p=>p.id+'='+p.volts+' V').join('、');
   status.textContent=data.x.length+' 點 · '+plan.input.net+' → '+plan.output.net+' · 25 °C'+(fixed?' · 固定 '+fixed:'')+
    '。輸出端點：'+fmt(data.y[0])+' → '+fmt(data.y.at(-1))+'。'+(m?' VIL '+fmt(m.l.x)+' · VIH '+fmt(m.h.x)+' · VM '+fmt(m.m.x)+' · VOL '+fmt(m.h.y)+' · VOH '+fmt(m.l.y)+' · NML '+fmt(m.nml)+' · NMH '+fmt(m.nmh)+'。'+(m.nmh<0||m.nml<0?' 負值表示對應邏輯位沒有正的噪聲容限。':''):' 此曲線不符合反相轉移條件，不列噪聲容限。');
   files.hidden=false;
  }catch(e){if(token===revision)status.textContent=e.message||'DC 掃描未完成。';}
  finally{if(token===revision)run.disabled=false;}
 };
 for(const [x,type] of [['csv','text/csv'],['svg','image/svg+xml'],['cir','text/plain']])q(x).onclick=()=>{if(payload)download('mos-dc.'+x,payload[x],type);};
 return {refresh};
}
