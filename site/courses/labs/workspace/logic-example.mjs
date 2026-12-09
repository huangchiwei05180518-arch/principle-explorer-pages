const evaluate=({x,y,z})=>x*y||z;
const parity=({a,b,c,d})=>(a^d)&(b^c);
export const bddCases={
  reduce:{order:'xyz',alternate:'zxy',evaluate},
  order:{order:'abcd',alternate:'adbc',evaluate:parity}
};

export function bdd(example,alternate,stage){
  const item=bddCases[example];
  const order=[...(alternate?item.alternate:item.order)];
  const pool=new Map(),nodes=new Map();
  let next=0;
  function create(level,key,detail){
    if(key&&pool.has(key)) return pool.get(key);
    const obj={id:next++,level,...detail};
    nodes.set(obj.id,obj);
    if(key) pool.set(key,obj);
    return obj;
  }
  function build(values,i){
    if(i===order.length){
      const terminal=item.evaluate(values);
      return create(i,stage>=1?'T'+terminal:'',{terminal});
    }
    const name=order[i];
    const low=build({...values,[name]:0},i+1),high=build({...values,[name]:1},i+1);
    if((stage>=3||stage===2&&i===order.length-1)&&low.id===high.id) return low;
    return create(i,stage>=2?[name,low.id,high.id].join(','):'',{name,low,high});
  }
  const root=build({},0),seen=new Set();
  function visit(node){
    if(seen.has(node.id)) return;
    seen.add(node.id);
    if(node.name){visit(node.low);visit(node.high);}
  }
  visit(root);
  return {root,order,nodes:[...nodes.values()].filter(node=>seen.has(node.id)).sort((a,b)=>a.level-b.level||a.id-b.id)};
}

export function evaluateBdd(diagram,bits){
  const path=[];
  let node=diagram.root;
  while(node.name){
    const position=diagram.order.indexOf(node.name);
    const bit=bits[diagram.order[position]];
    path.push([node.id,bit]);
    node=bit?node.high:node.low;
  }
  return {path,result:node.terminal,end:node.id};
}

const words=(n,bits)=>n.toString(2).padStart(bits,'0');
export const cubeContains=(cube,bits)=>[...cube].every((value,i)=>value==='*'||value===bits[i]);
export const cubePoints=(cube,n)=>Array.from({length:2**n},(_,i)=>words(i,n)).filter(bits=>cubeContains(cube,bits));
export const twoLevelOn=['000','001','101','110','111'];
export const twoLevelPrimes=['00*','*01','1*1','11*'];
export const coverPoints=(cubes,n)=>[...new Set(cubes.flatMap(cube=>cubePoints(cube,n)))].sort();
const abc=['α','β','γ','δ','ε'];

export const espressoOn=['0000','0010','0100','0101','0110','0111','1000','1001','1010','1011','1101'];
const expanded=['0**0','*0*0','01**','10**','1*01'];
const coverLabels=[...abc];
export const espressoStages=[
  {title:'Initial minterms',cubes:espressoOn,labels:espressoOn,note:'講義初始覆蓋含 11 個 ON 點。'},
  {title:'EXPAND',cubes:expanded,labels:coverLabels,note:'擴張為 5 個質涵項，α 已可由其他項覆蓋。'},
  {title:'REDUCE',cubes:['00*0','01**','10**','1101'],labels:['β′','γ','δ','ε′'],note:'MINI 移除 α，縮小 β、ε。'},
  {title:'RESHAPE',cubes:['*0*0','01**','10*1','1101'],labels:['β','γ','δ′','ε′'],note:'MINI 把 1000、1010 的覆蓋交給 β，δ 縮為 10*1。'},
  {title:'Second EXPAND',cubes:expanded.slice(1),labels:coverLabels.slice(1),note:'MINI 再擴張 δ、ε，剩 4 個質涵項。'},
  {title:'IRREDUNDANT',cubes:expanded.slice(1),labels:coverLabels.slice(1),note:'ESPRESSO 從第一次擴張直接移除 α，得到同樣 4 項。'}
];
