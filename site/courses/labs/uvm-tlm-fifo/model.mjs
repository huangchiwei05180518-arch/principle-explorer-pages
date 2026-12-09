export const items=Object.freeze([{id:'t1',value:7},{id:'t2',value:9}].map(Object.freeze));
export const actions=Object.freeze(['put','try_put','get','try_get','peek','try_peek']);
export function initial(preset='empty'){
 return preset==='full'?{queue:[items[0]],next:1,pending:null}:{queue:[],next:0,pending:null};
}
export function allowed(s,action){
 return actions.includes(action)&&(action.endsWith('put')?s.pending?.op!=='put'&&s.next<items.length:s.pending?.op!=='get'&&(action!=='peek'||s.queue.length>0));
}
export function step(prior,action){
 if(!allowed(prior,action))throw new RangeError('Action not available in this state.');
 const s={queue:[...prior.queue],next:prior.next,pending:prior.pending}, events=[];
 const event=(status,item=null,automatic=false)=>events.push({op:automatic?prior.pending.op:action,status,item,automatic});
 if(action.endsWith('put')){
  const item=items[s.next];
  if(s.queue.length===1){
   if(action==='try_put'){event('false');return {state:s,events};}
   s.next++;s.pending={op:'put',item};event('waiting',item);return {state:s,events};
  }
  s.next++;s.queue.push(item);event(action==='try_put'?'true':'done',item);
  if(s.pending?.op==='get'){const got=s.queue.shift();s.pending=null;event('done',got,true);}
 }else if(s.queue.length===0){
  if(action==='get'){s.pending={op:'get'};event('waiting');}
  else event('false');
 }else{
  const peek=action.endsWith('peek'),item=peek?s.queue[0]:s.queue.shift();
  event(action.startsWith('try_')?'true':'done',item);
  if(!peek&&s.pending?.op==='put'){const put=s.pending.item;s.queue.push(put);s.pending=null;event('done',put,true);}
 }
 return {state:s,events};
}
