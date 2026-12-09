export const items=[{name:'甲',w:2,v:4},{name:'乙',w:3,v:5},{name:'丙',w:4,v:6},{name:'丁',w:7,v:10}];
// Rows in storage are item prefixes, columns available capacity. The printed
// table transposes that layout to stay legible on phones; coordinates are identical.
export function fill(input,W){
  const B=Array.from({length:input.length+1},()=>Array(W+1).fill(0));
  for(let i=1;i<B.length;i++){const {w,v}=input[i-1];
    for(let c=0;c<=W;c++){const skip=B[i-1][c];B[i][c]=w>c?skip:Math.max(skip,v+B[i-1][c-w]);}
  }return B;
}
export function trace(B,input,i,c){
  const selected=[],path=[];
  while(i>0&&c>0){
    const obj=input[i-1],take=B[i][c]>B[i-1][c];
    path.push({i,c,take,next:take?c-obj.w:c});
    if(take){selected.push(obj);c-=obj.w;}
    i--;
  }
  return {selected:selected.reverse(),path};
}
export function cell(B,input,i,c){
  const j=input[i-1],skip=B[i-1][c],fits=j.w<=c,take=fits?j.v+B[i-1][c-j.w]:null;
  return {j,skip,fits,take,best:B[i][c],selected:trace(B,input,i,c).selected};
}
