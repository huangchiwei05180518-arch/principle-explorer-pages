import {dimensions,knownDifference} from './engine.mjs';

const {width,height,gateWidth:gw,gateHeight:gh}=dimensions;
export const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const cy=node=>node.y+gh/2;
const pinY=(node,index)=>cy(node)+33*(index-(node.inputs.length-1)/2);
const ink='#141414', blue='#1941bd', red='#c22121';
const path=(d,color=ink,more='')=>'<path d="'+d+'" fill="none" stroke="'+color+'" '+more+'/>';
const dot=(x,y,r,color=ink)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
const text=(x,y,value,attrs='')=>'<text x="'+x+'" y="'+y+'" fill="'+ink+'" '+attrs+'>'+escape(value)+'</text>';

function gateShape(node,changed,value,changedPin) {
  const {x,y,kind}=node, top=y+1, bottom=y+51, center=cy(node), left=x+38;
  if(kind==='INPUT') return path(`M${x+75} ${center}H${x+gw}`)+
    text(x+67,center+9,node.label+(value===undefined?'':'='+value),'text-anchor="end" font-style="italic" font-size="29" font-weight="700"'+
      (node.label.length>=3?' textLength="62" lengthAdjust="spacingAndGlyphs"':''));
  if(kind==='OUTPUT') return path(`M${x} ${center}H${x+33}`,changed?blue:ink)+
    text(x+52,center+9,node.label,'font-style="italic" font-size="29" font-weight="700"'+
      (node.label.length>=4?' textLength="54" lengthAdjust="spacingAndGlyphs"':''));
  const rounded=['AND','NAND'].includes(kind), curved=['OR','NOR','XOR'].includes(kind);
  const inverted=['NAND','NOR','NOT'].includes(kind), tip=x+(kind==='OR'?93:84);
  let shape;
  if(rounded) shape=`M${left} ${top}H${x+62}A25 25 0 0 1 ${x+62} ${bottom}H${left}Z`;
  else if(curved) {
    const shoulder=kind==='OR'?x+72:x+66;
    shape=`M${left} ${top}C${shoulder} ${top} ${tip} ${center-12} ${tip} ${center}C${tip} ${center+12} ${shoulder} ${bottom} ${left} ${bottom}Q${x+54} ${center} ${left} ${top}Z`;
  }
  else shape=`M${left} ${top}L${tip} ${center}L${left} ${bottom}Z`;
  const gateTip=rounded?x+87:tip;
  const stubs=node.inputs.map((_,i)=>path(`M${x} ${pinY(node,i)}H${curved?x+(kind==='XOR'?35:42):left}`,changedPin(i)?blue:ink)).join('');
  const xor=kind==='XOR'?path(`M${left-7} ${top}Q${x+44} ${center} ${left-7} ${bottom}`):'';
  const bubble=inverted?'<circle cx="'+(gateTip+5)+'" cy="'+center+'" r="5" fill="none" stroke="'+ink+'"/>':'';
  const outputStart=gateTip+(inverted?10:0);
  const leadEnd=kind==='OR' && changed ? outputStart+14 : outputStart;
  const outputLead=leadEnd>outputStart?path(`M${outputStart} ${center}H${leadEnd}`):'';
  return stubs+path(shape)+xor+bubble+outputLead+path(`M${leadEnd} ${center}H${x+gw}`,changed?blue:ink)+
    (/^[a-z]$/.test(node.label)?'':text(x+58,center+(node.labelSize??11)*.36,node.label,
      'text-anchor="middle" font-size="'+(node.labelSize??11)+'"'));
}

