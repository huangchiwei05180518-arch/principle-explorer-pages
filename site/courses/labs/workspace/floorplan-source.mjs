export const shapeA=[[4,6],[5,5],[6,4]];
export const shapeB=[[2,7],[3,4],[4,2]];
export function combine(direction){
  const candidates=shapeB.flatMap(([bw,bh],row)=>shapeA.map(([aw,ah],column)=>{
    const [w,h]=direction==='H'?[Math.max(aw,bw),ah+bh]:[aw+bw,Math.max(ah,bh)];
    return {row,column,w,h,area:w*h};
  }));
  return candidates.map(point=>({...point,dominated:candidates.some(other=>other.w<=point.w&&other.h<=point.h&&(other.w<point.w||other.h<point.h))}));
}

const pairDimensions={
  1:[12,20],2:[10,12],3:[13,22],4:[24,10],5:[12,20]
};
const pairVariants={
  original:['13245','41352'],
  move:['13542','41352']
};
export function sequence(variant='original'){
  const [positive,negative]=pairVariants[variant];
  const blocks=[...positive].map(id=>({id,w:pairDimensions[id][0],h:pairDimensions[id][1],x:0,y:0}));
  const byId=new Map(blocks.map(block=>[block.id,block]));
  const horizontal=[],vertical=[];
  for(let i=0;i<positive.length;i++) for(let j=i+1;j<positive.length;j++){
    const a=positive[i],b=positive[j];
    if(negative.indexOf(a)<negative.indexOf(b)) horizontal.push([a,b,byId.get(a).w]);
    else vertical.push([b,a,byId.get(b).h]);
  }
  // Both graph edge orientations follow the negative sequence.
  for(const id of negative){
    const here=byId.get(id);
    for(const [from,to,mass] of horizontal) if(id===to) here.x=Math.max(here.x,byId.get(from).x+mass);
    for(const [from,to,mass] of vertical) if(id===to) here.y=Math.max(here.y,byId.get(from).y+mass);
  }
  return {positive,negative,blocks,horizontal,vertical,
    w:Math.max(...blocks.map(block=>block.x+block.w)),
    h:Math.max(...blocks.map(block=>block.y+block.h))};
}

export const expression='21H67V45VH3HV';
const leafDimensions={1:[40,60],2:[40,40],3:[60,35],4:[34,35],5:[26,35],6:[25,30],7:[35,30]};
export function slicing(){
  const stack=[],postorder=[];
  for(const token of expression){
    const id=postorder.length;
    let node;
    if(token==='H'||token==='V'){
      const right=stack.pop(),left=stack.pop();
      const [w,h]=token==='V'?[left.w+right.w,Math.max(left.h,right.h)]:[Math.max(left.w,right.w),left.h+right.h];
      node={id,token,left,right,w,h};
    }else{
      const [w,h]=leafDimensions[token];
      node={id,token,w,h};
    }
    postorder.push(node);
    stack.push(node);
  }
  const root=stack[0],leaves=[],regions=new Map(),positions=new Map();
  let leaf=0;
  function place(node,x,y,depth){
    regions.set(node.id,{x,y,w:node.w,h:node.h});
    if(node.left){
      const horiz=node.token==='H';
      const left=place(node.left,x,y,depth+1);
      const right=place(node.right,x+(horiz?0:node.left.w),y+(horiz?node.left.h:0),depth+1);
      positions.set(node.id,{column:(left+right)/2,depth});
      return (left+right)/2;
    }
    leaves.push({...node,x,y});
    positions.set(node.id,{column:leaf,depth});
    return leaf++;
  }
  place(root,0,0,0);
  return {root,leaves,postorder,regions,positions};
}
