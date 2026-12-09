import {accessRam} from '../../../vlsi-test/circuit-editor/memory-model.mjs?v=ram-project-1';
import {label,svg,wire} from './svg.mjs';
export const emptyRam=()=>['X','X','X','X'];
const isBit=v=>v===0||v===1||v==='X';
const proper=v=>Array.isArray(v)&&v.length===4&&v.every(isBit);
const isAddr=x=>Number.isInteger(x)&&x>=0&&x<4;
const knownFault=x=>['none','0','tf-rise','rise'].includes(x);
const knownAlgorithm=x=>['march-c','mats-basic'].includes(x);
const word=r=>r.join('');
const readWord=s=>typeof s==='string'&&/^[01X]{4}$/.test(s)?[...s].map(x=>x==='X'?x:Number(x)):null;
export function projectState(params){
 const initial=readWord(params.get('initial'))??emptyRam();
 return {mode:params.get('mode')==='manual'?'manual':'march',initial,current:readWord(params.get('current'))??[...initial],last:null,
  address:/^[0-3]$/.test(params.get('address')??'')?Number(params.get('address')):0};
}
export function projectParams(s){
 return {...(s.mode==='manual'?{mode:'manual'}:{}),...(word(s.initial)==='XXXX'?{}:{initial:word(s.initial)}),
 ...(word(s.current)===word(s.initial)?{}:{current:word(s.current)}),...(s.mode==='manual'&&s.address!==0?{address:s.address}:{})};
}
export function changeProject(s,key,value){
 const token=String(value);
 if(key==='ram-mode'&&['manual','march'].includes(token))return {...s,mode:token,step:0,last:null};
 if(key==='ram-address'&&/^[0-3]$/.test(token))return {...s,address:Number(token)};
 if(key.startsWith('initial-')&&/^initial-[0-3]$/.test(key)&&/^[01X]$/.test(token)){
  const initial=[...s.initial];initial[Number(key.at(-1))]=token==='X'?'X':Number(token);
  return {...s,initial,last:null};
 }
 if(key==='ram-action'){
  if(token==='reset')return {...s,current:[...s.initial],step:0,last:null};
  if(['r','w0','w1'].includes(token)){
   const request={address:s.address,op:token,victim:s.victim,fault:s.fault,aggressor:s.aggressor};
   const {ram,actual,flipped}=accessRam(s.current,request);
   const attempted=token==='r'?null:Number(token[1]);
   const readback=attempted===null?null:accessRam(ram,{...request,op:'r'}).actual;
   const coupling=flipped?{address:s.victim,before:s.current[s.victim],after:ram[s.victim]}:null;
   return {...s,current:ram,step:0,last:{address:s.address,op:token,actual,attempted,readback,flipped,coupling}};
  }
 }
 return s;
}
const signature='u8-abstract-ram';
const keys=['format','version','initial','current','fault','victim','aggressor','algorithm','mode','address'];
function checked(p){
 if(!p||Object.keys(p).length!==keys.length||keys.some(k=>!Object.hasOwn(p,k))||p.format!==signature||p.version!==1||
 !proper(p.initial)||!proper(p.current)||!knownFault(p.fault)||!knownAlgorithm(p.algorithm)||
 !isAddr(p.victim)||!isAddr(p.aggressor)||p.victim===p.aggressor||!isAddr(p.address)||!['march','manual'].includes(p.mode))
  throw Error('不是可重開的 U8 抽象 RAM 專案；舊軌跡 JSON 不是專案檔。');
 return {initial:[...p.initial],current:[...p.current],fault:p.fault,victim:p.victim,aggressor:p.aggressor,
 algorithm:p.algorithm,mode:p.mode,address:p.address,step:0,last:null};
}
export function encodeRam(s){
 const {initial,current,fault,victim,aggressor,algorithm,mode,address}=s;
 const p={format:signature,version:1,initial,current,fault,victim,aggressor,algorithm,mode,address};
 checked(p);return JSON.stringify(p,null,2)+'\n';
}
export function decodeRam(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>4096)throw Error('RAM 專案檔超過大小限制。');
 let data;try{data=JSON.parse(text);}catch{throw Error('無法讀取 RAM 專案 JSON。');}
 return checked(data);
}
export const ramExport=s=>({label:'儲存可重開的 RAM 專案 JSON',name:'u8-ram-project-v1.json',type:'application/json',content:()=>encodeRam(s)});
export const ramMode=s=>({kind:'select',key:'ram-mode',label:'RAM 工作方式',value:s.mode,options:[{value:'march',label:'March 測試'},{value:'manual',label:'手動讀寫'}]});
export function manualRam(s,faultControls){
 const sel=(key,label,value,opts)=>({kind:'select',key,label,value:String(value),options:opts.map(v=>({value:String(v),label:String(v)}))});
 const controls=[ramMode(s),...faultControls,
  {...sel('ram-address','手動位址',s.address,[0,1,2,3]),options:[0,1,2,3].map(i=>({value:String(i),label:'A'+i}))},
  {key:'ram-action',label:'目前記憶體',options:[{value:'r',label:'讀取'},{value:'w0',label:'寫 0'},{value:'w1',label:'寫 1'},{value:'reset',label:'由初值重設目前內容'}]},
  ...s.initial.map((v,i)=>sel('initial-'+i,'A'+i+' 初值',v,[0,1,'X']))];
 const desc='手動讀寫：初值和目前值是兩份資料';
 let body=label(12,24,desc,'font-size="17" font-weight="700"');
 body+=label(12,77,'初值')+label(12,122,'目前值')+wire('M12 92H386','#a6b5ac');
 s.initial.forEach((v,i)=>{const x=80+i*78,hot=i===s.address;body+='<rect x="'+(x-20)+'" y="101" width="40" height="35" rx="4" fill="'+(hot?'#f2d6b9':'#e1eee4')+'" stroke="#4d6b61"/>'+
  label(x,51,'A'+i,'text-anchor="middle"')+label(x,77,v,'text-anchor="middle"')+label(x,124,s.current[i],'text-anchor="middle" font-size="19"');});
 const o=s.last,shown=o?(o.op==='r'?'讀取 A'+o.address+' → '+o.actual:
  '嘗試寫 A'+o.address+' = '+o.attempted+'；讀回 '+o.readback+(o.attempted===o.readback?'。':'，寫入未達預期。')):'選擇位址後讀取或寫入。';
 const disturb=o?.coupling?'耦合反相：A'+o.coupling.address+' 從 '+o.coupling.before+' 變為 '+o.coupling.after+'。':'';
 body+=label(12,160,shown);
 if(disturb)body+=label(12,183,disturb);
 return {controls,readings:o?.op==='r'?[{label:'手動讀值',value:'A'+o.address+' = '+o.actual}]:o?
   [{label:'手動寫入核對',value:'嘗試 '+o.attempted+'／讀回 '+o.readback+(o.attempted===o.readback?'':'（未達預期）')},...(disturb?[{label:'耦合故障',value:disturb}]:[])]:[],
  views:[{id:'manual-ram',label:'初值與目前值',graphic:svg(396,disturb?198:178,desc,body)}],
  note:'修改初值不會改目前內容，需按「由初值重設目前內容」。March 從目前內容開始重播，但其第一輪寫入 0，重播不寫回手動記憶體。',
  exports:[ramExport(s)],acceptImport:true};
}
