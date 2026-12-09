// Session-only baseline for one successful waveform in the current hierarchy editor.
export const sampleTimes=Object.freeze([2,5]);
export const waveConditions=({values,stimulus,probe})=>({
 values:[...values],stimulus:stimulus||null,probe:probe||null,
 load:20,pulse:'step',crossing:3,start:0,stop:7,sample:[...sampleTimes],threshold:.9
});
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function mismatch(baseline,live){
 const a=baseline.conditions,b=live.conditions;
 if(!a||!b)return ['缺少已執行的設定'];
 const dif=[];
 if(!eq(a.values,b.values))dif.push('A–F 初值');
 if(a.stimulus!==b.stimulus)dif.push('切換輸入');
 if(a.probe!==b.probe)dif.push('探針');
 if(a.load!==b.load)dif.push('負載');
 if(!eq([a.pulse,a.crossing,a.start,a.stop,a.sample,a.threshold],[b.pulse,b.crossing,b.start,b.stop,b.sample,b.threshold]))dif.push('時序或取樣條件');
 return dif;
}
export function pinBaseline(run,pinnedRevision){
 return {conditions:structuredClone(run.conditions),data:structuredClone(run.data),
  // The baseline is not a current run and has no deck to download.
  plan:{before:{...run.plan.before},after:{...run.plan.after}},pinnedRevision};
}
