function build(kind,mode){
 const cells=[],wire=[]; const add=(n,op,...src)=>{cells.push({n,op});src.forEach((x,p)=>wire.push({x,n,p,on:true}));};
 for(let i=0;i<4;i++){add('P'+i,'xor','A'+i,'B'+i);add('G'+i,'and','A'+i,'B'+i);add('S'+i,'xor','P'+i,'C'+i);add('H'+i,'and','P'+i,'C'+i);add('R'+(i+1),'or','G'+i,'H'+i);if(i!==1)add('C'+(i+1),'buf','R'+(i+1));}
 add('T1','and','P1','G0');add('T2','and','P1','P0','C0');add('L2','or','G1','T1','T2');add('C2','buf');
 const choose=mode==='ripple'?'R2':'L2';
 for(const x of ['R2','L2'])if(kind==='fpga'||x===choose)wire.push({x,n:'C2',p:0,on:x===choose});
 return {kind,mode,cells,wire};
}
function evalAdder(m,a,b,c){
 const vals={C0:c};for(let i=0;i<4;i++){vals['A'+i]=a>>i&1;vals['B'+i]=b>>i&1;}
 function get(n){if(n in vals)return vals[n]; const g=m.cells.find(x=>x.n===n);const es=m.wire.filter(e=>e.n===n&&e.on).sort((a,b)=>a.p-b.p);
 if(es.length!==(g.op==='buf'?1:g.n==='T2'||g.n==='L2'?3:2)||new Set(es.map(e=>e.p)).size!==es.length)throw Error('driver');
 const v=es.map(e=>get(e.x));
 return vals[n]=g.op==='buf'?v[0]:g.op==='xor'?v.reduce((a,b)=>a^b):g.op==='and'?v.reduce((a,b)=>a&b):v.reduce((a,b)=>a|b);}
 return ['S0','S1','S2','S3','C4'].reduce((v,n,i)=>v+(get(n)<<i),0);
}
function figureData(m){return m.wire.filter(e=>e.n==='C2').map(e=>({source:e.x,target:e.n,port:e.p,label:m.kind==='fpga'?(e.on?'enabled':'disabled'):'fabricated'}))}

export {build,evalAdder,figureData};
