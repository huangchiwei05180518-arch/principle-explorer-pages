const bit=b=>b===0||b===1||b==='X';

// Register arrays are SI → SO. Capture values must be computed from the same OLD state.
export function scanChainRun(initial,steps,capture){
 if(!Array.isArray(initial)||initial.length<1||!initial.every(bit))throw new RangeError('請提供至少一個暫存器，值只能是 0、1 或 X。');
 let q=[...initial];
 return steps.map((step,i)=>{
  const before=[...q];let serialOut=null;
  if(step.mode==='shift'){
   if(!bit(step.si))throw new RangeError('掃入值只能是 0、1 或 X。');
   serialOut=before.at(-1);
   q=[step.si,...before.slice(0,-1)];
  }else if(step.mode==='capture'){
   q=capture([...before],i);
   if(!Array.isArray(q)||q.length!==initial.length||!q.every(bit))throw new RangeError('擷取結果須給每個暫存器一個 0、1 或 X。');
  }else throw new RangeError('每拍操作須為掃移或擷取。');
  return {cycle:i+1,mode:step.mode,before,after:[...q],serialOut};
 });
}
