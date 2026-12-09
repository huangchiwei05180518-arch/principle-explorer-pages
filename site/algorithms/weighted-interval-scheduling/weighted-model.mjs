export const initial=[
  {name:'甲',s:0,f:2,w:4},{name:'乙',s:1,f:4,w:8},{name:'丙',s:2,f:5,w:3},
  {name:'丁',s:4,f:6,w:5},{name:'戊',s:5,f:7,w:9},{name:'己',s:6,f:8,w:3}
];
// p is a prefix LENGTH (and thus also a one-based last index). The search is an
// upper bound: all finishes equal to s count, even repeated finish times.
export function plan(input){
  const jobs=[...input].sort((a,b)=>a.f-b.f||a.s-b.s);
  const rows=[{i:0,best:0,p:0}];
  for(let k=0;k<jobs.length;k++){
    const job=jobs[k];let lo=0,hi=k;
    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(jobs[mid].f<=job.s)lo=mid+1;else hi=mid;}
    const take=job.w+rows[lo].best,skip=rows[k].best;
    rows.push({i:k+1,job,p:lo,take,skip,best:Math.max(take,skip)});
  }return rows;
}
export function backtrack(rows,i=rows.length-1){
  const picked=[],path=[];
  while(i>0){
    const row=rows[i],yes=row.take>row.skip;
    path.push({name:row.job.name,yes,from:i,to:yes?row.p:i-1});
    if(yes)picked.push(row.job);
    i=yes?row.p:i-1;
  }
  return {picked:picked.reverse(),path};
}
export const joinJobs=xs=>xs.map(x=>x.name).join('、')||'空清單';
export function candidates(rows,i){
  const row=rows[i];return {
    skip:joinJobs(backtrack(rows,i-1).picked)+'：'+row.skip+' 點',
    take:joinJobs([...backtrack(rows,row.p).picked,row.job])+'：'+row.take+' 點'
  };
}
