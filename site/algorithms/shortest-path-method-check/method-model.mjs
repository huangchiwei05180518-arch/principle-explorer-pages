// These are guarantee classes, not prescriptions that there must be a unique correct algorithm.
// For "hops", selecting a cost-based method means replacing each edge cost by 1.
export const guarantees={
 hops:['level','min','round'], uniform:['level','min','round'],
 nonnegative:['min','round'], signed:['round'], cycle:['round']
};
export const relevant={st:'unbounded',su:'finite',ut:'none'};
const costClass=k=>k==='hops'||k==='uniform'?'unit':k==='nonnegative'?'nonneg':'signed';
export function defend(k,m,r){
 if(!Object.hasOwn(guarantees,k)||!['level','min','round'].includes(m)||!['unit','nonneg','bound','direct'].includes(r))return {kind:'missing',text:'先選一種作法和一個支持它的理由。'};
 const c=costClass(k);
 if(!guarantees[k].includes(m))return {kind:'outside',text:m==='level'?'這種分層保證段數最少；這張票要比的是不同費率的總和，不能直接用段數作保。':'最低候選一旦定案就不能改。這張票有可從 S 到達、也能影響 T 的負邊，完整圖不符合這項定案保證。'};
 if(r==='direct')return {kind:'reason',text:'作法可用，但「有直達路」本身不保證最低票價。請把理由換成目標、費率或負環的條件。'};
 if(m==='level')return r==='unit'?{kind:'yes',text:'有保證：層數就是邊數；若每段同一正價，價格排名也正是層數排名。'}:{kind:'reason',text:'作法可用，但分層只按邊數排序。僅說非負或另有逐輪演算法，還沒說明為何段數能代表這張票的目標。'};
 if(m==='min'){
  if(r==='nonneg'||(r==='unit'&&c==='unit'))return {kind:'yes',text:c==='unit'?'有保證。每段看成單位成本或同一正價，就滿足非負定案條件；本題也可以只用分層。':'有保證。免費邊不會降低已累計的費用，和負邊不同。'};
  return {kind:'reason',text:r==='unit'?'作法可用，但票上並不是每段同價；查的是所有成本非負。':'作法可用，但逐輪比價不是這個定案規則的保證，應檢查延長路線會不會降低成本。'};
 }
 if(r==='bound')return {kind:'yes',text:c==='signed'?'有保證。逐輪處理允許負邊，並且要判斷負環是否從起點可達、又能通往目的站。':'有保證。逐輪法涵蓋這種較簡單的費率，但不是唯一可用的方法。'};
 if((r==='unit'&&c==='unit')||(r==='nonneg'&&c!=='signed'))return {kind:'yes',text:'此條件確實足夠：這些計算成本非負，不會產生負環；逐輪法自然也適用。不過它不限於非負圖。'};
 return {kind:'reason',text:'作法可用，但你選的條件不符合這張票。請檢查是否真的同價或非負；逐輪法靠的是段數上限與負環判定。'};
}
export function classifySubmission(answers){return Object.entries(relevant).map(([k,v])=>({k,correct:answers[k]===v}));}