export function schematic({nodes,result,fault,interactive,selected,source,footer,showInternalValues=true}) {
  const routes=new Map(nodes.map(n=>[n.id,[]]));
  nodes.forEach(node=>node.inputs.forEach((id,index)=>routes.get(id)?.push({node,index,y:pinY(node,index)})));
  const differs=id=>result && knownDifference(result.good.get(id),result.faulty.get(id));
  const differsAt=(node,index)=>result && (fault?.id===node.id && fault.index===index ?
    knownDifference(result.good.get(node.inputs[index]),fault.value) : differs(node.inputs[index]));
  function signalValue(id,x,y,branch=false) {
    if(!result) return '';
    const good=result.good.get(id), bad=branch?fault.value:result.faulty.get(id);
    const changed=knownDifference(good,bad);
    return '<text x="'+x+'" y="'+y+'" fill="'+(changed?red:ink)+'" font-size="29" font-weight="700">'+
      good+(good!==bad?'/'+bad:'')+'</text>';
  }
  function faultMark(x,y,label,side='above',size=29) {
    const labelY=side==='below'?y+44:y-22;
    return path(`M${x-7} ${y-7}l14 14m-14 0l14 -14`,blue,'stroke-width="4.5"')+
      '<text x="'+(x-9)+'" y="'+labelY+'" text-anchor="end" fill="'+blue+'" font-size="'+size+'" font-weight="700">'+
      escape(label)+' SA'+fault.value+'</text>';
  }
  const nets=nodes.map(n=>{
    const edges=routes.get(n.id), x=n.x+gw, y=cy(n);
    if(!edges.length) return '';
    const nearest=Math.min(...edges.map(e=>e.node.x));
    const gap=nearest-x;
    const trunk=gap<=0?x+18:n.wireBend===undefined?x+Math.min(31,gap/2):x+gap*n.wireBend;
    const shared=edges.length>1;
    const color=differs(n.id)?blue:ink;
    const links=edges.map(({node,index,y:ey})=>{
      const branch=fault?.id===node.id && fault.index===index;
      const changed=branch ? result && knownDifference(result.good.get(n.id),fault.value) : differs(n.id);
      const start=shared?trunk:x;
      const end=node.x;
      return path(`M${start} ${shared?ey:y}H${trunk}V${ey}H${end}`,changed?blue:ink)+
        (branch?faultMark(end-10,ey,n.label.length+node.label.length<=5?n.label+'→'+node.label:'IN '+(index+1),node.branchLabelSide,25)+
          (showInternalValues?signalValue(n.id,end-26,ey+17,true):''):'');
    }).join('');
    const ys=edges.map(e=>e.y);
    const lo=Math.min(y,...ys), hi=Math.max(y,...ys);
    const junctions=[...new Set([y,...ys])].filter(p=>
      Number(p>lo)+Number(p<hi)+Number(p===y)+ys.filter(v=>v===p).length>=3);
    const fork=shared?path(`M${x} ${y}H${trunk}M${trunk} ${lo}V${hi}`,color)+
      junctions.map(p=>dot(trunk,p,3,color)).join(''):'';
    const faulted=fault?.id===n.id && fault.index===undefined;
    const singleOutput=edges.length===1 && edges[0].node.kind==='OUTPUT';
    const arrow=singleOutput && differs(n.id) ?
      path(`M${x-65} ${y+55}C${x-51} ${y+30} ${x-19} ${y+27} ${x+1} ${y+25}`,blue)+
      '<path d="M'+(x+10)+' '+(y+24)+'L'+(x-3)+' '+(y+19)+'L'+(x-1)+' '+(y+31)+'Z" fill="'+blue+'"/>' :'';
    const markY=!shared&&Math.abs(y-ys[0])>25?y+(ys[0]-y)*.68:y;
    const reading=!showInternalValues||(n.kind==='INPUT'&&!faulted)||singleOutput ? '' :
      signalValue(n.id,faulted?trunk-3:trunk-2,y+(faulted?26:-12));
    return fork+links+arrow+reading+(faulted?faultMark(trunk,markY,n.label):'');
  }).join('');

  const symbols=nodes.map(n=>{
    const isTerminal=n.kind==='INPUT'||n.kind==='OUTPUT';
    const focused=interactive && selected===n.id;
    const hit=interactive?'<rect data-body="" x="'+n.x+'" y="'+n.y+'" width="'+gw+'" height="'+gh+'" rx="3" fill="'+
      (focused?'#e4f1ed':'transparent')+'" stroke="'+(focused?'#5b827a':'none')+'" stroke-dasharray="3 3"/>':'';
    const body='<g'+(interactive?' data-gate="'+n.id+'" role="button" tabindex="0" aria-label="'+escape(n.label+' · '+n.kind)+'"':'')+'>'+
      hit+'<g pointer-events="none">'+gateShape(n,differs(n.id),result?.good.get(n.id),i=>differsAt(n,i))+'</g></g>';
    const port=(x,y,type,i)=>'<g role="button" tabindex="0" data-port="'+type+'" data-id="'+n.id+'" data-index="'+i+
      '" aria-label="'+escape(n.label+' '+(type==='out'?'OUT':'IN '+(i+1)))+'">'+
      dot(x,y,12,'transparent')+dot(x,y,3.5,type==='out'&&source===n.id?blue:'#447b72')+'</g>';
    const pins=interactive?n.inputs.map((_,i)=>port(n.x,pinY(n,i),'in',i)).join('')+
      (n.kind==='OUTPUT'?'':port(n.x+gw,cy(n),'out',0)):'';
    const value=isTerminal && n.kind==='OUTPUT'?signalValue(n.id,n.x-13,cy(n)-32):'';
    return body+pins+value;
  }).join('');
  const crop=!interactive&&nodes.length;
  const left=crop?Math.min(...nodes.map(n=>n.x+(n.kind==='INPUT'?4:0))):0;
  const top=crop?Math.min(...nodes.map(n=>n.y))-10:0;
  const right=crop?Math.max(...nodes.map(n=>n.x+(n.kind==='OUTPUT'&&n.label.length<5?83:gw)))+8:width;
  const bottom=crop?Math.max(...nodes.map(n=>n.y+gh))+20:height;
  const caption=result?'Inputs '+result.vector.join('')+' · '+
    (!fault?'Fault-free':result.detected?'Detected':result.activated?'Masked':'Not activated')+' · Good / Faulty':'';
  const footerLabel=footer?text(left+12,bottom+21,footer,'font-size="17"'):'';
  const svgWidth=footer?Math.max(right-left,footer.length*9+24):right-left;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[left,top,svgWidth,bottom-top+(footer?35:0)].join(' ')+
    '" role="'+(interactive?'group':'img')+'" aria-label="Logic circuit schematic"><title>Logic circuit schematic</title>'+
    '<desc>'+escape(caption)+'</desc><g font-family="Arial, sans-serif" font-size="20" stroke-width="4.5" stroke-linejoin="round">'+nets+symbols+footerLabel+'</g></svg>';
}
