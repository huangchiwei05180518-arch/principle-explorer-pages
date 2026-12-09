import {calculate,normalizeProject,timeWindows} from '../scheduler.mjs?v=binding-ledger-1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
export const compareAdders=(ops,counts)=>compareResources(ops,counts,'ADD');
export function compareResources(ops,counts,variable){
 if(!['ADD','MUL'].includes(variable))throw Error('找不到可以比較的單元種類。');
 const model=normalizeProject(ops);timeWindows(model);
 const fixed=variable==='ADD'?'MUL':'ADD',value=counts?.[fixed];
 const labels={ADD:'加法類單元',MUL:'乘法器'};
 if(!Number.isInteger(value)||value<0||value>4)throw Error(labels[fixed]+'數量須在 0 到 4 之間。');
 if(!model.some(o=>o.kind===variable))return {supported:false,reason:variable==='ADD'?
  '目前沒有加、減或比較運算，變更加法類單元不適用。':'目前沒有乘法運算，變更乘法器不適用。'};
 if(value===0&&model.some(o=>o.kind===fixed))return {supported:false,reason:'這組運算需要'+labels[fixed]+'；兩側都必須保留同樣可用的資源。'};
 const scenarios=[1,2].map(count=>{
  const data=calculate(ops,{[variable]:count,[fixed]:value});
  const completed=new Map();
  for(const s of data.steps)for(const job of s.busy)
   if(job.writeEnable)completed.set(job.op,{beat:s.beat,value:s.writeback.find(v=>v.register==='R_'+job.op).value});
  return {ADD:variable==='ADD'?count:value,[variable]:count,count,...data,completed,finish:data.steps.length};
 });
 return {supported:true,multipliers:counts.MUL,variable,variableLabel:labels[variable],fixedLabel:labels[fixed],fixedCount:value,scenarios,ops:ops.map(o=>o.id),defaultOp:model.some(o=>o.id==='C')?'C':model.at(-1).id};
}
const t=(x,y,v,opts='')=>'<text x="'+x+'" y="'+y+'" '+opts+'>'+esc(v)+'</text>';
const b=(x,y,w,h,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+fill+'"/>';
const clip=v=>v.length>8?v.slice(0,7)+'…':v;
export function compareSvg(report,{target=report.defaultOp,full=false}={}){
 if(!report.supported||!report.ops.includes(target))throw Error('目前沒有可用的運算配置對照。');
 const max=Math.max(...report.scenarios.map(x=>x.finish)),n=Math.min(full?max:8,max);
 const mark=Math.max(...report.scenarios.map(x=>x.completed.get(target).beat));
 const begin=full?1:Math.min(Math.max(1,max-n+1),Math.floor((mark-1)/8)*8+1);
 const width=196+n*51*2,height=116+Math.max(...report.scenarios.map(c=>c.resources.length))*32;
 const gap=14,col=(width-gap)/2;
 let s=b(0,0,width,height,'#fffdf7')+
  t(12,22,'相同運算｜1 vs 2 個'+report.variableLabel,'font-size="16" font-weight="700"')+
  t(12,42,'兩側固定 '+report.fixedCount+' 個'+report.fixedLabel+'。實色＝占用；◆＝拍末寫回。');
 for(const [i,c] of report.scenarios.entries()){
  const x=i*(col+gap)+8;
  const lat=c.completed.get(target);
  s+='<g '+(report.variable==='ADD'?'data-adders':'data-multipliers')+'="'+c.count+'"><title>'+
   esc(c.count+' 個'+report.variableLabel+'；'+target+' 第 '+lat.beat+' 拍寫回')+'</title>'+
   t(x,62,c.count+' 個｜總 '+c.finish+' 拍；'+target+' 於 '+lat.beat+' 拍寫回','font-weight="700"');
  for(let j=0;j<n;j++){
   const beat=begin+j,cell=x+65+j*51;
   s+=t(cell+24,82,String(beat),'text-anchor="middle"');
  }
  for(const [k,r] of c.resources.entries()){
   const y=91+k*32;
   s+=t(x,y+16,r.kind+r.unit,'font-weight="700"');
   for(let j=0;j<n;j++){
    const beat=begin+j,cell=x+65+j*51;
    const step=c.steps[beat-1],o=step?.busy.find(job=>job.kind===r.kind&&job.unit===r.unit);
    const active=o?.op===target;
    s+='<g data-beat="'+beat+'"'+(o?' data-op="'+esc(o.op)+'" data-write="'+Number(o.writeEnable)+'"':'')+'>'+
     b(cell,y,47,25,o?(active?'#f2dba9':'#d8ede2'):(step?'#f4f2eb':'#faf9f4'));
    if(o)s+='<title>'+esc(o.op+(o.writeEnable?' 寫回':' 占用'))+'</title>'+
     t(cell+23.5,y+16,clip(o.op)+(o.writeEnable?' ◆':''),'text-anchor="middle" font-size="11"');
    s+='</g>';
   }
  }
  s+='</g>';
 }
 if(n<max)s+=t(12,height-9,'預覽第 '+begin+'–'+(begin+n-1)+' 拍；下載 SVG 查看完整時序。');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" width="'+width+'" height="'+height+
  '" role="img" aria-label="兩種單元配置的逐拍對照" font-family="system-ui,sans-serif" font-size="13" fill="#203d39">'+s+'</svg>';
}
