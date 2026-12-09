import {colors,label,svg,wire} from './svg.mjs';

export const functions=[
  {name:'fₓ',terms:['ace','bce','de','g']},
  {name:'fᵧ',terms:['ad','bd','cde','ge']},
  {name:'f_z',terms:['abc']}
];
const printed=terms=>terms.join(' + ');
const common=terms=>[...terms[0]].filter(literal=>terms.every(term=>term.includes(literal))).join('');
const names=['取核心','找共同項','接回輸出'];

export function kernelPairs(terms) {
  if(terms.length<2) return [];
  const divisors=new Set(['']);
  for(const term of terms){
    for(const subset of [...term].reduce((all,literal)=>[...all,...all.map(value=>value+literal)],[''])){
      divisors.add(subset);
    }
  }
  return [...divisors].flatMap(divisor=>{
    const group=terms.filter(term=>[...divisor].every(literal=>term.includes(literal)));
    if(group.length<2||common(group)!==divisor) return [];
    return [{divisor,quotient:group.map(term=>[...term].filter(literal=>!divisor.includes(literal)).join('')||'1')}];
  });
}

const pairs=functions.map(({terms})=>kernelPairs(terms));
const find=(groups,divisor)=>groups.find(pair=>pair.divisor===divisor).quotient;
const left=find(pairs[0],'ce');
const right=find(pairs[1],'d');
const selected=left.filter(term=>right.includes(term));
const divisors=['ce','d',''];
export const factored=functions.map(({terms},i)=>{
  const divisor=divisors[i];
  if(!divisor) return terms;
  const replaced=new Set(selected.map(term=>[...term+divisor].sort().join('')));
  return ['w'+divisor,...terms.filter(term=>!replaced.has(term))];
});

export function initial(params) {
  const step=Number(params.get('step'));
  return {step:names[step]?step:0};
}
export const parameters=state=>state;
export function update(state,key,value) {
  return key==='step'&&names[Number(value)]?{step:Number(value)}:state;
}
function graphic(step) {
  const tall='font-size="19"';
  const title=['Divide by a co-kernel','Intersect the terms of the kernels','Reuse the common divisor'][step];
  let body;
  if(step===0){
    body=functions.map(({name,terms},i)=>label(16,57+33*i,`${name} = ${printed(terms)}`,tall)).join('')+
      wire('M16 144H375','#b8c9c1')+
      label(16,173,`fₓ ÷ ce  →  ${printed(left)}`,tall)+label(200,173,`fᵧ ÷ d  →  ${printed(right)}`,tall)+
      label(16,203,'f_z: no kernel','font-size="16"');
  }else if(step===1){
    body=label(16,67,`fₓ ÷ ce   ${printed(left)}`,tall)+label(16,111,`fᵧ ÷ d    ${printed(right)}`,tall)+
      wire('M16 139H375','#b8c9c1')+label(16,177,`Shared terms: ${printed(selected)}`,`font-size="21" font-weight="bold" fill="${colors[0]}"`);
  }else{
    body=label(17,113,`w = ${printed(selected)}`,'font-size="21" font-weight="bold"')+
      wire('M117 106H142V66H161m-5-4 5 4-5 4M142 106H161m-5-4 5 4-5 4',colors[0])+
      functions.map(({name},i)=>label(173,72+40*i,`${name} = ${printed(factored[i])}`,tall)).join('');
  }
  return svg(396,218,title,label(16,25,title,'font-size="18" font-weight="bold"')+body);
}
export function frame({step}) {
  const current=()=>graphic(step);
  return {
    controls:[{key:'step',label:'教材萃取步驟',value:step,options:names.map((label,value)=>({label,value}))}],
    views:[{id:'lecture-kernel',label:names[step],graphic:current()}],
    note:[
      'L16 第 40、42 頁。除法只取含除式的乘積項。f_z 只有一項，沒有核心。',
      '比的是核心裡的乘積項。a、b 兩邊都有，ce 只留在右邊。',
      '把 a + b 換成 w。fᵧ 的 cde 仍保留，f_z 完全不變。'
    ][step],
    exports:[{label:'匯出教材 SVG',name:`l16-kernel-step-${step+1}.svg`,content:current}]
  };
}
