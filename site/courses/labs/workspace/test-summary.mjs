import {colors,label,svg,wire} from './svg.mjs';

const matrixUrl=new URL('../../../vlsi-test/downloads/test-mux-detection-matrix.csv',import.meta.url);
const response=await fetch(matrixUrl);
if(!response.ok) throw new Error('Fault matrix did not load');
const [header,...lines]=(await response.text()).trim().split(/\r?\n/).map(row=>row.split(','));
const faults=header.slice(2);
const bank=new Map(lines.map(([vector,,...row])=>[vector,row]));
if(faults.length!==18||bank.size!==8||[...bank.values()].some(row=>row.length!==faults.length)) throw new Error('Unexpected fault matrix');

const plans=[['001','110'],['001','101','111','110'],['001','101','111','110','010']];
const modes=['coverage','cones','bridge'];
const options=[
  [['0','兩組向量'],['1','四組向量'],['2','五組向量']],
  [['0','八組窮舉'],['1','四組局部窮舉']],
  [['0','只測 00／11'],['1','加入 01／10']]
];
const selectedModes=['驗收與診斷','功能依賴','橋接反例'];
const valid=(mode,v)=>options[modes.indexOf(mode)].some(([id])=>id===v);
export function initial(params){
  const mode=modes.includes(params.get('mode'))?params.get('mode'):'coverage';
  const opt=params.get('opt');
  return {mode,opt:valid(mode,opt)?opt:'0'};
}
export const parameters=state=>state;
export function update(state,key,value){
  if(key==='mode'&&modes.includes(value)) return {mode:value,opt:'0'};
  if(key==='opt'&&valid(state.mode,value)) return {...state,opt:value};
  return state;
}
const distance=(a,b)=>[...a].filter((bit,i)=>bit!==b[i]).length;
export function evaluate(plan){
  const uncovered=faults.filter((_,i)=>!plan.some(p=>bank.get(p)[i]==='1'));
  const candidates=faults.filter((_,i)=>plan.every(p=>bank.get(p)[i]===String(Number(p==='110'||p==='111'))));
  const peak=Math.max(...plan.map((value,i)=>distance(value,plan[i-1]??'000')));
  return {count:faults.length-uncovered.length,stimulusBits:3*plan.length,clocks:4*plan.length+3,peak,uncovered,candidates};
}
const head=t=>label(12,24,t,'font-size="18" font-weight="bold"');
const cut=(y)=>wire(`M12 ${y}H382`,'#c9d5cc');
function coverage(opt){
  const title='Fixed fault list · VLSI test review',plan=plans[Number(opt)], metrics=evaluate(plan);
  const {count,stimulusBits,clocks,peak,candidates,uncovered}=metrics;
  const body=plan.map((p,i)=>label(12+i*74,68,p,'font-size="18" font-weight="bold"')).join('')+cut(85)+
    label(12,114,`Detected: ${count} / 18`,'font-size="17" font-weight="bold"')+
    label(185,114,`Bits ${stimulusBits}  ·  Clocks ${clocks}`,'font-size="16"')+
    label(12,151,`Peak input flips: ${peak}`,'font-size="16"')+
    label(12,184,`Missed faults: ${uncovered.length}`,'font-size="16"')+
    label(185,184,`Matching faults: ${candidates.length}`,'font-size="16"');
  const note=count===18?'18 個模型故障皆被偵測。只在 110、111 失敗時，仍有三個候選。':
    count===16?'加入 010 可同時補齊 C/1 與 A→U/1。':'只送 001、110，十八項裡有八項尚未偵測。';
  return {title,body,note,data:{plan,...metrics}};
}
function cones(opt){
  const total=opt==='0',vectors=total?[...bank.keys()]:['000','010','101','111'];
  const unique=indices=>new Set(vectors.map(v=>[...indices].map(i=>v[i]).join(''))).size;
  const title='Input combinations by logic cone';
  return {title,body:label(12,62,`Applied vectors: ${vectors.length}`,'font-size="17" font-weight="bold"')+cut(76)+
    [['F','A, B',unique('01')],['G','B, C',unique('12')],['H','A, C',unique('02')]].map(([out,inputs,count],i)=>{
      const y=105+38*i;
      return label(12,y,out,'font-size="17"')+label(100,y,inputs,'font-size="16"')+
        label(225,y,`${count}/4 combinations`,'font-size="16"');
    }).join(''),note:total?'三個邏輯錐都經歷各自的四種輸入。':'A=C 時，F 和 G 都完整，H 缺 AC=01 與 10。',data:{vectors}};
}
function bridge(opt){
  const title='Bridging counterexample',patterns=opt==='0'?['00','11']:['00','11','01','10'];
  const y=i=>89+30*i;
  const rows=patterns.map((vector,i)=>{
    const actual=vector==='11'?'11':'00';
    return label(13,y(i),vector)+label(122,y(i),vector)+
      label(244,y(i),actual,`font-size="16" fill="${actual===vector?colors[0]:colors[1]}"`);
  }).join('');
  return {title,body:label(13,51,'Input')+label(122,51,'Good')+label(244,51,'Wired AND')+cut(65)+rows,
    note:opt==='0'?'同值時橋接沒有影響，只有這兩組找不到橋接。':'正常兩線不同時，橋接把兩線都拉到 0，差異才出現。',data:{patterns}};
}
export function frame({mode,opt}){
  const i=modes.indexOf(mode),{title,body,note,data}=[coverage,cones,bridge][i](opt);
  const graphic=()=>svg(396,207,title,head(title)+body);
  return {
    controls:[
      {kind:'select',key:'mode',label:'綜合測試案例',value:mode,options:modes.map((value,i)=>({value,label:selectedModes[i]}))},
      {key:'opt',label:'比較向量',value:opt,options:options[i].map(([value,label])=>({value,label}))}
    ],
    views:[{id:'test-summary',label:title,graphic:graphic()}],note,
    exports:[{label:'當步 SVG',name:`vlsi-test-${mode}-${opt}.svg`,content:graphic},
      {label:'對照 JSON',name:`vlsi-test-${mode}.json`,type:'application/json',content:()=>JSON.stringify({mode,opt,...data},null,2)+'\n'}]
  };
}
