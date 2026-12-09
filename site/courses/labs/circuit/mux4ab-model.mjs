export const poles=Object.freeze([
 Object.freeze({pin:'p1',gates:['a','b'],mid:'x1'}),
 Object.freeze({pin:'p2',gates:['a','bb'],mid:'x2'}),
 Object.freeze({pin:'p3',gates:['ab','b'],mid:'x3'}),
 Object.freeze({pin:'p4',gates:['ab','bb'],mid:'x4'}),
]);
export const scenarios=Object.freeze(['tg','nmos']);
export const names={a:'A',ab:'Ā',b:'B',bb:'B̄'};
export const other=k=>k.length===2?k[0]:k+'b';
const dc=(id,p,bit)=>({id,kind:'dc',p,n:'0',v:bit*1.8});
const transistor=(id,polarity,d,g,s)=>({id,kind:'mos',d,g,s,b:polarity==='p'?'vdd':'0',model:polarity==='p'?'PDEV':'NDEV',w:polarity==='p'?2:1,l:.18});
const bounded=x=>x===0||x===1;
export function stateOf({a=0,b=1,data=[0,0,1,0]}={}){
 if(![a,b].every(bounded)||!Array.isArray(data)||data.length!==4||!data.every(bounded))throw Error('A、B 與四個資料端必須各為 0 或 1。');
 const values={a,ab:1-a,b,bb:1-b}, active=poles.filter(p=>p.gates.every(g=>values[g]===1));
 if(active.length!==1)throw Error('互補控制未選中唯一一條支路。');
 return {a,b,data:[...data],values,selected:active[0].pin};
}
export function deviceGraph(which,config){
 if(!scenarios.includes(which))throw Error('未知的四選一接法。');
 const {data,values}=stateOf(config);
 const parts=[dc('vdd','vdd',1),...Object.entries(values).map(([key,v])=>dc('v'+key,key,v)),
  ...data.map((v,i)=>dc('vp'+(i+1),'p'+(i+1),v)),{id:'cl',kind:'cap',p:'f',n:'0',ff:20}];
 for(const {pin,gates,mid} of poles){
  const nodes=[pin,mid,'f'];
  gates.forEach((g,i)=>{
   parts.push(transistor('m'+pin+'n'+(i+1),'n',nodes[i+1],g,nodes[i]));
   if(which==='tg')parts.push(transistor('m'+pin+'p'+(i+1),'p',nodes[i+1],other(g),nodes[i]));
  });
 }
 const nets=[...new Set(parts.flatMap(q=>q.kind==='mos'?[q.d,q.g,q.s,q.b]:[q.p,q.n]))];
 return {version:1,title:'A5 p5-17 four-pole mux '+which,parts,nets,probes:['f','a','b',...poles.map(p=>p.pin)].map(net=>({kind:'voltage',net})),tran:{step:'10p',stop:'1n',max:'10p'}};
}
