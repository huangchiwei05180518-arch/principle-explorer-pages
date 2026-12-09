export function summarizeGrid(result) {
 const {before,after,moves,routes,capacity,blocked,wirelength,unrouted,overflow}=result;
 const names=new Map(result.placed.map(c=>[c.id,c.name]));
 const disconnected=routes.flatMap(n=>n.branches.filter(b=>!b.routed).map(({sink})=>({
  driver:names.get(n.driver.component),receiver:names.get(sink.component),port:sink.label
 })));
 return {
  kind:'educational-grid',projectTitle:result.projectTitle,
  placement:{
   before:{...before},after:{...after},
   moved:moves.filter(m=>m.distance>0).length,
   displacement:moves.reduce((sum,m)=>sum+m.distance,0),obstacles:blocked.length
  },
  routing:{
   capacity,netCount:routes.length,wirelength,unrouted,disconnected,
   overflowEdges:overflow.length,overflowUnits:overflow.reduce((sum,e)=>sum+e.excess,0)
  }
 };
}

export function timingMargin(fields) {
 const {period,skew,setup,hold,dmax,dmin}=fields;
 if(![period,skew,setup,hold,dmax,dmin].every(Number.isFinite)||
  period<=0||setup<0||hold<0||dmin<0||dmax<dmin) {
  throw new RangeError('請填入有效的 ps 數值。週期須大於 0、延遲須非負且最長不小於最短。');
 }
 return {
  setup:period+skew-setup-dmax,
  hold:dmin-skew-hold
 };
}
