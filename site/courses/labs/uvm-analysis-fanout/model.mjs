export const transactionType='my_trans';
const observerNames=['sub','sub2'];
export function initial(params){
 const count=params.get('subscribers');
 return {subscribers:['0','1','2'].includes(count)?Number(count):2,mismatch:params.get('mismatch')==='1'&&count!=='0'};
}
export function parameters(state){
 const result=new URLSearchParams({subscribers:String(state.subscribers)});
 if(state.mismatch&&state.subscribers>0)result.set('mismatch','1');
 return result;
}
export function demo({subscribers=2,mismatch=false}={}){
 if(![0,1,2].includes(subscribers))throw new RangeError('Only 0, 1 or 2 subscribers belong to this fixture.');
 const transaction=Object.freeze({type:transactionType,id:'t1',data:42});
 const branches=observerNames.map((observer,i)=>{
  const state=i>=subscribers?'off':mismatch&&i===subscribers-1?'rejected':'connected';
  return {observer,cov:i?'cov2':'cov',type:state==='rejected'?'other_trans':transactionType,state};
 });
 const queue=[],trace=[],writes=[];
 const record=(step,where,phase,item)=>trace.push({step,where,phase,item});
 // These phase markers demonstrate the one write() call, not an SV scheduler.
 const delta='δB';
 queue.push(transaction);
 record('put(t1)','producer → FIFO','δA',transaction);
 const received=queue.shift();
 record('get(t1)','FIFO → get_sp_consumer',delta,received);
 record('write(t1)','get_sp_consumer.ap',delta,received);
 for(const {observer,cov,type,state} of branches){
  if(state!=='connected'||type!==received.type)continue;
  writes.push({observer,cov,delta,transaction:received});
  record('write(t1)',observer+'.analysis_export',delta,received);
 }
 record('return','get_sp_consumer.ap',delta,received);
 return {branches,trace,writes,received,transaction,consumed:1,fifoDepth:queue.length,delta};
}
