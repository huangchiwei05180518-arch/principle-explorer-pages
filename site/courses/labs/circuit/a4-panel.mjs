import {legacyCouplingProject,runPassiveTransient} from './a4-passive.mjs';

const series=[['input','輸入','#355769',''],['output','輸出','#087869',''],['neighbor','鄰線','#a34a26','5 3']];
function plot(result){
 const {times,start,end}=result, tmax=Math.max(130,Math.ceil(result.delayPs/40)*40+20);
 const x=ps=>43+(ps+8)*345/(tmax+8);
 const y=v=>152-(v+.8)*134/3.2;
 let content='<path d="M43 15V152H388" stroke="#5a6866" fill="none"/>';
 for(const v of [0,.9,1.8])content+='<path d="M43 '+y(v)+'H388" stroke="#97a09a" stroke-dasharray="4 4"/><text x="5" y="'+(y(v)+3)+'">'+v+' V</text>';
 for(const ps of [0,.25,.5,.75,1].map(f=>Math.round(f*tmax)))content+='<text x="'+x(ps)+'" y="170" text-anchor="middle">'+ps+'</text>';
 for(const [key,label,color,dashes] of series){
  const points=[];
  times.forEach((t,i)=>{const local=(t-start)*1e12;if(local>=-8&&local<=tmax)points.push(x(local).toFixed(2)+','+y(result[key][i]).toFixed(2));});
  content+='<polyline points="'+points.join(' ')+'" stroke="'+color+'" stroke-width="1.7" stroke-dasharray="'+dashes+'" fill="none"/>';
 }
 content+='<circle cx="'+x(0)+'" cy="'+y(.9)+'" r="3.5" fill="#355769"/><circle cx="'+x((end-start)*1e12)+'" cy="'+y(.9)+'" r="3.5" fill="#087869"/>';
 return '<svg viewBox="0 0 421 176" role="img" aria-label="時間原點為輸入上升跨過 0.9 V，另標出輸出跨過 0.9 V 的時間。"><text x="401" y="170">ps</text>'+content+'</svg><p class="a4-legend">'+series.map(([,label,color,dashes])=>'<span style="color:'+color+'"><svg aria-hidden="true" viewBox="0 0 22 8"><path d="M0 4H22" stroke="currentColor" stroke-width="2" stroke-dasharray="'+dashes+'"/></svg>'+label+'</span>').join('')+'</p>';
}
export function mountA4RC(root,download){
 const el=key=>root.querySelector('[data-rc="'+key+'"]');
 let result, generation=0, queue=Promise.resolve();
 const showDiagram=()=>el('diagram').textContent='輸入 → '+el('r').value+' kΩ → 輸出。輸出接 '+el('g').value+' fF 到地，另經 '+el('c').value+' fF 接到'+(el('wire').value==='n'?'鄰線。':'地。');
 const clear=(message)=>{generation++;result=null;el('status').textContent=message;el('results').textContent='';el('plot').replaceChildren();el('files').hidden=true;showDiagram();};
 el('settings').addEventListener('input',()=>clear('設定已變更，請重新模擬。'));
 el('reset').onclick=()=>{el('settings').reset();clear('已還原講義設定，請重新模擬。');};
 el('settings').onsubmit=e=>{
   e.preventDefault();
   clear('正在用 ngspice 計算目前接線。');
   const token=generation,mode=el('mode').value, wire=el('wire').value;
   const project=legacyCouplingProject(mode),[r,g,c]=['r','g','c'].map(key=>el(key).valueAsNumber);
   const devices=Object.fromEntries(project.devices.map(d=>[d.id,d]));
   devices.driver.value=r*1000;devices.ground.value=g;devices.couple.value=c;devices.couple.n=wire;
   const fixed=r===2&&g===20&&c===10&&wire==='n', factor={same:0,quiet:1,opposite:2}[mode];
   queue=queue.then(async()=>{
    if(token!==generation)return;
    const wave=await runPassiveTransient(project);
    if(token!==generation)return;
    result=wave;
    el('status').textContent='已量出輸入與輸出的 0.9 V 上升交越點。';
    el('results').textContent='SPICE 延遲 '+result.delayPs.toFixed(2)+' ps。'+(fixed?'講義手算 '+(Math.LN2*2*(20+factor*10)).toFixed(2)+' ps。':'已修改接線或元件，不套用講義手算。');
    el('plot').innerHTML=plot(wave);
    el('files').hidden=false;
   }).catch(error=>{if(token===generation)el('status').textContent=error.message==='缺少上升交越點'?'目前條件在模擬窗內沒有完整跨過 0.9 V。請試著減小電阻或負載。':'模擬未完成，請檢查設定再重跑。';});
 };
 el('deck').onclick=()=>{if(result)download('a4-rc-current.cir',result.deck,'text/plain');};
 el('csv').onclick=()=>{if(result)download('a4-rc-current.csv','time_ps,input_v,output_v,neighbor_v\n'+Array.from(result.times,(t,i)=>[t*1e12,result.input[i],result.output[i],result.neighbor[i]].join(',')).join('\n')+'\n','text/csv');};
 showDiagram();
 return {open(){root.open=true;}};
}
