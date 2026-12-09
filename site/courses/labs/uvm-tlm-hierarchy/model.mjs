export const links = Object.freeze([
 ['A','producer.stim.put_port','producer.fifo.put_export','port-to-export','put()', 'producer.stim → producer.fifo'],
 ['B','producer.conv.get_port','producer.fifo.get_export','port-to-export','get()', 'producer.fifo → producer.conv'],
 ['C','producer.conv.put_port','producer.put_port','port-to-port','put()', 'producer.conv → producer 外層'],
 ['D','producer.put_port','consumer.put_export','port-to-export','put()', 'producer → consumer'],
 ['E','consumer.put_export','consumer.fifo.put_export','export-to-export','put()', 'consumer 外層 → consumer.fifo'],
 ['F','consumer.drv.get_port','consumer.fifo.get_export','port-to-export','get()', 'consumer.fifo → consumer.drv'],
].map(([id,from,to,kind,method,transaction])=>Object.freeze({id,from,to,kind,method,transaction})));
const caps=Object.freeze(['put','try_put','can_put']);
const blocking=Object.freeze(['put']);
function checkMode(edge,choice){return edge==='D'&&['blocking','full'].includes(choice)?choice:'';}
export function state(params){
 const requested=params.get('edge')?.toUpperCase();
 const edge=links.some(l=>l.id===requested)?requested:'';
 const methodCheck=checkMode(edge,params.get('methods'));
 return {edge, mismatch:Boolean(edge)&&params.get('type')==='mismatch',...(methodCheck?{methodCheck}:{})};
}
export function query({edge,mismatch,methodCheck}){
 const p=new URLSearchParams(); if(edge) p.set('edge',edge); if(mismatch)p.set('type','mismatch');
 const mode=checkMode(edge,methodCheck); if(mode)p.set('methods',mode); return p;
}
export function inspect({edge,mismatch,methodCheck}){
 const link=links.find(l=>l.id===edge); if(!link)return null;
 const outType='trans', targetType=mismatch?'other_trans':'trans';
 const mode=checkMode(edge,methodCheck), typeOK=outType===targetType;
 if(!mode)return {...link,outType,targetType,compatible:typeOK};
 const requested=mode==='full'?caps:blocking, provided=blocking;
 const missing=requested.filter(name=>!provided.includes(name));
 return {...link,outType,targetType,typeOK,requested,provided,missing,compatible:typeOK&&missing.length===0};
}
