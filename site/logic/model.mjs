export const implies=(p,q)=>!p||q;
export const formulas={and:{label:"P ∧ Q",evaluate:(p,q)=>p&&q},or:{label:"P ∨ Q",evaluate:(p,q)=>p||q},negation:{label:"¬P",evaluate:p=>!p},tautology:{label:"P ∨ ¬P",evaluate:p=>p||!p},demorgan:{label:'¬(P ∧ Q) ↔ (¬P ∨ ¬Q)',evaluate:(p,q)=>(!(p&&q))===(!p||!q)},implication:{label:'P → Q',evaluate:implies},contradiction:{label:'P ∧ ¬P',evaluate:p=>p&&!p},exclusive:{label:'(P ∨ Q) ∧ ¬(P ∧ Q)',evaluate:(p,q)=>(p||q)&&!(p&&q)}};
export function truthRows(key){if(!formulas[key])throw new Error('Unknown formula');return [true,false].flatMap(p=>[true,false].map(q=>({p,q,value:formulas[key].evaluate(p,q)})));}
export function quantify(matrix){if(matrix.length!==3||matrix.some(r=>r.length!==3))throw new Error('Expected 3x3');const each=matrix.every(r=>r.some(Boolean));const columns=[0,1,2].filter(c=>matrix.every(r=>!!r[c]));const failingRows=[0,1,2].filter(r=>matrix[r].every(v=>!v));return {each,shared:columns.length>0,columns,failingRows};}
export function subset(a,b){return a.every(v=>b.includes(v));}
export function oddSum(n){if(!Number.isInteger(n)||n<1||n>1000)throw new RangeError('positive integer 1..1000');return n*n;}
