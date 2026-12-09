import{parse}from'./depth-model.mjs';
const neg=l=>l.startsWith('¬')?l.slice(1):'¬'+l;
export function normalize(input){if(input.replace(/\s/g,'').length>60)throw Error('示範限制：最多 60 個非空白字元。');const source=parse(input);let count=0;function nn(t,n=false){if(++count>2000)throw Error('展開超過示範限制。');const op=t.op;if(op==='¬')return nn(t.a,!n);if(op==='⊤'||op==='⊥')return {op:(op==='⊤')!==n?'⊤':'⊥'};if('PQR'.includes(op))return n?{op:'¬',a:t}:t;if(op==='→')return nn({op:'∨',a:{op:'¬',a:t.a},b:t.b},n);if(op==='↔')return nn({op:'∧',a:{op:'→',a:t.a,b:t.b},b:{op:'→',a:t.b,b:t.a}},n);return {op:n?(op==='∧'?'∨':'∧'):op,a:nn(t.a,n),b:nn(t.b,n)}}
const ast=nn(source);function cn(t){if(t.op==='⊤')return [];if(t.op==='⊥')return [[]];if(t.op==='¬')return [['¬'+t.a.op]];if('PQR'.includes(t.op))return [[t.op]];const a=cn(t.a),b=cn(t.b);if(t.op==='∧'){if(a.length+b.length>256)throw Error('子句數超過 256。');return [...a,...b]}if(a.length*b.length>256)throw Error('分配展開超過 256 子句。');return a.flatMap(x=>b.map(y=>[...new Set([...x,...y])]))}return {source,nnf:ast,clauses:cn(ast)}}
export function clauseValue(c,v){return c.some(l=>l.startsWith('¬')?!v[l.slice(1)]:v[l])}
export function cnfValue(cs,v){return cs.every(c=>clauseValue(c,v))}
export function clauseText(c){return c.length?c.join(' ∨ '):'□（空子句）'}
export function readClause(s){if(!s.trim())return [];const a=s.split(/[,，]/).map(x=>x.trim());if(a.some(l=>!/^¬?[PQR]$/.test(l)))throw Error('每項只能是 P、Q、R 或其否定，以逗號分隔。');return [...new Set(a)]}
export function resolve(a,b,p){if(!'PQR'.includes(p)||p.length!==1)throw Error('樞紐必須是 P、Q 或 R。');let l=p;if(!(a.includes(l)&&b.includes(neg(l)))){l=neg(p);if(!(a.includes(l)&&b.includes(neg(l))))throw Error('這兩個子句沒有所選樞紐的互補文字。')}return [...new Set([...a.filter(x=>x!==l),...b.filter(x=>x!==neg(l))])];}
