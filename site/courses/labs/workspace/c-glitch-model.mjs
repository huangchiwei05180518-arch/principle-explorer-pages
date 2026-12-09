export const duration=300;
export const delay=20;
export const skews=[-20,0,40];
export const gates=[
  ["n1","NAND","A","B"],["n2","NAND","C","D"],["Y","NOR","n1","n2"],
  ["n3","NAND","A","B"],["n4","INV","n3"],["n5","NAND","n4","C"],
  ["n6","INV","n5"],["n7","NAND","n6","D"],["Z","INV","n7"],
];

function output(type,values){
  if(type==="INV")return Number(!values[0]);
  if(type==="NAND")return Number(!values.every(Boolean));
  return Number(!values.some(Boolean));
}

function propagate(type,inputs){
  const times=[...new Set(inputs.flatMap(events=>events.map(([time])=>time)))].sort((a,b)=>a-b);
  const events=[];
  for(const time of times){
    const value=output(type,inputs.map(signal=>signal.findLast(([at])=>at<=time)[1]));
    if(events.at(-1)?.[1]!==value)events.push([time===0?0:time+delay,value]);
  }
  return events;
}

function summarize(events){
  let t1=0,rises=0,falls=0;
  for(const [i,[time,value]] of events.entries()){
    if(value===1)t1+=(events[i+1]?.[0]??duration)-time;
    if(i>0&&value===1)rises++;
    if(i>0&&value===0)falls++;
  }
  return {t0:duration-t1,t1,rises,falls,tc:rises+falls};
}

export function simulate(skew){
  const signals={A:[[0,1],[100,0]],B:[[0,1]],C:[[0,0],[100+skew,1]],D:[[0,1]]};
  for(const [net,type,...inputs] of gates)signals[net]=propagate(type,inputs.map(name=>signals[name]));
  const stats=Object.fromEntries(Object.entries(signals).map(([name,events])=>[name,summarize(events)]));
  return {duration,delay,skew,signals,stats,gates};
}

export function toVCD(data){
  const names=Object.keys(data.signals);
  const lines=["$version CMOS Path Delay Lab $end","$timescale 1ps $end","$scope module glitch $end"];
  for(const [i,name] of names.entries())lines.push("$var wire 1 "+String.fromCharCode(33+i)+" "+name+" $end");
  lines.push("$upscope $end","$enddefinitions $end");
  const times=[...new Set([...Object.values(data.signals).flatMap(events=>events.map(([time])=>time)),duration])].sort((a,b)=>a-b);
  for(const time of times){
    lines.push("#"+time);
    if(time===0)lines.push("$dumpvars");
    for(const [i,name] of names.entries()){
      const event=data.signals[name].find(([at])=>at===time);
      if(event)lines.push(event[1]+String.fromCharCode(33+i));
    }
    if(time===0)lines.push("$end");
  }
  return lines.join("\n")+"\n";
}

export function toSAIF(data){
  const lines=['(SAIFILE','  (SAIFVERSION "2.0")','  (DIRECTION "backward")','  (PROGRAM_NAME "CMOS Path Delay Lab")',
    '  (DIVIDER / )','  (TIMESCALE 1ps)','  (DURATION '+duration+')','  (INSTANCE glitch','    (NET'];
  for(const [net,{t0,t1,tc}] of Object.entries(data.stats))lines.push("      ("+net+" (T0 "+t0+") (T1 "+t1+") (TZ 0) (TX 0) (TB 0) (TC "+tc+"))");
  return [...lines,"    )","  )",")",""].join("\n");
}
