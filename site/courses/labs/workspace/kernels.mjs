import {colors,label,svg,wire} from './svg.mjs';

const source=[
  {name:'Y',terms:[['A′','C','D'],['A','B','D'],['E']]},
  {name:'Z',terms:[['A′','C','G'],['A','B','G'],['H']]}
];
const names=['重複文字','試除取交集','連到兩個輸出'];
const key=term=>[...term].sort().join(' ');
const printed=terms=>terms.map(term=>term.join('')).join(' + ');
const count=terms=>terms.reduce((sum,term)=>sum+term.length,0);

export function literalDivisions(terms) {
  const literals=new Set(terms.flat());
  return [...literals].flatMap(literal=>{
    const group=terms.filter(term=>term.includes(literal));
    if(group.length<2) return [];
    const quotient=group.map(term=>term.filter(other=>other!==literal));
    return [{literal,group,quotient}];
  });
}
const candidates=source.map(out=>({name:out.name,...literalDivisions(out.terms)[0]}));
const shared=candidates[0].quotient.filter(term=>candidates[1].quotient.some(other=>key(term)===key(other)));
const remainder=(out,candidate)=>out.terms.filter(term=>!candidate.group.includes(term));
const heading=(line,title)=>label(12,line,title,'font-size="16" font-weight="bold"')+wire(`M12 ${line+6}H388`,'#bdcec5');
const result=printed(shared);
const totals={
  before:source.reduce((sum,out)=>sum+count(out.terms),0),
  after:count(shared)+source.reduce((sum,out,i)=>sum+2+count(remainder(out,candidates[i])),0)
};
export function initial(params) {
  const step=Number(params.get('step'));
  return {step:Number.isInteger(step)&&step>=0&&step<names.length?step:0};
}
export const parameters=state=>state;
export function update(state,key,value) {
  const next=Number(value);
  return key==='step'&&Number.isInteger(next)&&next>=0&&next<names.length?{step:next}:state;
}
function graphic(step) {
  let body;
  if(step===0){
    body=heading(20,'Scan each output for repeated literals')+
      source.map((out,i)=>{
        const y=62+51*i,found=candidates[i];
        return label(12,y,`${out.name} = ${printed(out.terms)}`,'font-size="17"')+
          label(249,y,`${found.literal} in ${found.group.length} terms`,`font-size="16" fill="${colors[i]}" font-weight="bold"`);
      }).join('')+label(12,157,'One-literal trial: use repeated literals','font-size="14"');
  }else if(step===1){
    body=heading(20,'Divide the selected terms')+
      candidates.map((item,i)=>{
        const y=63+i*45;
        return label(12,y,`${item.name}: (${printed(item.group)}) ÷ ${item.literal}`,'font-size="17"')+
          wire(`M200 ${y-6}H233l-5 -4m5 4-5 4`,colors[i])+label(247,y,printed(item.quotient),'font-size="19" font-weight="bold"');
      }).join('')+wire('M12 123H388','#bdcec5')+label(12,151,'Intersection: '+result,'font-size="18" font-weight="bold"');
  }else{
    body=heading(20,'Share Q between both outputs')+
      `<rect x="12" y="60" width="158" height="55" rx="3" fill="#e6f0e9" stroke="${colors[0]}"/>`+
      label(24,94,'Q = '+result,'font-size="18" font-weight="bold"')+
      wire('M170 87H204V65H228m-5-4 5 4-5 4M204 87v25h24m-5-4 5 4-5 4',colors[0])+
      source.map((out,i)=>label(242,71+47*i,`${out.name} = ${candidates[i].literal}Q + ${printed(remainder(out,candidates[i]))}`,'font-size="19"')).join('')+
      label(12,157,`Literal count: ${totals.before} → ${totals.after}`,'font-size="16" font-weight="bold"');
  }
  return svg(400,173,
    ['Repeated literals D and G','Both quotients match '+result,'Shared Q feeds Y and Z'][step],body);
}
export function frame({step}) {
  return {
    controls:[{key:'step',label:'共用子式步驟',value:step,options:names.map((name,value)=>({value,label:name}))}],
    views:[{id:'extraction',label:names[step],graphic:graphic(step)}],
    note:[
      'Y 的 D 出現兩次，Z 的 G 出現兩次，先把它們列為試除候選。',
      '各自除掉 D 或 G，兩份商的交集就是可以共用的 Q。',
      '只接出一份 Q，讓 Y 和 Z 共用。文字數由 14 個降到 10 個。'
    ][step],
    exports:[{label:'匯出當步 SVG',name:`shared-kernel-step-${step+1}.svg`,content:()=>graphic(step)}]
  };
}
