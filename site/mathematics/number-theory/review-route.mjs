// Return tokens encode only a fixed case/field, never the learner's answer, note or a URL.
export const EXIT='/principle-explorer-pages/mathematics/units/simultaneous/check/';
export const SPECS={
 alarms:{n:1,slug:'crt',routes:{method:['substitute','先檢查相容，再代入'],time:['substitute','找出符合兩條件的一個時刻'],period:['period','如何證明間距最小']},fields:{method:'方法',time:'同時警示時刻',period:'最短間距'}},
 updates:{n:2,slug:'crt-fold',routes:{method:['carry','保留代表還是整列？'],sample:['derive','將舊名單代入新條件，找合格代表'],period:['rule','用最小公倍數更新整列間距'],divisor:['rule','用共同因數檢驗起點差']},fields:{method:'方法',sample:'甲版合格編號',period:'甲版最短間距',divisor:'乙版衝突因數'}},
 batches:{n:3,slug:'crt-weights',routes:{method:['choose','固定多批與陸續加入怎麼選'],step:['one','讓外盤不動，計算中盤的一格步長'],new:['weights','加上一步後，取回範圍內的新代表']},fields:{method:'方法',step:'更正步長',new:'新代表'}}};
export const key='principle:crt-exit:tab-numbers:v1';
export function decode(token){const parts=String(token).split('.');if(parts.length!==2)return null;const [id,field]=parts;if(!Object.hasOwn(SPECS,id)||!Object.hasOwn(SPECS[id].fields,field))return null;const x=SPECS[id];return {id,field,n:x.n,label:x.fields[field],path:'/principle-explorer-pages/mathematics/number-theory/'+x.slug+'/',section:x.routes[field][0],linkLabel:'回讀：'+x.routes[field][1],anchor:field==='method'?id+'-choice':id+'-'+field}}
export function intString(raw){if(typeof raw!=='string')return '';const t=raw.normalize('NFKC').trim().replace(/^−/,'-');return /^[+-]?\d{1,30}$/.test(t)?t:''}
export function clean(raw){const out={};if(!raw||typeof raw!=='object')return out;for(const [id,s] of Object.entries(SPECS)){const v=raw[id];if(!v||typeof v!=='object')continue;const row={};if(['0','1','2'].includes(v.method))row.method=v.method;for(const f of Object.keys(s.fields)){if(f==='method')continue;const x=intString(v[f]);if(x)row[f]=x}if(Object.keys(row).length)out[id]=row}return out}
export function destinations(token){const d=decode(token);if(!d)return null;return{proof:d.path+'?returnCase='+token+'#'+d.section,back:EXIT+'?resumeCase='+token+'#'+d.anchor}}
