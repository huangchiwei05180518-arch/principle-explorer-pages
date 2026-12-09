export {cplMeasure as measureFig3a} from './cpl19-model.mjs';
const labels={a:'A',ab:'A′',b:'B',bb:'B′',c:'C',cb:'C′',x:'X',xb:'X′'};
export function fig3aProject(kind='and',a=0,b=1,c=1){
 if(!['and','or','xor','mux'].includes(kind)||![a,b,c].every(x=>x===0||x===1))throw Error('Unknown Fig. 3(a) input');
 const passA=kind==='and'?'b':kind==='mux'?'c':'bb',passB=kind==='and'?'bb':kind==='mux'?'cb':'b';
 const dc=(p,v)=>({id:'v'+p,kind:'dc',p,n:'0',v:v*1.8});
 const dev=(n,d,g,s)=>({id:'m'+n,kind:'mos',d,g,s,b:'0',model:'NDEV',w:1,l:.18});
 const parts=[dc('a',a),dc('ab',1-a),dc('b',b),dc('bb',1-b),...(kind==='mux'?[dc('c',c),dc('cb',1-c)]:[]),
  dev('a','x',passA,'a'),dev('b','x',passB,kind==='xor'?'ab':'b'),dev('bb','xb',passB,kind==='xor'?'a':'bb'),dev('ab','xb',passA,'ab'),
  ...['x','xb'].map(p=>({id:'c'+p,kind:'cap',p,n:'0',ff:20}))];
 return {version:1,title:'A5 p5-19 Fig3a '+kind,parts,nets:['0','a','ab','b','bb','x','xb',...(kind==='mux'?['c','cb']:[])],probes:['x','xb'].map(net=>({kind:'voltage',net})),tran:{step:'10p',stop:'1n',max:'10p'}};
}
const ink='#1c4840',active='#9a4526',bg='#f7faf7';
const line=(d,c=ink,w=2)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const text=(x,y,s,o='')=>`<text x="${x}" y="${y}" ${o}>${s}</text>`;
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.6" fill="${ink}"/>`;
export function fig3aSvg(p){
 const mos=p.parts.filter(q=>q.kind==='mos'),v=Object.fromEntries(p.parts.filter(q=>q.kind==='dc').map(q=>[q.p,q.v]));
 if(mos.length!==4||mos.some((q,i)=>q.model!=='NDEV'||q.d!==(i<2?'x':'xb')||!['b','bb','c','cb'].includes(q.g)))throw Error('Invalid four-transistor figure');
 const cases={and:['AND／NAND','A·B','(A·B)′'],or:['OR／NOR','A+B','(A+B)′'],xor:['XOR／XNOR','A⊕B','(A⊕B)′'],mux:['互補多工器','A·C + B·C′','(A·C + B·C′)′']};
 const kind=p.title.split(' ').at(-1);
 if(!Object.hasOwn(cases,kind))throw Error('Unknown Fig. 3(a) case');
 const expected=fig3aProject(kind).parts.filter(q=>q.kind==='mos');
 if(mos.some((q,i)=>q.g!==expected[i].g||q.s!==expected[i].s))throw Error('Unexpected Fig. 3(a) terminals');
 const heads=cases[kind];
 const rows=mos.map((q,i)=>{
  const x=[113,246,387,520][i],y=136,on=v[q.g]>0,c=on?active:ink,w=on?3:2;
  return text(x,84,labels[q.s],'text-anchor="middle" font-weight="700"')+line(`M${x} 93V${y-14}h7v28h-7V195 M${x-6} ${y-14}v28 M${x-30} ${y}H${x-6}`,c,w)+
   text(x-38,y+5,labels[q.g],'text-anchor="end" font-size="18"')+dot(x,195)+text(x+15,174,on?'選通':'關閉','font-size="12" fill="'+c+'"');
 }).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="275" viewBox="0 0 640 275" role="img" aria-label="四顆 NMOS 與兩條互補輸出" font-family="system-ui,sans-serif" font-size="19" fill="${ink}"><rect width="640" height="275" rx="8" fill="${bg}"/>`+
 text(16,30,'CPL '+heads[0]+'｜原始輸出','font-weight="700"')+
 line('M113 195H246 M387 195H520 M179 195v29 M454 195v29')+dot(179,195)+dot(454,195)+rows+
 text(179,247,'X = '+heads[1],'text-anchor="middle"')+text(454,247,'X′ = '+heads[2],'text-anchor="middle"')+
 '</svg>';
}
