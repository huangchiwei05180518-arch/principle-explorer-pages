export const options={
  ref:{name:"Reference",lanes:1,stages:1,cap:1,voltage:1,area:1},
  parallel:{name:"Parallel",lanes:2,stages:1,cap:2.15,voltage:.58,area:3.4},
  pipe:{name:"Pipeline",lanes:1,stages:2,cap:1.15,voltage:.58,area:1.3},
  both:{name:"Parallel + pipeline",lanes:2,stages:2,cap:2.5,voltage:.4,area:3.7},
};
export function evaluate(arch,overhead){
  const spec=options[arch];
  const period=spec.lanes,frequency=1/period;
  const latency=period*spec.stages,throughput=spec.lanes*frequency;
  const cap=spec.cap*(1+overhead/100);
  const power=cap*spec.voltage**2*frequency;
  const incoming=Array.from({length:6},(_,tick)=>({sample:tick+1,lane:tick%spec.lanes+1,tick}));
  return {arch,overhead,...spec,effectiveCap:cap,period,frequency,latency,throughput,power,
    energy:power/throughput,incoming,outgoing:incoming.map(sample=>({...sample,tick:sample.tick+latency}))};
}
