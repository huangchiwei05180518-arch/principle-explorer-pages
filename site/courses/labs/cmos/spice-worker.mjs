import {startEngine} from './spice-core.mjs';
const fail=error=>postMessage({type:'crashed',message:String(error?.message??error)});
addEventListener('unhandledrejection',event=>fail(event.reason));
let run;
addEventListener('message',async({data})=>{
 try{postMessage({type:'done',...await run(data)});}catch(error){fail(error);}
});
startEngine().then(ready=>{run=ready;postMessage({type:'ready'});},error=>postMessage({type:'failed',message:String(error?.message??error)}));
