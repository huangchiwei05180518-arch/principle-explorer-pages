// Stage beside circuit/project.mjs. This adapter owns no extra circuit state.
import {evaluateCircuit,validate} from './project.mjs?v=u7-4bit-1';

const ctr=(j)=>'k'+j;
const signals=(stem,width)=>Array.from({length:width},(_,i)=>stem+i);
const inputNames={a:'A',b:'B',c:'C'};
const block={
 addsub:{inputs:['a','b'],title:'U7｜二位元共用加減器'},
 csa:{inputs:['a','b','c'],title:'U7｜兩欄進位儲存'},
};
const readWord=(ids,read)=>{
 const values=ids.map(read);
 return values.every(v=>v===0||v===1)?values.reduce((a,b,i)=>a+(b<<i),0):null;
};

export function buildU7Graph(kind,width=2,wired=false){
 if(wired&&(kind!=='csa'||width!==4))throw Error('最終加法器範例需使用四欄壓縮。');
 if(!Object.hasOwn(block,kind)||![2,4].includes(width))throw Error('無法辨認 U7 範例。');
 const item=(id,type,name,...pins)=>{nodes.push({id,type,name,pins});return id;};
 const nodes=[],bits={};
 for(const op of block[kind].inputs)for(const id of signals(op,width)){
  bits[id]=0;item(id,'INPUT',inputNames[op]+id.slice(1));
 }
 if(kind==='addsub'){bits.sub=0;item('sub','INPUT','SUB');}
 for(let j=0;j<width;j++){
  const a='a'+j,b=kind==='addsub'?item('bp'+j,'XOR',"B′"+j,'b'+j,'sub'):'b'+j;
  const carryIn=kind==='csa'?'c'+j:j===0?'sub':ctr(j-1);
  const propagate=item('p'+j,'XOR','P'+j,a,b);
  const generate=item('g'+j,'AND','G'+j,a,b);
  const through=item('h'+j,'AND','H'+j,propagate,carryIn);
  const carry=item(ctr(j),'OR',kind==='csa'?'K'+j:'C'+(j+1),generate,through);
  const sum=item('s'+j,'XOR','S'+j,propagate,carryIn);
  if(!wired){
   item('ys'+j,'OUTPUT','Sum'+j,sum);
   if(kind==='csa')item('yk'+j,'OUTPUT','Carry'+j,carry);
  }
 }
 if(wired){
  // At weight 1 only S0 exists; at weight 2 and 16, just two inputs require a half adder.
  item('yt0','OUTPUT','Total0','s0');
  let cin;
  for(let j=1;j<=4;j++){
   const x=j===4?cin:'s'+j,y=ctr(j-1);
   const prop=item('cp'+j,'XOR','CPA P'+j,x,y);
   const total=j===1||j===4?prop:item('ct'+j,'XOR','CPA T'+j,prop,cin);
   cin=j===1||j===4?item('cc'+j,'AND','CPA C'+(j+1),x,y):
    item('cc'+j,'MUX','CPA C'+(j+1),x,cin,prop);
   item('yt'+j,'OUTPUT','Total'+j,total);
  }
  item('yt5','OUTPUT','Total5',cin);
 }
 if(kind==='addsub'){
  item('ov','XOR','V',ctr(width-2),ctr(width-1));
  item('yv','OUTPUT','Overflow','ov');
  item('yc','OUTPUT','CarryOut',ctr(width-1));
 }
 return {version:1,title:block[kind].title,nodes,bits,stimulus:'a0',load:20};
}

export function u7Project(kind,width=2,wired=false){
 const p=buildU7Graph(kind,width,wired);
 if(kind==='csa'&&width===4){
  p.title=wired?'U7｜四欄壓縮與最終加法器':'U7｜四欄進位儲存';
  p.probes=wired?['s3','k3','cc3','cc4']:['s1','k1','s3','k3'];
 }
 if(kind==='addsub'&&width===4){
  p.title='U7｜四位元共用加減器';
  p.probes=['bp3','k2','k3','ov'];
 }
 validate(p,true);return p;
}

export function setU7Operand(p,kind,operand,value,width=2){
 if(!Object.hasOwn(block,kind))throw Error('無法辨認 U7 範例。');
 const ids=operand==='sub'&&kind==='addsub'?['sub']:block[kind].inputs.includes(operand)?signals(operand,width):[];
 if(!ids.length||!Number.isInteger(value)||value<0||value>=(1<<ids.length)||
 !ids.every(id=>p.nodes.some(n=>n.id===id&&n.type==='INPUT')))throw Error('找不到這組 U7 輸入端，或數字超出範圍。');
 ids.forEach((id,i)=>{p.bits[id]=(value>>i)&1;});
}

export function observeU7(p,kind,width=2,wired=false){
 const standard=u7Project(kind,width,wired), byId=new Map(p.nodes.map(n=>[n.id,n]));
 const has=(id,type)=>byId.get(id)?.type===type;
 const input=id=>has(id,'INPUT')?p.bits[id]:null;
 const a=readWord(signals('a',width),input),b=readWord(signals('b',width),input);
 const canonical=p.nodes.length===standard.nodes.length&&standard.nodes.every(n=>
  has(n.id,n.type)&&n.pins.every((id,j)=>byId.get(n.id).pins[j]===id));
 const inputs=kind==='addsub'?{a,b,sub:input('sub')}:{a,b,c:readWord(signals('c',width),input)};
 const reference=Object.values(inputs).every(v=>v!==null&&v!==undefined)?
  kind==='addsub'?((inputs.sub?a-b:a+b)&((1<<width)-1)):a+b+inputs.c:null;
 try{
  const snapshot=evaluateCircuit(p);
  const read=id=>snapshot.get(id);
  const out=id=>has(id,'OUTPUT')?read(id)??null:null;
  const internal=(id,type)=>has(id,type)?read(id)??null:null;
  const sum=wired?readWord(signals('s',width),id=>internal(id,'XOR')):readWord(signals('ys',width),out);
  const values={sum};
  if(kind==='addsub'){
   values.effectiveB=readWord(signals('bp',width),id=>has(id,'XOR')?read(id):null);
   values.carry=[inputs.sub,...signals('k',width-1).map(id=>has(id,'OR')?read(id):null),out('yc')];
   values.overflow=out('yv');
   values.borrow=inputs.sub===1&&values.carry[width]!==null?1-values.carry[width]:null;
  }else{
   values.carry=wired?readWord(signals('k',width),id=>internal(id,'OR')):readWord(signals('yk',width),out);
   if(wired) values.wiredTotal=readWord(signals('yt',6),out);
   values.shifted=values.carry===null?null:values.carry<<1;
   values.total=sum===null||values.shifted===null?null:sum+values.shifted;
  }
  return {inputs,canonical,values,reference,reason:sum===null?'缺少原範例的和輸出端。':null};
 }catch(error){return {inputs,canonical,values:null,reference,reason:error.message};}
}
