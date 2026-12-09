// Each line is a rewrite of one Euclidean division. Bases stay ordered, not sorted.
export const rules={8:{left:26,right:18,q:1},18:{left:70,right:26,q:2},2:{left:18,right:8,q:2}};
export const stages=[
 {prompt:'2 = 18 − 2 × 8。消去 8，改用 18 和 26。',drop:8,bases:[18,26],terms:[[18,1],[8,-2]],exp:'18 − 2 × (26 − 18) = 3 × 18 − 2 × 26',hint:'被換掉的是 −2 × 8；−2 必須乘進整個括號，再把兩個 18 的係數相加。'},
 {prompt:'2 = 3 × 18 − 2 × 26。消去 18，只留下 70 和 26。',drop:18,bases:[70,26],terms:[[18,3],[26,-2]],exp:'3 × (70 − 2 × 26) − 2 × 26 = 3 × 70 − 8 × 26',hint:'3 要同時乘到 70 和 −2 × 26；原先就在括號外的 −2 × 26 還要保留。'}
];
export function expand(st){const out=new Map();const add=(k,v)=>out.set(k,(out.get(k)??0)+v);for(const [base,k] of st.terms){if(base!==st.drop){add(base,k);continue;}const r=rules[base];add(r.left,k);add(r.right,-k*r.q);}return st.bases.map(b=>out.get(b)??0);}
export const targets=[[84,30,6],[70,26,2],[70,26,10],[70,26,5],[18,0,18],[0,15,-30]];
export function integer(raw){const v=String(raw).trim().replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/[−－]/g,'-').replace(/＋/g,'+');return /^[+-]?\d{1,32}$/.test(v)?BigInt(v):null;}
export function replace(i,row,x,y){const st=stages[i];if(!st)return {state:'done',note:'兩步回代已完成。'};if(row==='')return {state:'row',note:'先選一條等式，讓它的左邊就是本步要消去的數。'};if(String(st.drop)!==row)return {state:'row',note:'這條等式是真的，但左邊不是本步指定要換走的 '+st.drop+'。先找能直接代入的那一行。'};
 const a=integer(x),b=integer(y);if(a===null||b===null)return {state:'entry',note:'請填兩個整數係數；負號也要一起填。'};
 const [l,r]=expand(st);if(a!==BigInt(l)||b!==BigInt(r))return {state:'entry',note:st.hint+'這裡是在逐項展開指定式，不是任找一組同值係數。'};
 return {state:'ok',note:'這一步成立：'+st.exp+'。'};}
export function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b)[a,b]=[b,a%b];return a;}
export function witness(idx,claim,s,t){const [a,b,k]=targets[idx],g=gcd(a,b),possible=k%g===0;
 if(!claim)return {state:'claim',note:'先作判斷：要交出一張操作單，還是說明不可能？'};
 if(claim==='no')return possible?{state:'mismatch',note:k+' 是 gcd '+g+' 的整數倍，並非不可達。回到能走到 '+g+' 的單，再試換係數。'}:{state:'ok',note:'判斷成立。兩個行程都是 '+g+' 的倍數，但 '+k+' 不是；任何整數係數都到不了。'};
 const x=integer(s),y=integer(t);if(x===null||y===null)return {state:'entry',note:'請給兩個有正負號或不帶符號的整數；0 也可以。'};
 const sum=BigInt(a)*x+BigInt(b)*y,raw=a+' × ('+x+') + '+b+' × ('+y+') = '+sum;
 return sum===BigInt(k)?{state:'ok',note:'操作單成立：'+raw+'，正好到目標。不同整數係數只要位移相同也算對。'}:{state:'mismatch',note:raw+'，與目標 '+k+' 不同。'+(possible?'可調整你的係數再試。':'檢查這兩種行程的共同因數，考慮改判斷。')};}
