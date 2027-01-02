// 全站 ngspice 的唯一入口。模擬放在 Worker，主畫面不會卡住。
let engineReady, simulationQueue=Promise.resolve();

// 啟動階段出任何狀況都退回主執行緒：建構時丟例外、載入失敗、啟動途中當掉，或一直沒有就緒。
// 就緒之後才壞掉，就丟掉這個 Worker，讓這次模擬回報錯誤，下一次重新啟動。
const ALIVE_LIMIT=15000, READY_LIMIT=120000;
function startWorker(){
 return new Promise((resolve,reject)=>{
  let worker,phase='starting',settle=null,limit;
  const retreat=()=>{phase='dead';clearTimeout(limit);worker?.terminate();inPage().then(resolve,reject);};
  const drop=message=>{phase='dead';worker.terminate();engineReady=undefined;settle?.stop(Error(message));settle=null;};
  const broken=message=>{if(phase==='starting')retreat();else if(phase==='ready')drop(message||'模擬引擎停止運作。');};
  const expect=time=>{clearTimeout(limit);limit=setTimeout(broken,time);};
  const run=(text,timeout)=>new Promise((done,stop)=>{
   const timer=timeout&&setTimeout(()=>broken('模擬超過 '+timeout/1000+' 秒，已停止。'),timeout);
   settle={done:value=>{clearTimeout(timer);done(value);},stop:error=>{clearTimeout(timer);stop(error);}};
   worker.postMessage(text);
  });
  try{worker=new Worker(new URL('./spice-worker.mjs',import.meta.url),{type:'module'});}catch{return retreat();}
  expect(ALIVE_LIMIT);
  worker.onmessage=({data})=>{
   if(phase==='dead')return;
   if(data.type==='alive')expect(READY_LIMIT); // 程式已經在跑，接下來是下載引擎，慢網路要等久一點
   else if(data.type==='ready'){clearTimeout(limit);phase='ready';resolve(run);}
   else if(data.type==='crashed')broken(data.message);
   else {const current=settle;settle=null;current?.done({result:data.result,errors:data.errors});}
  };
  worker.onerror=event=>{event.preventDefault();broken(event.message);};
  worker.onmessageerror=()=>broken('模擬結果讀不出來。');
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
