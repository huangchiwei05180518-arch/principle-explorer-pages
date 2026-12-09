const marchElements=[
  ['Any',['w0']],['Up',['r0','w1']],['Up',['r1','w0']],
  ['Down',['r0','w1']],['Down',['r1','w0']],['Any',['r0']]
];
const matsElements=[['Any',['w0']],['Up',['r0','w1']],['Down',['r1','w0','r0']]];
const basicMatsElements=[['Any',['w0']],['Up',['r0','w1']],['Down',['r1']]];
const algorithms={'march-c':marchElements,'mats':matsElements,'mats-basic':basicMatsElements};

// RAM transition shared by explicit read/write and March playback. It never mutates its input.
export function accessRam(ram,{address:a,op,victim:address,fault,aggressor}){
 const valid=x=>Number.isInteger(x)&&x>=0&&x<=3;
 const coupling=fault==='rise'||fault==='fall';
 if(!Array.isArray(ram)||ram.length!==4||!ram.every(v=>[0,1,'X'].includes(v))||!valid(a)||!valid(address)||!['r','r0','r1','w0','w1'].includes(op)||
 !['none','0','1','rise','fall','tf-rise'].includes(fault)||(coupling&&(!valid(aggressor)||aggressor===address)))throw Error('記憶體指令或故障條件無效。');
 const next=[...ram],write=op[0]==='w',value=Number(op[1]), forced=a===address&&['0','1'].includes(fault);
 const flipped=write&&coupling&&a===aggressor&&ram[a]===(fault==='rise'?0:1)&&value!==ram[a]&&ram[address]!=='X';
 const prevented=write&&a===address&&fault==='tf-rise'&&ram[a]===0&&value===1;
 if(write&&!prevented)next[a]=forced?Number(fault):value;
 if(flipped)next[address]^=1;
 return {ram:next,actual:write?null:forced?Number(fault):next[a],flipped};
}
export function marchTrace(address,fault,algorithm='march-c',aggressor=1,start=['X','X','X','X']) {
  const validAddress=a=>Number.isInteger(a)&&a>=0&&a<=3;
  const coupling=fault==='rise'||fault==='fall';
  if(!validAddress(address)||!['none','0','1','rise','fall','tf-rise'].includes(fault)||!Object.hasOwn(algorithms,algorithm)) throw Error('請選有效的測試流程及故障條件。');
  if(coupling&&(!validAddress(aggressor)||aggressor===address)) throw Error('耦合故障的觸發與受影響位址必須不同。');
  if(!Array.isArray(start)||start.length!==4||!start.every(v=>[0,1,'X'].includes(v)))throw Error('起始記憶體必須是四個 0、1 或 X。');
  let ram=[...start];
  const trace=[{ram:[...ram],phase:0,address:null,op:null,dir:'—',actual:null,expected:null,fail:false,first:null,flipped:false,triggers:0}];
  let first=null,triggers=0;
  algorithms[algorithm].forEach(([dir,ops],phase)=>{
    const addresses=dir==='Down'?[3,2,1,0]:[0,1,2,3];
    for(const a of addresses) for(const op of ops) {
      const command=accessRam(ram,{address:a,op,victim:address,fault,aggressor});
      ram=command.ram;
      const {actual,flipped}=command,expected=op[0]==='r'?Number(op[1]):null;
      if(flipped)triggers++;
      const fail=actual!==null&&actual!==expected;
      if(fail&&first===null) first={step:trace.length,address:a};
      trace.push({ram:[...ram],phase:phase+1,address:a,op,dir,actual,expected,fail,first,flipped,triggers});
    }
  });
  return trace;
}
