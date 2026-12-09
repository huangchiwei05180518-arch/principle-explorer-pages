import {observeU7,setU7Operand,u7Project} from './u7-project.mjs?v=u7-csa4-1';

export const u7Lessons=Object.freeze({'u7-editable-addsub':'addsub','u7-editable-addsub4':'addsub4','u7-editable-csa':'csa','u7-editable-csa4':'csa4','u7-editable-csa4-cpa':'csa4cpa'});
const config=Object.freeze({
 addsub4:{title:'U7｜可編輯的四位元加減器',note:'以原課程的四級接法接成真正的可編輯電路。SUB 同時控制 B′ 與 C₀。可從同一份電路觀察 B′3、C₃、C₄ 與溢位的波形。',
  controls:[['a','四位元 A',16],['b','四位元 B',16],['sub','運算',2]],
  initial:{a:3,b:5,sub:1},
  exercise:'把 B′2 的 A 腳從 B2 改接 B1，再看低四位。不改原操作時，這個範例應顯示 A − B 的低四位為 1110。'},
 addsub:{title:'U7｜可編輯的二位元加減器',note:'兩級共用接線：SUB 同時接到 B 的反相控制與最低位進位。原課程仍保留完整四位元範例。',
  controls:[['a','二位元 A',4],['b','二位元 B',4],['sub','運算',2]],
  initial:{a:1,b:2,sub:1},
  exercise:'改一條線試試：把 B′1 的 A 腳從 B1 接到 B0，再看實際和與數學參考是否仍相同。'},
 csa4:{title:'U7｜可編輯的四欄進位儲存',note:'四個全加器各自把 A、B、C 的同位輸入壓成 S、K 兩列；K 左移一位才是進位列。這個工作圖只接到兩列輸出，S＋2K 是算術讀數。',
  controls:[['a','四位元 A',16],['b','四位元 B',16],['c','四位元 C',16]],
  initial:{a:15,b:7,c:3},
  exercise:'把 Carry3 的來源從 K3 改接 K2，再比較兩列的加權和值與原本的 A＋B＋C。'},
 csa4cpa:{title:'U7｜四欄壓縮與接線實作的最終加法器',note:'沿用四欄壓縮，再用實際接線把 S 與左移的 K 相加。這裡 S、K 是內部訊號；Total0–Total5 是可接探針的六個輸出。',
  controls:[['a','四位元 A',16],['b','四位元 B',16],['c','四位元 C',16]],
  initial:{a:15,b:7,c:3},
  exercise:'把 CPA P4 的 B 腳從 K3 改接 K2。S＋2K 的讀數不變，但六個輸出代表的結果會變。'},
 csa:{title:'U7｜可編輯的雙欄進位儲存',note:'只做兩欄 3→2 壓縮；K 的權重是 S 的兩倍。此處的 S＋2K 是根據輸出的算術讀數，不是另一級已接線的加法器。',
  controls:[['a','二位元 A',4],['b','二位元 B',4],['c','二位元 C',4]],
  initial:{a:2,b:2,c:1},
  exercise:'改一條線試試：把 Carry1 的來源從 K1 接到 K0，再比較兩列的加權和值。'},
});
const graphKind=kind=>kind==='addsub4'?'addsub':kind.startsWith('csa')?'csa':kind;
const widthOf=kind=>kind.includes('4')?4:2;
const wired=kind=>kind==='csa4cpa';
export function u7EntryProject(kind,params){
 const width=widthOf(kind),p=u7Project(graphKind(kind),width,wired(kind)),initial=config[kind].initial;
 for(const [name,initialValue] of Object.entries(initial)){
  let value=params.get(name==='sub'?'op':name);
  value=name==='sub'?({add:0,sub:1})[value]:/^(0|[1-9]|1[0-5])$/.test(value??'')&&Number(value)<(1<<width)?Number(value):undefined;
  setU7Operand(p,graphKind(kind),name,Number.isInteger(value)?value:initialValue,width);
 }
 return p;
}
const n=(value)=>value??'—';
const w=(value,width=2)=>value===null||value===undefined?'—':value.toString(2).padStart(width,'0');
export function u7Readings(kind,observation){
 const width=widthOf(kind),add=graphKind(kind)==='addsub',word=width===4?'四':'二';
 const {values:v,reference,canonical,reason,inputs}=observation;
 const missing='目前無法讀取相關輸出'+(reason?'：'+reason:'。');
 const ref=reference===null?'數學參考：缺少原輸入。':add?
   '數學參考：A '+(inputs.sub?'−':'+')+' B 的低'+word+'位為 '+w(reference,width)+'。':
   '數學參考：A＋B＋C＝'+reference+'。';
 const result=!v||v.sum===null?missing:add?
   '實際低'+word+'位：'+w(v.sum,width)+'；B′：'+w(v.effectiveB,width)+'；'+(width===4?'C₀→C₄':'C₀→C₂')+'：'+v.carry.map(n).join(' → ')+'；無號借位：'+(inputs.sub===0?'不適用':n(v.borrow))+'；有號溢位：'+n(v.overflow)+'。':
   '實際兩列：S＝'+w(v.sum,width)+'，K＝'+w(v.carry,width)+'；算術讀數 S＋2K＝'+n(v.total)+'。'+(wired(kind)?' 實際 CPA 六位輸出：'+w(v.wiredTotal,6)+'（'+n(v.wiredTotal)+'）。':'');
 return {result,ref,topology:canonical?'接線與這個教學小例相同。':'接線或元件已與教學小例不同；實際結果依目前電路讀取。'};
}
export function mountU7(host,kind,query,{current,update,replace}){
 if(!Object.hasOwn(config,kind))return {refresh(){}};
 const spec=config[kind], width=widthOf(kind), doc=host.ownerDocument;
 const make=(tag,text)=>{const el=doc.createElement(tag);if(text)el.textContent=text;return el;};
 const section=make('section');section.className='card u7-compact';
 const heading=make('h2',spec.title);heading.id='u7-editable-heading';
 section.setAttribute('aria-labelledby',heading.id);
 const controls=make('div');controls.className='bar u7-inputs';
 const selects={};
 for(const [op,label,count] of spec.controls){
  const field=make('label',label);
  const select=selects[op]=make('select');
  const placeholder=make('option','缺原輸入端');placeholder.value='';placeholder.disabled=true;select.append(placeholder);
  for(let i=0;i<count;i++){
   const opLabel=op==='sub'?(i?'A − B（SUB = 1）':'A + B（SUB = 0）'):i+'（'+w(i,width)+'）';
   const option=make('option',opLabel);option.value=String(i);select.append(option);
  }
  select.onchange=()=>update(p=>setU7Operand(p,graphKind(kind),op,select.value===''?NaN:Number(select.value),width),'已更新 U7 輸入並重新讀取目前電路。');
  field.append(select);controls.append(field);
 }
 const reset=make('button','還原此 U7 範例');reset.type='button';
 reset.onclick=()=>replace(u7EntryProject(kind,query),'已還原 U7 接線及開啟時的輸入，可用「復原上一步」。');
 const legacy=make('a',graphKind(kind)==='addsub'?'原四位元加減器與其他模式':'原四欄與六列壓縮樹');
 legacy.href='../workspace/?'+new URLSearchParams({course:'digital-ic',lab:'u7',mode:graphKind(kind)});
 let counterpart;
 if(kind==='csa4'||kind==='csa4cpa'){
  counterpart=make('a',wired(kind)?'看四欄兩列輸出':'看接線實作的最終加法器');
  counterpart.title='開啟另一個範本；只帶入目前的輸入值，不轉移改過的接線。';
 }
 const values=make('p'), reference=make('p'), topology=make('p');
 values.setAttribute('role','status');
 values.className='u7-live';
 const details=make('details');details.className='u7-more';
 const body=make('div');body.className='u7-more-body';
 const links=make('div');links.className='bar';
 if(counterpart)links.append(counterpart);
 links.append(legacy);
 body.append(make('p',spec.note),reference,topology,make('p',spec.exercise),links);
 details.append(make('summary','範例說明與連結'),body);
 controls.append(reset);
 section.append(heading,controls,values,details);
 host.replaceChildren(section);host.hidden=false;
 return {refresh(){
  const obs=observeU7(current(),graphKind(kind),width,wired(kind)),lines=u7Readings(kind,obs);
  for(const [op,select] of Object.entries(selects)){
   const input=obs.inputs[op];select.value=input??'';select.disabled=input===null||input===undefined;
  }
  if(counterpart){
   const target=wired(kind)?'u7-editable-csa4':'u7-editable-csa4-cpa';
   const params=new URLSearchParams({lesson:target});
   for(const [id,value] of Object.entries(obs.inputs))if(value!==null)params.set(id,value);
   counterpart.href='?'+params;
  }
  values.textContent=lines.result;reference.textContent=lines.ref;topology.textContent=lines.topology;
 }};
}
