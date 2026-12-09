export const inputs=(a,b,c0=0,clock=1,force=false,n=4)=>{
 if(![a,b].every(x=>Number.isInteger(x)&&x>=0&&x<16)||![0,1].includes(c0)||![0,1].includes(clock)||![1,2,3,4].includes(n))throw new RangeError('invalid input');
 const p=[],g=[];
 for(let i=0;i<n;i++){let ai=(a>>i)&1,bi=(b>>i)&1;p.push(ai^bi);g.push(ai&bi);}
 if(force&&n>=2){p[1]=1;g[1]=1;}
 return {a,b,c0,clock,force,n,p,g};
};
export const graph=(s,outputs='shared')=>{
 const edges=[{id:'footer',a:'rail',b:'GND',on:!!s.clock},{id:'c0',a:'n0',b:'rail',on:!!s.c0}];
 const taps=outputs==='shared'?Array.from({length:s.n},(_,i)=>i+1):[s.n];
 for(let i=1;i<=s.n;i++){
  edges.push({id:'p'+i,a:'n'+i,b:'n'+(i-1),on:!!s.p[i-1]},{id:'g'+i,a:'n'+i,b:'rail',on:!!s.g[i-1]});
 }
 for(const i of taps)edges.push({id:'q'+i,a:'VDD',b:'n'+i,on:!s.clock});
 const visit=start=>{const open=[start],back=new Map([[start,null]]);
  for(let j=0;j<open.length;j++){const x=open[j];for(const e of edges)if(e.on){
   const y=e.a===x?e.b:e.b===x?e.a:null;
   if(y!==null&&!back.has(y)){open.push(y);back.set(y,[x,e.id]);}
  }}return back;};
 const back=visit('GND');
 const result=taps.map(i=>{const path=[];let n='n'+i;if(back.has(n))while(back.get(n)){const [x,id]=back.get(n);path.push(id);n=x;}const node=s.clock?(path.length?0:1):1;return {i,node,carry:1-node,path};});
 return {edges,result};
};
export const reference=(a,b,c0)=>Array.from({length:4},(_,i)=>{const m=(1<<(i+1))-1;return +((a&m)+(b&m)+c0>m);});
