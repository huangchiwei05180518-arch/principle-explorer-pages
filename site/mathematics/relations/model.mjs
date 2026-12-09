export function analyze(n,has){
 const failures={reflexive:null,symmetric:null,transitive:null};
 for(let a=0;a<n;a++){
  if(!has(a,a)&&!failures.reflexive)failures.reflexive=[a];
  for(let b=0;b<n;b++){
   if(has(a,b)&&!has(b,a)&&!failures.symmetric)failures.symmetric=[a,b];
   for(let c=0;c<n;c++)if(has(a,b)&&has(b,c)&&!has(a,c)&&!failures.transitive)failures.transitive=[a,b,c];
  }
 }
 const equivalent=Object.values(failures).every(x=>x===null);
 const classes=[];
 if(equivalent){const used=new Set();for(let a=0;a<n;a++)if(!used.has(a)){const group=[];for(let b=0;b<n;b++)if(has(a,b)){group.push(b);used.add(b);}classes.push(group);}}
 return {failures,equivalent,classes};
}
