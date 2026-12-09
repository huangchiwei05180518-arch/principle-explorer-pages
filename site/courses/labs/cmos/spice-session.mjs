let engineReady, simulationQueue=Promise.resolve();
export function loadEngine(){
 if(!engineReady){
  engineReady=import('./engine.mjs').then(async ({Simulation})=>{
   const engine=new Simulation();
   await engine.start();
   return engine;
  }).catch(error=>{
   engineReady=undefined;
   throw error;
  });
 }
 return engineReady;
}
export function runDeck(text){
 const job=simulationQueue.then(async()=>{
  const engine=await loadEngine();
  engine.setNetList(text);
  return engine.runSim();
 });
 simulationQueue=job.catch(()=>{});
 return job;
}
