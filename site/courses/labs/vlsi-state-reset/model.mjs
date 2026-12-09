const fields=[
 {q:'a_q',bits:4,from:['a'],calc:x=>x.a},
 {q:'b_q',bits:4,from:['b'],calc:x=>x.b},
 {q:'sum_q',bits:5,from:['a_q','b_q'],calc:(_,q)=>q.a_q+q.b_q}
];
export const graph={
 regs:fields.map(({q,bits,from})=>({q,bits,from})),
 edges:[
  {from:'X',to:'Logic',label:fields.flatMap(r=>r.from).filter(x=>!x.endsWith('_q')).concat('rst').join(', ')},
  {from:'Logic',to:'D',label:fields.map(r=>r.q.replace('_q','_d')).join(', ')},
  {from:'D',to:'Q',label:'clk 上升緣'},
  {from:'Q',to:'Logic',label:[...new Set(fields.flatMap(r=>r.from).filter(x=>x.endsWith('_q')))].join(', ')},
  {from:'Q',to:'Y',label:fields.at(-1).q}
 ]
};
export const initial=()=>Object.fromEntries(fields.map(r=>[r.q,0]));
export const sample=[
 {rst:0,a:15,b:1},{rst:1,a:7,b:8},{rst:0,a:2,b:3},{rst:0,a:4,b:5}
];
export function transition(before, input, {mode='correct',edge=true}={}){
 if(!['correct','sum-only'].includes(mode))throw Error('unknown model');
 if(![input.a,input.b].every(v=>Number.isInteger(v)&&v>=0&&v<16)||![0,1].includes(input.rst))throw Error('bad input');
 const D=Object.fromEntries(fields.map(r=>[r.q,input.rst?(mode==='sum-only'&&r.q!=='sum_q'?before[r.q]:0):r.calc(input,before)]));
 const after=edge?D:{...before};
 return {input,before,D,after,Y:after.sum_q,edge};
}
export function replay(mode,sequence=sample){
 let q=initial();
 return sequence.map(input=>{const r=transition(q,input,{mode});q=r.after;return r;});
}
export function svg(){
 const paths={
  'X:Logic':['M105 64 H129',16,42],
  'Logic:D':['M241 64 H258 V101 H183 V109',110,97],
  'D:Q':['M240 126 H269',125,157],
  'Q:Logic':['M325 109 V22 H186 V48',228,16],
  'Q:Y':['M325 143 V184 H242',261,175]
 };
 const t=(x,y,text)=>`<text x="${x}" y="${y}">${text}</text>`;
 const box=(x,y,w,h,s)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#eff5f7" stroke="#496476"/>`+t(x+8,y+21,s);
 const edges=graph.edges.map(e=>{const [d,x,y]=paths[e.from+':'+e.to];return `<path d="${d}" fill="none" stroke="#244b5b" stroke-width="1.8" marker-end="url(#state-arrow)"/>`+t(x,y,e.label);}).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 355 222" role="img" aria-label="加法器暫存器回授與輸出"><title>加法器暫存器回授與輸出</title><defs><marker id="state-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7Z" fill="#244b5b"/></marker></defs><rect width="355" height="222" fill="white"/><g font-family="system-ui" font-size="13" fill="#182e3d">${edges}${box(16,48,89,33,'X 外部輸入')}${box(129,48,112,33,'下一狀態邏輯')}${box(126,109,114,34,'D 待取樣資料')}${box(269,109,82,34,'Q 暫存器')}${box(140,167,102,34,'Y 可見輸出')}${t(16,216,'同一組上升緣取樣；箭頭是依賴，不是實際繞線。')}</g></svg>`;
}