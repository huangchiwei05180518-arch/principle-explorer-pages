// 電路定義：驗證、代入參數、轉成 SPICE 網表、編進網址。
// 電路圖、波形、版圖、測試和文章都只讀這一份定義。格式說明在 tools/elab/README.md。
export const PROCESSES={
 'teach-180@1':{label:'教學參數（Level 1，1.8 V，25 °C），非製程資料',vdd:1.8,temp:25,
  nmos:'NMOS (LEVEL=1 VTO=0.45 KP=110u LAMBDA=0.04)',pmos:'PMOS (LEVEL=1 VTO=-0.45 KP=55u LAMBDA=0.04)'},
 // 有些舊實驗的網表沒有寫溫度，引擎用的是 27 °C。換平台時照原本的溫度算，課文的數字才不會變。
 'teach-180-27c@1':{label:'教學參數（Level 1，1.8 V，27 °C），非製程資料',vdd:1.8,temp:27,
  nmos:'NMOS (LEVEL=1 VTO=0.45 KP=110u LAMBDA=0.04)',pmos:'PMOS (LEVEL=1 VTO=-0.45 KP=55u LAMBDA=0.04)'},
};
export const LIMITS={cases:8,parts:128,stimuli:16,params:8,points:20000,json:65536,url:2000};
export const KINDS={
 nmos:{letter:'M',label:'NMOS',pins:['d','g','s','b'],fields:{w:'um',l:'um'}},
 pmos:{letter:'M',label:'PMOS',pins:['d','g','s','b'],fields:{w:'um',l:'um'}},
 cap:{letter:'C',label:'電容',pins:['p','n'],fields:{value:'fF'}},
 res:{letter:'R',label:'電阻',pins:['p','n'],fields:{value:'ohm'}},
};
// 圖上和畫面上的數字只留到看得懂的位數；網表仍用原值。
export const short=value=>String(Math.abs(value)>=.1?Number(value.toFixed(2)):Number(value.toPrecision(2)));
export const UNIT_TEXT={um:'µm',ohm:'Ω',kohm:'kΩ'};
export const withUnit=(value,unit)=>`${short(value)} ${UNIT_TEXT[unit]??unit}`;
export const PIN_NAMES={d:'汲極',g:'閘極',s:'源極',b:'基板',p:'一端',n:'另一端'};
// 顯示單位 → [物理量, SPICE 字尾]
const UNITS={um:['length','u'],fF:['cap','f'],pF:['cap','p'],ohm:['res',''],kohm:['res','k'],ps:['time','p'],ns:['time','n'],V:['volt','']};
const SCALE={f:1e-15,p:1e-12,n:1e-9,u:1e-6,m:1e-3,k:1e3,'':1};
const ID=/^[A-Za-z][A-Za-z0-9_]{0,11}$/, NET=/^(0|[A-Za-z][A-Za-z0-9_]{0,11})$/, NUMBER=/^(-?\d{1,6}(?:\.\d{1,6})?)([fpnumk]?)$/;
const no=message=>{throw Error(message);};
const object=(value,where)=>value&&typeof value==='object'&&!Array.isArray(value)?value:no(where+' 應該是物件。');
function keys(value,where,required,optional=[]){
 object(value,where);
 for(const key of required)if(!Object.hasOwn(value,key))no(`${where} 缺少 ${key}。`);
 for(const key of Object.keys(value))if(!required.includes(key)&&!optional.includes(key))no(`${where} 有不認得的欄位 ${key}。`);
 return value;
}
const list=(value,where,max)=>Array.isArray(value)&&value.length<=max?value:no(`${where} 應該是清單，最多 ${max} 項。`);
const text=(value,where,max=80)=>typeof value==='string'&&value.length<=max&&!/[\u0000-\u001f]/.test(value)?value:no(`${where} 應該是 ${max} 字以內的單行文字。`);
const finite=(value,where)=>typeof value==='number'&&Number.isFinite(value)?value:no(where+' 應該是數字。');
export const seconds=value=>{const match=NUMBER.exec(value);return match?Number(match[1])*SCALE[match[2]]:no(`時間 ${value} 的寫法不對，例如 80p、1n。`);};

