// Plain, JSON-roundtrippable editable MOS graph with typed transient probes.
const net = /^(?:0|[a-z][a-z0-9_]{0,15})$/;
const componentId = /^[a-z][a-z0-9_]{0,19}$/i;
const spiceTime = /^\d+(?:\.\d+)?(?:n|p)?$/;
const isFiniteNum = x => typeof x === 'number' && Number.isFinite(x);
const picoseconds=t=>Number(t.replace(/[np]$/, ''))*(t.endsWith('p')?1:t.endsWith('n')?1e3:1e12);
const timeToken = t => typeof t === 'string' && spiceTime.test(t) && isFiniteNum(picoseconds(t));
const decimal = x=>String(x).replace(/^0\./,'.').replace(/^-0\./,'-.');
const check=(ok,message)=>{if(!ok)throw new RangeError(message);};
const mosModels={
 PDEV:'.model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)',
 NDEV:'.model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)',
};
const timeSpec=({step,stop,max}) =>
 [step,stop,max].every(timeToken)&&picoseconds(step)>0&&picoseconds(stop)>=picoseconds(step)&&picoseconds(max)>0&&picoseconds(max)<=picoseconds(stop);
const probeName=p=>p.kind==='voltage'?`v(${p.net})`:`i(${p.source})`;

export function compileMos(project){
 check(project?.version===1&&typeof project.title==='string'&&project.title.length<=110&&!/[\r\n]/.test(project.title),'專案標題或格式無效');
 check(Array.isArray(project.nets)&&project.nets.length<=64&&project.nets.includes('0')&&project.nets.every(n=>net.test(n)&&typeof n==='string')&&new Set(project.nets).size===project.nets.length,'網路名稱須唯一，且須包含接地 0');
 check(Array.isArray(project.parts)&&project.parts.length>0&&project.parts.length<=64,'最多 64 個元件');
 const nets=new Set(project.nets), metadata=new Map(), referenced=new Set();
 const takePins=p=>{for(const n of p){check(nets.has(n),'腳位未連到有效網路');referenced.add(n);}};
 const lines=project.parts.map(p=>{
  check(typeof p?.id==='string'&&componentId.test(p.id)&&!metadata.has(p.id.toLowerCase()),'元件名稱無效或重複');
  metadata.set(p.id.toLowerCase(),p.kind);
  if(p.kind==='dc'||p.kind==='pwl'){
   check(/^v/i.test(p.id)&&p.p!==p.n,'電壓源須有不同的兩端');
   takePins([p.p,p.n]);
   if(p.kind==='dc'){
    check(isFiniteNum(p.v)&&Math.abs(p.v)<=10,'電源電壓需在 ±10 V 內');
    return [p.id,p.p,p.n,String(p.v)].join(' ');
   }
   check(Array.isArray(p.points)&&p.points.length>=2&&p.points.length<=36,'PWL 點數超出 2–36');
   for(const [i,pair] of p.points.entries()){
    check(Array.isArray(pair)&&pair.length===2&&timeToken(pair[0])&&isFiniteNum(pair[1])&&Math.abs(pair[1])<=10,'不合法的 PWL 設定');
    check(!i||picoseconds(pair[0])>picoseconds(p.points[i-1][0]),'PWL 時間須嚴格遞增');
   }
   return `${p.id} ${p.p} ${p.n} PWL(${p.points.map(pair=>pair.join(' ')).join(' ')})`;
  }
  if(p.kind==='cap'){
   check(/^c/i.test(p.id)&&p.p!==p.n&&isFiniteNum(p.ff)&&p.ff>=.01&&p.ff<=10000,'電容須有不同的兩端和 0.01–10000 fF 值');
   takePins([p.p,p.n]);return `${p.id} ${p.p} ${p.n} ${decimal(p.ff)}f`;
  }
  if(p.kind==='mos'){
   check(/^m/i.test(p.id)&&Object.hasOwn(mosModels,p.model)&&[p.w,p.l].every(x=>isFiniteNum(x)&&x>=.01&&x<=100),'MOS 模型或寬長設定無效');
   takePins([p.d,p.g,p.s,p.b]);
   return `${p.id} ${p.d} ${p.g} ${p.s} ${p.b} ${p.model} W=${decimal(p.w)}u L=${decimal(p.l)}u`;
  }
  throw new RangeError('不可辨認的元件類型');
 });
 check(project.tran&&timeSpec(project.tran)&&picoseconds(project.tran.stop)/Math.min(picoseconds(project.tran.step),picoseconds(project.tran.max))<=100000,'不合法或過長的暫態設定');
 const {step,stop,max}=project.tran;
 check(Array.isArray(project.probes)&&project.probes.length>=1&&project.probes.length<=12,'需指定 1–12 個探針');
 const probes=project.probes.map(p=>{
  check(p?.kind==='voltage'?(p.net!=='0'&&referenced.has(p.net)):
    (p?.kind==='sourceCurrent'&&typeof p.source==='string'&&['dc','pwl'].includes(metadata.get(p.source.toLowerCase()))),'探針未接到已連線網路或存在的電壓源');
  return probeName(p);
 });
 check(new Set(probes.map(p=>p.toLowerCase())).size===probes.length,'不能重複選取探針');
 return [project.title,...lines,...Object.values(mosModels),`.tran ${step} ${stop} 0 ${max}`,'.save '+probes.join(' '),'.end',''].join('\n');
}

export function readMos(project,raw){
 const cols=new Map(raw.data.map(x=>[x.name.toLowerCase(),x.values])), t=cols.get('time');
 check(t?.length>1,'模擬沒有回傳時間軸');
 return {t,traces:project.probes.map(p=>{
  const name=probeName(p).toLowerCase(), input=cols.get(name), supply=p.kind==='sourceCurrent';
  check(input?.length===t.length,'模擬沒有回傳 '+name+' 的全部資料');
  // ngspice positive through voltage source is into its + terminal. Export net delivery from + instead.
  return {name,unit:supply?'µA':'V',values:supply?Array.from(input,i=>-i*1e6):Array.from(input)};
 })};
}
export function atMos({t,traces},ns){
 const target=ns*1e-9;
 const j=t.findIndex(x=>x>=target);
 check(j>=0&&target>=t[0],'取樣時間超出模擬範圍');
 const p=Math.max(j-1,0), a=p===j?1:(target-t[p])/(t[j]-t[p]);
 return Object.fromEntries(traces.map(({name,values})=>[name,values[p]+a*(values[j]-values[p])]));
}

// Pin list is computed from the same part objects passed to SPICE, not from a separate diagram model.
export function inspectNet(project,node){
 compileMos(project);
 check(project.nets.includes(node),'只能查看既有網路');
 return project.parts.flatMap(p=>
  (p.kind==='mos'?['d','g','s','b']:['p','n']).filter(k=>p[k]===node).map(pin=>({id:p.id,pin})));
}
