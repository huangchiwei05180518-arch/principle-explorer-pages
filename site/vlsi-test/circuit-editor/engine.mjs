export const ports = {INPUT:0, AND:2, OR:2, XOR:2, NAND:2, NOR:2, NOT:1, BUF:1, OUTPUT:1};
export const dimensions = {width:640,height:340,gateWidth:112,gateHeight:52};

export function validate(nodes) {
  if (!Array.isArray(nodes) || nodes.length > 60) throw Error('電路最多可放 60 個元件。');
  const keys = new Set();
  for (const node of nodes) {
    if (!node || typeof node.id !== 'string' || !/^n[1-9]\d{0,5}$/.test(node.id) ||
        keys.has(node.id) || !Object.hasOwn(ports,node.kind) ||
        typeof node.label !== 'string' || !node.label.trim() || node.label.length > 12 ||
        ![node.x,node.y].every(Number.isFinite) ||
        (node.wireBend!==undefined && (!Number.isFinite(node.wireBend) || node.wireBend<=0 || node.wireBend>=1)) ||
        (node.labelSize!==undefined && (!Number.isFinite(node.labelSize) || node.labelSize<11 || node.labelSize>30)) ||
        (node.branchLabelSide!==undefined && !['above','below'].includes(node.branchLabelSide)) ||
        node.x < 0 || node.x > dimensions.width-dimensions.gateWidth || node.y < 0 ||
        node.y > dimensions.height-dimensions.gateHeight ||
        !Array.isArray(node.inputs) || node.inputs.length !== ports[node.kind]) throw Error('元件資料格式有誤。');
    keys.add(node.id);
  }
  for (const node of nodes) {
    if (node.inputs.some(id => id !== null && (!keys.has(id) || nodes.find(n => n.id === id).kind === 'OUTPUT'))) {
      throw Error('接線來源不存在，或使用了 OUTPUT 當來源。');
    }
  }
  return order(nodes);
}

function order(nodes) {
  const byId = new Map(nodes.map(n => [n.id,n]));
  const active = new Set(), done = new Set(), sorted = [];
  function visit(node) {
    if (active.has(node.id)) throw Error('組合電路不能有回授迴路。');
    if (done.has(node.id)) return;
    active.add(node.id);
    node.inputs.forEach(id => { if(id !== null) visit(byId.get(id)); });
    active.delete(node.id);
    done.add(node.id);
    sorted.push(node);
  }
  nodes.forEach(visit);
  return sorted;
}

export function validateFault(nodes,fault) {
  if(fault==null) return;
  const site=nodes.find(n=>n.id===fault.id);
  const valid=site && (fault.index===undefined ? site.kind!=='OUTPUT' :
    Number.isInteger(fault.index) && !!site.inputs[fault.index]);
  if(!valid || ![0,1].includes(fault.value)) throw Error('故障位置或固定值有誤。');
}

export function simulator(nodes, fault) {
  const sorted = validate(nodes);
  const inputs = nodes.filter(n => n.kind==='INPUT');
  const outputs = nodes.filter(n => n.kind==='OUTPUT');
  if (!inputs.length || !outputs.length) throw Error('請至少加入一個 INPUT 和一個 OUTPUT。');
  const incomplete = sorted.find(n=>n.inputs.includes(null));
  if (incomplete) throw Error(incomplete.label+' 有未接線的輸入腳。');
  validateFault(nodes,fault);
  const branch = fault?.index!==undefined;
  const faultSource = branch ? nodes.find(n=>n.id===fault.id).inputs[fault.index] : fault?.id;
  const and=(a,b)=>a===0||b===0?0:a===1&&b===1?1:'X';
  const or=(a,b)=>a===1||b===1?1:a===0&&b===0?0:'X';
  const not=a=>a==='X'?'X':1-a;
  const logic = {AND:and, OR:or, XOR:(a,b)=>a==='X'||b==='X'?'X':a^b,
    NAND:(a,b)=>not(and(a,b)), NOR:(a,b)=>not(or(a,b)), NOT:not, BUF:a=>a, OUTPUT:a=>a};
  return vector => {
    const source = new Map(inputs.map((n,i)=>[n.id,vector[i]]));
    const good = new Map(), faulty = new Map();
    for (const n of sorted) {
      const evaluate = values => n.kind==='INPUT' ? source.get(n.id) : logic[n.kind](...n.inputs.map((id,index)=>
        values===faulty && branch && n.id===fault.id && index===fault.index ? fault.value : values.get(id)));
      good.set(n.id,evaluate(good));
      faulty.set(n.id,!branch && n.id===fault?.id ? fault.value : evaluate(faulty));
    }
    return {vector,good,faulty,faultSite:good.get(faultSource),
      activated:!!fault && good.get(faultSource)!=='X' && good.get(faultSource)!==fault.value,
      detected:outputs.some(n=>knownDifference(good.get(n.id),faulty.get(n.id)))};
  };
}