// 橫軸上的位置：暫態是時間（寫成 1n），直流掃描是輸入電壓（直接寫數字，單位 V）。
export const position=(circuit,value)=>circuit.dc?value:seconds(value);

// 欄位值可以是數字（用該欄位的預設單位）或 "{參數名}"。回傳 SPICE 寫法。
function spiceValue(raw,unit,params,where,{positive=false}={}){
 const quantity=UNITS[unit][0], reference=typeof raw==='string'&&/^\{([A-Za-z0-9]+)\}$/.exec(raw);
 let number=raw, suffix=UNITS[unit][1];
 if(reference){
  const param=Object.hasOwn(params,reference[1])?params[reference[1]]:no(`${where} 用到沒有宣告的參數 ${reference[1]}。`);
  if(UNITS[param.unit][0]!==quantity)no(`${where} 的參數 ${reference[1]} 單位不對。`);
  number=param.value;suffix=UNITS[param.unit][1];
 }else if(quantity==='time'){
  const match=typeof raw==='string'&&NUMBER.exec(raw);
  if(!match)no(`${where} 的時間寫法不對，例如 80p、1n。`);
  number=Number(match[1]);suffix=match[2];
 }
 finite(number,where);
 if(Math.abs(number)>1e6||positive&&number<=0)no(where+' 超出可用範圍。');
 return number+suffix;
}
function source(stimulus,params,where){
 if(Object.hasOwn(stimulus,'dc'))return spiceValue(stimulus.dc,'V',params,where);
 if(stimulus.pulse){
  const {lo,hi,...times}=keys(stimulus.pulse,where+' 脈波',['lo','hi','delay','rise','fall','width','period']);
  const at=key=>spiceValue(times[key],'ns',params,`${where} ${key}`,{positive:key!=='delay'});
  return `PULSE(${spiceValue(lo,'V',params,where)} ${spiceValue(hi,'V',params,where)} ${['delay','rise','fall','width','period'].map(at).join(' ')})`;
 }
 const points=list(stimulus.pwl,where+' pwl',64);
 let before=-1;
 return `PWL(${points.flatMap(point=>{
  if(!Array.isArray(point)||point.length!==2)no(where+' pwl 每點要有時間和電壓。');
  const time=spiceValue(point[0],'ns',params,where);
  if(seconds(time)<=before)no(where+' pwl 的時間要遞增。');
  before=seconds(time);
  return [time,spiceValue(point[1],'V',params,where)];
 }).join(' ')})`;
}
function checkMeasure(name,measure,nets,mos,{dc,spot}){
 const where='量測 '+name, edge=value=>{const parsed=parseEdge(value);if(!nets.has(parsed.net))no(`${where} 找不到網路 ${parsed.net}。`);};
 keys(measure,where,['unit'],['label','digits','from','to','cross','at','of','peak','min','within']);
 if(!['ps','ns','V','uA'].includes(measure.unit))no(where+' 的單位要是 ps、ns、V 或 uA。');
 if(dc&&(measure.from||!['V','uA'].includes(measure.unit)))no(where+' 用在直流掃描時不能量時間，單位要是 V 或 uA。');
 if(measure.digits!==undefined&&!(Number.isInteger(measure.digits)&&measure.digits>=0&&measure.digits<=6))no(where+' 的小數位數不對。');
 if(measure.label!==undefined)text(measure.label,where);
 if(measure.from&&measure.to){edge(measure.from);edge(measure.to);}
 else if(measure.cross)edge(measure.cross);
 else {
  const trace=parseTrace(measure.of??measure.peak??measure.min??'');
  if(!(trace.net?nets:mos).has(trace.net??trace.part))no(where+' 找不到要量的訊號。');
  if(measure.of)spot(measure.at,where);
  if(measure.min&&!(list(measure.within,where,2).length===2&&spot(measure.within[0],where)<spot(measure.within[1],where)))no(where+' 要用 within 寫範圍。');
 }
}
// "v(Y)" 或 "id(MN1)"
export function parseTrace(value){
 const match=/^(v|id)\(([A-Za-z0-9_]+)\)$/.exec(value)??no(`訊號 ${value} 的寫法不對，例如 v(Y) 或 id(MN1)。`);
 return match[1]==='v'?{net:match[2]}:{part:match[2]};
}
// "v(A) rise 0.9"
export function parseEdge(value){
 const match=/^v\(([A-Za-z0-9_]+)\) (rise|fall) (\d+(?:\.\d+)?)$/.exec(value)??no(`交越點 ${value} 的寫法不對，例如 v(A) rise 0.9。`);
 return {net:match[1],direction:match[2],level:Number(match[3])};
}
// 一份定義可以有幾個具名條件。每個條件只寫和主電路不同的地方；flatten 把其中一個條件攤成沒有 cases 的普通定義。
const merge=(base,patch=[])=>{
 const rest=new Map(patch.map(item=>[item.id,item]));
 const forms=['dc','pulse','pwl'];
 const joined=base.map(item=>{
  const change=rest.get(item.id);
  if(!change)return item;
  rest.delete(item.id);
  const kept={...item};
  if(forms.some(form=>Object.hasOwn(change,form)))for(const form of forms)delete kept[form];
  return {...kept,...change};
 });
 return [...joined,...rest.values()];
};
export const caseKeys=def=>Object.keys(def.cases??{});
export function flatten(def,key){
 if(!def.cases){if(key!==undefined)no(`這個電路沒有條件 ${key}。`);return def;}
 const first=caseKeys(def)[0], name=key??first;
 if(!Object.hasOwn(def.cases,name))no(`這個電路沒有條件 ${name}。`);
 const {cases,...base}=def, patch=cases[name];
 const flat={...base,parts:merge(base.parts,patch.parts),stimuli:merge(base.stimuli,patch.stimuli),measures:{...base.measures,...patch.measures}};
 if(patch.old!==undefined)flat.lesson={...base.lesson,old:patch.old};
 // 這個條件用不到的參數不留，免得出現拉了沒反應的滑桿。
 const used=JSON.stringify([flat.parts,flat.stimuli]);
 flat.params=Object.fromEntries(Object.entries(base.params??{}).filter(([param])=>used.includes(`"{${param}}"`)).map(([param,item])=>[param,{...item,value:patch.set?.[param]??item.value}]));
 flat.tests=(base.tests??[]).filter(test=>(test.case??name)===name).map(({case:_,...test})=>test);
 flat.figures=Object.fromEntries(Object.entries(base.figures??{}).filter(([,figure])=>(figure.cases??[figure.case??first]).includes(name)).map(([id,{case:_,cases:__,...figure}])=>[id,figure]));
 return flat;
}
function checkCases(def){
 const names=Object.keys(object(def.cases,'cases'));
 if(!names.length||names.length>LIMITS.cases)no(`條件要有 1 到 ${LIMITS.cases} 個。`);
 for(const name of names){
  if(!/^[a-z0-9][a-z0-9-]{0,23}$/.test(name))no(`條件名 ${name} 不能用。`);
  const where='條件 '+name, patch=keys(def.cases[name],where,['label'],['set','parts','stimuli','measures','old']);
  text(patch.label,where,24);
  for(const key of ['parts','stimuli'])for(const item of list(patch[key]??[],where,LIMITS[key]))if(typeof object(item,where).id!=='string')no(where+' 的每一項都要有 id。');
  for(const param of Object.keys(object(patch.set??{},where)))if(!Object.hasOwn(def.params??{},param))no(`${where} 用到沒有宣告的參數 ${param}。`);
  object(patch.measures??{},where);
 }
 const known=(name,where)=>{if(!names.includes(name))no(`${where} 用到沒有的條件 ${name}。`);};
 for(const test of list(def.tests??[],'tests',32))if(object(test,'測項').case!==undefined)known(test.case,'測項 '+test.name);
 for(const [id,figure] of Object.entries(object(def.figures??{},'figures')))for(const name of list(object(figure,id).cases??(figure.case===undefined?[]:[figure.case]),'圖 '+id,4))known(name,'圖 '+id);
}
// 返回課文和舊實驗頁的連結。定義可能來自別人給的網址，所以只收本站課文的短路徑。
function checkLesson(lesson){
 keys(lesson,'lesson',['page','title'],['old']);text(lesson.title,'lesson',40);
 if(!/^[a-z0-9-]+\/(#[\p{L}\p{N}-]+)?$/u.test(lesson.page))no('lesson 的 page 寫法不對。');
 if(lesson.old!==undefined&&!/^([a-z0-9-]+\/)?(\?[A-Za-z0-9=&-]*)?$/.test(lesson.old))no('lesson 的 old 寫法不對。');
}
// 檢查整份定義並代入參數。overrides 只能改已宣告的參數，且要在上下限內。有 cases 時檢查每個條件，回傳 key 那一個。
export function resolve(definition,overrides={},key){
 if(Object.hasOwn(object(definition,'定義'),'cases')){
  list(definition.parts,'parts',LIMITS.parts);list(definition.stimuli,'stimuli',LIMITS.stimuli);checkCases(definition);
  for(const name of caseKeys(definition))resolve(flatten(definition,name));
  return resolve(flatten(definition,key),overrides);
 }
 const def=keys(definition,'定義',['v','id','title','use','parts','stimuli','runs'],['params','measures','tests','figures','note','lesson','watch','live']);
 if(key!==undefined)no(`這個電路沒有條件 ${key}。`);
 if(def.lesson!==undefined)checkLesson(def.lesson);
 if(def.v!==1)no('只支援第 1 版定義。');
 if(!/^[a-z0-9][a-z0-9-]{0,39}$/.test(def.id))no('id 只能用小寫英數字和連字號。');
 text(def.title,'title');if(def.note!==undefined)text(def.note,'note',200);
 const process=Object.hasOwn(PROCESSES,def.use)?PROCESSES[def.use]:no(`沒有名為 ${def.use} 的電晶體參數。`);
 const params={};
 const declared=Object.entries(object(def.params??{},'params'));
 if(declared.length>LIMITS.params)no(`參數最多 ${LIMITS.params} 個。`);
 for(const [name,param] of declared){
  if(!/^[A-Za-z][A-Za-z0-9]{0,11}$/.test(name)||['def','view','case'].includes(name))no(`參數名 ${name} 不能用。`);
  keys(param,'參數 '+name,['value','unit','min','max'],['label','step']);
  if(!Object.hasOwn(UNITS,param.unit))no(`參數 ${name} 的單位不認得。`);
  const value=overrides[name]??param.value;
  for(const key of ['min','max'])finite(param[key],`參數 ${name} ${key}`);
  finite(value,'參數 '+name);
  if(value<param.min||value>param.max)no(`${param.label??name} 要在 ${param.min} 到 ${param.max} ${param.unit} 之間。`);
  if(param.step!==undefined&&!(finite(param.step,name)>0))no(`參數 ${name} 的間距要大於 0。`);
  if(param.label!==undefined)text(param.label,'參數 '+name,20);
  params[name]={...param,value};
 }
 for(const name of Object.keys(overrides))if(!Object.hasOwn(params,name))no(`這個電路沒有參數 ${name}。`);
 const ids=new Set(), spelling=new Map();
 const useId=id=>{if(typeof id!=='string'||!ID.test(id))no(`元件名 ${id} 不能用。`);const key=id.toLowerCase();if(ids.has(key))no(`元件名 ${id} 重複。`);ids.add(key);};
 // SPICE 不分大小寫，gnd 會被當成 0；同一條線只准一種寫法。
 const useNet=(net,where)=>{
  if(typeof net!=='string'||!NET.test(net)||/^gnd$/i.test(net))no(`${where} 的網路名 ${net} 不能用；接地請寫 0。`);
  const key=net.toLowerCase();
  if(spelling.has(key)&&spelling.get(key)!==net)no(`網路 ${net} 和 ${spelling.get(key)} 大小寫不同，會被當成同一條線。`);
  spelling.set(key,net);return net;
 };
 const parts=list(def.parts,'parts',LIMITS.parts).map(part=>{
  object(part,'元件');
  const kind=Object.hasOwn(KINDS,part.kind)?KINDS[part.kind]:no(`不支援元件種類 ${part.kind}。`);
  keys(part,'元件 '+part.id,['id','kind',...kind.pins,...Object.keys(kind.fields)]);
  useId(part.id);
  const spice={};
  for(const [field,unit] of Object.entries(kind.fields))spice[field]=spiceValue(part[field],unit,params,`${part.id} ${field}`,{positive:true});
  for(const pin of kind.pins)useNet(part[pin],part.id);
  return {...part,spice};
 });
 const stimuli=list(def.stimuli,'stimuli',LIMITS.stimuli).map(stimulus=>{
  const forms=['dc','pulse','pwl'].filter(key=>Object.hasOwn(object(stimulus,'訊號源'),key));
  if(forms.length!==1)no(`訊號源 ${stimulus.id} 要在 dc、pulse、pwl 之中選一種。`);
  keys(stimulus,'訊號源 '+stimulus.id,['id','p',forms[0]],['supply']);
  // 電源要明寫；固定為 1 的輸入電壓和電源相同，不能用電壓猜。
  if(Object.hasOwn(stimulus,'supply')&&(stimulus.supply!==true||stimulus.dc!==process.vdd))no(`電源 ${stimulus.id} 要寫 supply: true，電壓是 ${process.vdd} V。`);
  useId(stimulus.id);useNet(stimulus.p,stimulus.id);
  if(stimulus.p==='0')no(`訊號源 ${stimulus.id} 不能接到 0。`);
  return {...stimulus,spice:source(stimulus,params,stimulus.id)};
 });
 if(new Set(stimuli.map(item=>item.p)).size!==stimuli.length)no('同一條線不能接兩個訊號源。');
 const {tran,dc}=keys(def.runs,'runs',[],['tran','dc']);
 if(Boolean(tran)===Boolean(dc))no('runs 要在 tran、dc 之中選一種。');
 let start=0,stop,sweep;
 if(tran){
  keys(tran,'tran',['step','stop']);
  const step=seconds(tran.step);stop=seconds(tran.stop);
  if(!(step>0&&stop>step&&stop/step<=LIMITS.points))no(`暫態分析最多 ${LIMITS.points} 點。`);
 }else{
  // 直流掃描：把一個固定電壓的輸入從 from 調到 to，每一點都解穩定狀態。
  keys(dc,'dc',['source','from','to','step']);
  const item=stimuli.find(item=>item.id===dc.source);
  if(!item||item.supply||!Object.hasOwn(item,'dc'))no(`直流掃描的 ${dc.source} 要是固定電壓的輸入。`);
  for(const key of ['from','to','step'])if(Math.abs(finite(dc[key],'dc '+key))>100)no(`dc ${key} 超出可用範圍。`);
  if(!(dc.step>0&&dc.to>dc.from&&(dc.to-dc.from)/dc.step<=LIMITS.points))no(`直流掃描最多 ${LIMITS.points} 點，to 要大於 from。`);
  start=dc.from;stop=dc.to;sweep={...dc,net:item.p};
 }
 const spot=(value,where)=>{if(!sweep)return seconds(value);if(!(finite(value,where)>=start&&value<=stop))no(`${where} 的電壓要在 ${start} 到 ${stop} V 之間。`);return value;};
 const nets=new Set(spelling.values()), mos=new Set(parts.filter(part=>part.kind.endsWith('mos')).map(part=>part.id));
 for(const [name,measure] of Object.entries(object(def.measures??{},'measures'))){if(!ID.test(name))no(`量測名 ${name} 不能用。`);checkMeasure(name,measure,nets,mos,{dc:sweep,spot});}
 for(const net of list(def.watch??[],'watch',6))if(typeof net!=='string'||!NET.test(net))no('watch 要寫網路名。'); // 改接線後可能少了其中一條，畫面會略過，不擋。
 // 即時互動：拖滑桿就重算、滑過導線讀數字、電流動畫。at 是打開頁面時停在哪一刻。
 const live=def.live&&{at:sweep?spot(keys(def.live,'live',['at']).at,'live at'):seconds(keys(def.live,'live',['at']).at)};
 if(live&&!(live.at>=start&&live.at<=stop))no('live 的 at 要在模擬範圍內。');
 checkTests(def,params,nets);checkFigures(def,params,nets,mos,spot);
 const supply=stimuli.filter(item=>item.supply).map(item=>item.p);
 return {id:def.id,title:def.title,process,params,parts,stimuli,...(sweep?{dc:sweep}:{tran}),start,stop,nets:[...nets],supply,...(live&&{live}),watch:def.watch,measures:def.measures??{},tests:def.tests??[],figures:def.figures??{}};
}
const overridesOk=(values,params,where)=>{for(const [name,value] of Object.entries(object(values,where))){if(!Object.hasOwn(params,name))no(`${where} 用到沒有宣告的參數 ${name}。`);if(!(finite(value,where)>=params[name].min&&value<=params[name].max))no(`${where} 的 ${name} 超出範圍。`);}};
const range=(value,where)=>{if(!Array.isArray(value)||value.length!==2||!(finite(value[0],where)<finite(value[1],where)))no(where+' 的上下限不對。');};
function checkTests(def,params,nets){
 for(const test of list(def.tests??[],'tests',32)){
  const form=['vectors','expect','trend'].filter(key=>Object.hasOwn(object(test,'測項'),key)), where='測項 '+test.name;
  if(form.length!==1)no(where+' 要在 vectors、expect、trend 之中選一種。');
  keys(test,where,['name','why',form[0]],['at']);
  text(test.name,where,40);text(test.why,where+' 的理由',160);
  if(test.at)overridesOk(test.at,params,where);
  if(test.vectors)for(const row of list(test.vectors,where,256))for(const [net,value] of Object.entries(object(row,where))){
   if(!nets.has(net))no(`${where} 找不到網路 ${net}。`);
   if(![0,1,null].includes(value))no(where+' 的向量只能填 0、1；還沒填的預期值用 null。');
  }
  const known=name=>{if(!Object.hasOwn(def.measures??{},name))no(`${where} 找不到量測 ${name}。`);};
  if(test.expect)for(const [name,limits] of Object.entries(object(test.expect,where))){known(name);if(limits!==null)range(limits,where);}
  if(test.trend){
   const {measure,param,values,ratio}=keys(test.trend,where,['measure','param','values'],['ratio']);
   known(measure);if(!Object.hasOwn(params,param))no(where+' 的參數沒有宣告。');
   if(list(values,where,12).length<2)no(where+' 至少要兩個參數值。');
   values.forEach(value=>overridesOk({[param]:value},params,where));
   if(ratio)range(ratio,where);
  }
 }
}
export const COLORS={orange:'#b4540a',purple:'#7a2f8f',green:'#1c7a5c',red:'#8a1f3c'};
function checkFigures(def,params,nets,mos,spot){
 for(const [name,figure] of Object.entries(object(def.figures??{},'figures'))){
  const where='圖 '+name;
  if(!ID.test(name))no(where+' 的名稱不能用。');
  object(figure,where);
  text(figure.alt,where+' 的替代文字',200);
  if(figure.view==='wave'){
   keys(figure,where,['view','alt','traces','window'],['sweep','marks','title','relative','colors','at','rows','labels']);
   // 電流只能畫在分列的圖裡：它有自己的刻度，不能和電壓共用一條軸。
   if(!figure.rows&&figure.traces.some(trace=>parseTrace(trace).part))no(where+' 要畫電流時，rows 要寫 true。');
   for(const [id,name] of Object.entries(object(figure.labels??{},where))){if(!nets.has(id)&&!mos.has(id))no(`${where} 找不到 ${id}。`);text(name,where,16);}
   for(const trace of list(figure.traces,where,figure.rows?8:6)){const parsed=parseTrace(trace);if(!(parsed.net?nets:mos).has(parsed.net??parsed.part))no(`${where} 找不到 ${trace}。`);}
   if(list(figure.window,where,2).length!==2||!(spot(figure.window[0],where)<spot(figure.window[1],where)))no(where+' 的範圍不對。');
   for(const [param,values] of Object.entries(object(figure.sweep??{},where)))for(const value of list(values,where,4))overridesOk({[param]:value},params,where);
   if(figure.title!==undefined)text(figure.title,where,40);
   for(const [trace,color] of Object.entries(object(figure.colors??{},where)))if(!figure.traces.includes(trace)||!(Object.hasOwn(COLORS,color)||color==='gray'))no(`${where} 的顏色設定 ${trace} 不對。`);
   if(figure.relative!==undefined&&!(figure.relative===true&&figure.marks?.length))no(where+' 的 relative 要寫 true，而且要有 marks。');
   for(const time of list(figure.at??[],where,4))if(!(spot(time,where)>=spot(figure.window[0],where)&&spot(time,where)<=spot(figure.window[1],where)))no(where+' 的取樣位置要在圖的範圍內。');
   if(figure.rows!==undefined&&figure.rows!==true)no(where+' 的 rows 要寫 true。');
   for(const mark of list(figure.marks??[],where,4))if(!def.measures?.[mark]?.from)no(`${where} 只能標示有起點和終點的量測。`);
  }else if(figure.view==='schematic'){
   keys(figure,where,['view','alt'],['labels','gates','state','file','widthUnit','names','feedback','large','heads','title','only']);
   if(figure.title!==undefined)text(figure.title,where,40);
   for(const net of list(figure.only??[],where,8))if(!nets.has(net))no(`${where} 找不到網路 ${net}。`);
   if(figure.only&&(figure.gates||figure.state))no(where+' 的 only 不能和 gates、state 並用。');
   for(const [net,name] of Object.entries(object(figure.heads??{},where))){if(!nets.has(net))no(`${where} 找不到網路 ${net}。`);text(name,where,16);}
   for(const key of ['gates','large'])if(figure[key]!==undefined&&figure[key]!==true)no(`${where} 的 ${key} 要寫 true。`);
   // 元件可以換成課文裡的叫法；回授線只能接在 PMOS 的閘極。
   const known=id=>def.parts.find(part=>part.id===id);
   for(const [id,name] of Object.entries(object(figure.names??{},where))){if(!known(id))no(`${where} 找不到元件 ${id}。`);text(name,where,16);}
   if(figure.feedback!==undefined&&(known(figure.feedback)?.kind!=='pmos'||figure.gates||figure.state||figure.widthUnit))no(where+' 的 feedback 要寫一顆 PMOS，而且不能和 gates、state、widthUnit 並用。');
   if(figure.widthUnit!==undefined&&(!(finite(figure.widthUnit,where)>0)||figure.gates||figure.state))no(where+' 的 widthUnit 要大於 0，而且不能和 gates、state 並用。');
   // 另外存成獨立圖檔，給圖說裡的「開原尺寸圖」這類連結用。只收檔名，資料夾由產圖腳本決定。
   if(figure.file!==undefined&&!/^[a-z0-9][a-z0-9-]{0,39}\.svg$/.test(figure.file))no(where+' 的 file 要是小寫英數字和連字號組成的 .svg 檔名。');
   if(figure.state!==undefined){
    // 導通狀態圖：每個輸入都要給 0 或 1，替代文字也要寫出同一組輸入，才不會圖文各說各的。
    const inputs=def.stimuli.filter(item=>!item.supply).map(item=>item.p), given=Object.entries(object(figure.state,where+' 的 state'));
    if(figure.gates)no(where+' 的 state 和 gates 只能選一種。');
    if(given.length!==inputs.length||!given.every(([net,value])=>inputs.includes(net)&&(value===0||value===1)))no(`${where} 的 state 要替每個輸入（${inputs.join('、')}）寫 0 或 1。`);
    for(const [net,value] of given)if(!figure.alt.includes(`${net}＝${value}`))no(`${where} 的替代文字要寫出 ${net}＝${value}。`);
   }
   for(const [net,name] of Object.entries(object(figure.labels??{},where))){if(!nets.has(net))no(`${where} 找不到網路 ${net}。`);text(name,where,16);}
  }
  else if(figure.view==='layout'){keys(figure,where,['view','alt'],['cut']);if(figure.cut!==undefined&&!['n','p'].includes(figure.cut))no(where+' 的剖面要是 n 或 p。');}
  else no(where+' 的 view 要是 wave、schematic 或 layout。');
 }
}
// 網表。vector 有給時，把輸入固定在該組邏輯值並改算靜態工作點。
export const sourceName=id=>'V'+id, partName=part=>KINDS[part.kind].letter+part.id;
// 即時互動要顯示電容的充放電電流，另外請引擎存下來；不影響計算步驟。
export const probed=circuit=>circuit.live&&!circuit.dc?circuit.parts.filter(part=>part.kind==='cap'):[];
export function toDeck(circuit,{title='elab',vector}={}){
 const mos=circuit.parts.filter(part=>part.kind.endsWith('mos'));
 const fixed=item=>vector&&Object.hasOwn(vector,item.p)?String(vector[item.p]?circuit.process.vdd:0):item.spice;
 const lines=circuit.parts.map(part=>{
  const head=[partName(part),...KINDS[part.kind].pins.map(pin=>part[pin])].join(' ');
  return part.kind.endsWith('mos')?`${head} ${part.kind.toUpperCase()}X L=${part.spice.l} W=${part.spice.w}`:`${head} ${part.spice.value}`;
 });
 return [title,...circuit.stimuli.map(item=>`${sourceName(item.id)} ${item.p} 0 ${fixed(item)}`),...lines,
  `.model PMOSX ${circuit.process.pmos}`,`.model NMOSX ${circuit.process.nmos}`,`.temp ${circuit.process.temp}`,
  vector?'.op':circuit.dc?`.dc ${sourceName(circuit.dc.source)} ${circuit.dc.from} ${circuit.dc.to} ${circuit.dc.step}`:`.tran ${circuit.tran.step} ${circuit.tran.stop} 0 ${circuit.tran.step}`,
  '.save '+[...circuit.nets.filter(net=>net!=='0').map(net=>`v(${net})`),...mos.map(part=>`@${partName(part).toLowerCase()}[id]`),...(vector?[]:probed(circuit)).map(part=>`@${partName(part).toLowerCase()}[i]`)].join(' '),'.end'].join('\n');
}
// 接線提醒：不擋模擬，只告訴讀者哪裡可能漏接。
export function wiringNotes(circuit){
 const use=new Map();
 const add=(net,name)=>use.set(net,[...(use.get(net)??[]),name]);
 for(const part of circuit.parts)for(const pin of KINDS[part.kind].pins)add(part[pin],`${part.id} ${PIN_NAMES[pin]}`);
 for(const item of circuit.stimuli)add(item.p,item.id);
 const notes=[...use].filter(([net,pins])=>net!=='0'&&pins.length===1).map(([net,[pin]])=>`${net} 只接到 ${pin}，沒有接到其他地方。`);
 if(!use.has('0'))notes.unshift('沒有任何元件接地。');
 return notes;
}

// 網址：1.＋base64url(deflate-raw(JSON))。放在 # 後面，不會送到伺服器。
async function pipe(bytes,stream,max=Infinity){
 const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader(), chunks=[];
 let size=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)break;
  size+=value.length;
  if(size>max){await reader.cancel();no('網址裡的電路太大。');}
  chunks.push(value);
 }
 return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
export async function encode(definition){
 const bytes=await pipe(new TextEncoder().encode(JSON.stringify(definition)),new CompressionStream('deflate-raw'));
 return '1.'+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export async function decode(code){
 if(!/^1\.[A-Za-z0-9_-]{1,8000}$/.test(code))no('網址裡的電路格式不對。');
 let parsed;
 try{
  const bytes=Uint8Array.from(atob(code.slice(2).replaceAll('-','+').replaceAll('_','/')),char=>char.charCodeAt(0));
  parsed=JSON.parse(new TextDecoder().decode(await pipe(bytes,new DecompressionStream('deflate-raw'),LIMITS.json)));
 }catch(error){no(/太大/.test(error.message)?error.message:'網址裡的電路讀不出來，可能複製時少了一段。');}
 resolve(parsed);
 return flatten(parsed);
}
