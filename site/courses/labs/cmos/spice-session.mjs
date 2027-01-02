// 全站 ngspice 的唯一入口。模擬放在 Worker，主畫面不會卡住。
let engineReady, simulationQueue=Promise.resolve();

function startWorker(){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./spice-worker.mjs',import.meta.url),{type:'module'});
  let settle=null;
  const run=(text,timeout)=>new Promise((done,stop)=>{
   const timer=timeout&&setTimeout(()=>drop('模擬超過 '+timeout/1000+' 秒，已停止。'),timeout);
   settle={done:value=>{clearTimeout(timer);done(value);},stop:error=>{clearTimeout(timer);stop(error);}};
   worker.postMessage(text);
  });
  // Worker 壞掉或逾時就丟掉，下一次模擬會重新啟動。
  const drop=message=>{worker.terminate();engineReady=undefined;settle?.stop(Error(message));settle=null;};
  worker.onmessage=({data})=>{
   if(data.type==='ready')resolve(run);
   else if(data.type==='failed'){worker.terminate();reject(Error(data.message));}
   else if(data.type==='crashed')drop(data.message);
   else {const current=settle;settle=null;current?.done({result:data.result,errors:data.errors});}
  };
  // 還沒就緒就出錯，代表瀏覽器不支援模組 Worker，改回原本的主執行緒。
  worker.onerror=event=>{
   event.preventDefault();
   if(settle)return drop(event.message||'模擬引擎停止運作。');
   worker.terminate();
   inPage().then(resolve,reject);
  };
 });
}
const inPage=()=>import('./spice-core.mjs').then(module=>module.startEngine());

export function loadEngine(){
 if(!engineReady){
  const starting=(typeof Worker==='undefined'?inPage():startWorker()).catch(error=>{
   if(engineReady===starting)engineReady=undefined;
   throw error;
  });
  engineReady=starting;
 }
 return engineReady;
}
// 回傳 {result,errors}。timeout 以毫秒計，只在 Worker 內有效。
export function simulate(text,{timeout}={}){
 const job=simulationQueue.then(async()=>(await loadEngine())(text,timeout));
 simulationQueue=job.catch(()=>{});
 return job;
}
export const runDeck=text=>simulate(text).then(({result})=>result);