export const knownDifference=(a,b)=>[0,1].includes(a)&&[0,1].includes(b)&&a!==b;

export function sample() {
  return [
    create(1,'INPUT','A',14,25), create(2,'INPUT','B',14,100),
    create(3,'INPUT','C',14,175), create(4,'INPUT','D',14,250),
    create(5,'AND','N1',185,62,['n1','n2']), create(6,'AND','N2',185,212,['n3','n4']),
    create(7,'OR','N3',355,136,['n5','n6']), create(8,'OUTPUT','Y',510,136,['n7'])
  ];
}

const create = (id,kind,label,x,y,inputs=[])=>({id:'n'+id,kind,label,x,y,inputs});
export function muxBranchExample() {
  // A selects B when high and C when low. This netlist also serves as the
  // fault-model example, so the successful vector and injected pin stay aligned.
  const nodes = [
    create(1, 'INPUT', 'A', 10, 87),
    create(2, 'INPUT', 'B', 10, 20),
    create(3, 'INPUT', 'C', 10, 232),
    {...create(4, 'NOT', 'N', 153, 160, ['n1']), labelSize: 24},
    {...create(5, 'AND', 'U', 281, 42, ['n2', 'n1']), labelSize: 24, branchLabelSide: 'below'},
    {...create(6, 'AND', 'W', 281, 179, ['n4', 'n3']), labelSize: 24},
    {...create(7, 'OR', 'Y', 402, 111, ['n5', 'n6']), labelSize: 24},
    create(8, 'OUTPUT', 'Y', 525, 111, ['n7']),
  ];
  const fault = { id: 'n5', index: 1, value: 0 };
  return {version:1,nodes,values:{n1:1,n2:1,n3:1},fault,tested:true};
}

export const examples={
  mux: muxBranchExample,
  masked:()=>({nodes:sample(),values:{n1:1,n2:1,n3:0,n4:0},fault:{id:'n5',value:0},tested:true}),
  lecture:()=>({nodes:[
    create(1,'INPUT','a',14,21.5),create(2,'INPUT','b',14,54.5),
    create(3,'INPUT','c',14,155),create(4,'INPUT','d',14,188),
    {...create(5,'AND','g',132,38,['n1','n2']),wireBend:.88},
    {...create(6,'AND','e',132,171.5,['n3','n4']),wireBend:.68},
    create(7,'OR','f',282,119,['n5','n6']),create(8,'OUTPUT','f',417,119,['n7'])],
    values:{n1:0,n2:0,n3:1,n4:1},fault:{id:'n6',value:0},tested:true}),
  and:()=>({nodes:[create(1,'INPUT','a',42,111),create(2,'INPUT','b',42,129),
    create(3,'AND','G1',236,120,['n1','n2']),create(4,'OUTPUT','c',409,120,['n3'])],
    values:{n1:1,n2:1},fault:{id:'n3',value:0},tested:true}),
  fanout:()=>({nodes:[create(1,'INPUT','A',10,49),create(2,'INPUT','B',10,185),create(3,'INPUT','C',10,227),
    create(4,'OR','G1',146,206,['n2','n3']),create(5,'AND','G2',283,65,['n1','n4']),
    create(6,'NOT','G3',283,206,['n4']),create(7,'NOR','G4',410,135,['n5','n6']),
    create(8,'OUTPUT','K',526,135,['n7'])],
    values:{n1:1,n2:1,n3:0},fault:{id:'n5',index:1,value:0},tested:true})
};
