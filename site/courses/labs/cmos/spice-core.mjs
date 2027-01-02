// 直接在目前執行緒跑 ngspice。Worker、Node 腳本和不支援 Worker 的瀏覽器共用這一份。
// 要退回原版引擎，把 SLIM 改成 './engine.mjs' 即可，其他檔案不用動。
const SLIM='./engine-slim.mjs', ORIGINAL='./engine.mjs';
export async function startEngine(file=typeof DecompressionStream==='undefined'?ORIGINAL:SLIM){
 const {Simulation}=await import(file);
 const engine=new Simulation();
 await engine.start();
 return async text=>{
  engine.setNetList(text);
  const result=await engine.runSim();
  return {result,errors:[...engine.getError()]};
 };
}
