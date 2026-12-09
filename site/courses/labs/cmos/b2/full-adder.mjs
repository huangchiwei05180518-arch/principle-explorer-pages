// B2 p. 2, Fig. 10.4(b): the inverted carry node also drives the sum network.
const series = (...parts) => ({kind:"series",parts});
const parallel = (...parts) => ({kind:"parallel",parts});
const carryPullDown = parallel(series("cin",parallel("a","b")),series("a","b"));
const carryPullUp = series(parallel("a","b"),parallel("cin",series("a","b")));
const sumPullDown = parallel(series("z",parallel("a","b","cin")),series("a","b","cin"));
const sumPullUp = series(parallel("a","b","cin"),parallel("z",series("a","b","cin")));

export const stages = {
  carry:{node:"z",output:"cout",up:carryPullUp,down:carryPullDown},
  sum:{node:"sb",output:"sum",up:sumPullUp,down:sumPullDown}
};

function compile(tree,type,top,bottom,devices,prefix) {
  if(typeof tree==="string"){
    const [drain,source]=type==="p"?[bottom,top]:[top,bottom];
    devices.push({type,gate:tree,drain,source});
    return;
  }
  if(tree.kind==="parallel"){
    tree.parts.forEach((part,i)=>compile(part,type,top,bottom,devices,prefix+"p"+i));
    return;
  }
  const nodes=[top,...tree.parts.slice(1).map((_,i)=>prefix+"s"+i),bottom];
  tree.parts.forEach((part,i)=>compile(part,type,nodes[i],nodes[i+1],devices,prefix+"t"+i));
}

function stageDevices(stage) {
  const devices=[];
  compile(stage.up,"p","vdd",stage.node,devices,stage.node+"u");
  compile(stage.down,"n",stage.node,"0",devices,stage.node+"d");
  devices.push({type:"p",gate:stage.node,drain:stage.output,source:"vdd"},
               {type:"n",gate:stage.node,drain:stage.output,source:"0"});
  return devices;
}

export const devices=Object.values(stages).flatMap(stageDevices);
export const supply=1.8;

export function logic(bits) {
  const [a,b,cin]=bits;
  const cout=Number(a+b+cin>=2);
  return {a,b,cin,z:1-cout,cout,sum:(a+b+cin)%2};
}

export function netlist(bits) {
  const abc=bits.join("");
  return [
    "B2 static CMOS full adder "+abc,
    "* Zhou, B2 p. 2, Fig. 10.4(b). Teaching MOS models, not a foundry PDK.",
    ".model nch NMOS (LEVEL=1 VTO=0.43 KP=120u LAMBDA=0.04)",
    ".model pch PMOS (LEVEL=1 VTO=-0.43 KP=60u LAMBDA=0.04)",
    "VDD vdd 0 "+supply,
    ...["a","b","cin"].map((name,i)=>"V"+name+" "+name+" 0 "+supply*bits[i]),
    ...devices.map(({type,gate,drain,source},i)=>
      ["M"+(i+1),drain,gate,source,type==="p"?"vdd":"0",type==="p"?"pch":"nch",
       type==="p"?"W=2u":"W=1u","L=0.18u"].join(" ")),
    ".op",
    ".save v(a) v(b) v(cin) v(z) v(cout) v(sb) v(sum)",
    ".end",""
  ].join("\n");
}
