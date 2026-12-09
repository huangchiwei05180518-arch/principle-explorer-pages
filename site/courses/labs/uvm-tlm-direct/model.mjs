export function initial(p){return {mode:p.get('mode')==='get'?'get':'put',delay:p.get('delay')==='1'};}
export function parameters({mode,delay}){return new URLSearchParams({mode,...(delay?{delay:'1'}:{})});}
export function definition({mode}){
 if(mode==='put')return {producer:'producer',consumer:'consumer',caller:'producer',provider:'consumer',port:'uvm_blocking_put_port#(simple_trans)',imp:'uvm_blocking_put_imp#(simple_trans, consumer)',call:['producer','consumer'],data:['producer','consumer'],method:'put(t)'};
 if(mode==='get')return {producer:'get_producer',consumer:'get_consumer',caller:'get_consumer',provider:'get_producer',port:'uvm_blocking_get_port#(simple_trans)',imp:'uvm_blocking_get_imp#(simple_trans, get_producer)',call:['get_consumer','get_producer'],data:['get_producer','get_consumer'],method:'get(t)'};
 throw new RangeError('Choose put or get.');
}
export function trace(options){
 const d=definition(options),item=Object.freeze({type:'simple_trans',id:'t1',value:7}),proc=d.caller;
 const out=[{kind:'call',actor:d.caller,proc,where:'port',item:options.mode==='put'?item:null},{kind:'implement',actor:d.provider,proc,where:'imp → task '+d.method,item:options.mode==='put'?item:null}];
 if(options.delay)out.push({kind:'wait',actor:d.provider,proc,where:'示例：提供方方法停在自訂等待點',item:null});
 out.push({kind:'return',actor:d.caller,proc,where:'回到呼叫者',item:options.mode==='get'?item:null},{kind:'next',actor:d.caller,proc,where:'呼叫者可以執行下一行',item:null});
 return out;
}
