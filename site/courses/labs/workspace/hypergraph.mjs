import {colors,label,svg,wire} from './svg.mjs';

const nets={
  p:{driver:'P',sinks:['H','S'],color:colors[0]},
  g:{driver:'G',sinks:['C'],color:colors[1]},
  h:{driver:'H',sinks:['C'],color:colors[2]}
};
const gates={P:'XOR',G:'AND',H:'AND',S:'XOR',C:'OR'};
export const initial=params=>({net:Object.hasOwn(nets,params.get('net'))?params.get('net'):'p'});
export const parameters=state=>state;
export function update(state,key,value) {
  return key==='net'&&Object.hasOwn(nets,value)?{net:value}:state;
}
const center=(x,y,value,size=15)=>label(x,y,value,`text-anchor="middle" font-size="${size}"`);
const gate=(name,x,y,color)=>
  `<rect x="${x}" y="${y}" width="62" height="33" rx="2" fill="#fdf9f0" stroke="${color}"/>`+
  center(x+31,y+15,name,16)+center(x+31,y+28,gates[name],11);

function graphic(net) {
  const {driver,sinks,color}=nets[net],all=[driver,...sinks];
  const middle=79,branch=87,sinkX=111;
  const sinkYs=sinks.length===1?[middle]:[53,107];
  const output=label(10,22,'Netlist fragment','font-size="16" font-weight="bold"')+
    gate(driver,10,middle-16,color)+wire(`M72 ${middle}H${branch}`,color)+
    sinkYs.map((y,i)=>wire(`M${branch} ${middle}V${y}H${sinkX}`,color)+gate(sinks[i],sinkX,y-16,color)).join('')+
    (sinks.length>1?`<circle cx="${branch}" cy="${middle}" r="3" fill="${color}"/>`:'')+
    label(76,middle-8,net,'font-size="15" font-weight="bold"');
  const vertices=sinks.length===1?[[225,middle],[345,middle]]:[[224,middle],[345,50],[345,110]];
  const envelope=sinks.length===1?'M205 55H365V104H205Z':'M205 58L367 25V134L205 101Z';
  const edge=wire(envelope,color,'stroke-dasharray="5 4"')+center(381,82,net,16);
  const nodes=vertices.map(([x,y],i)=>
    `<circle cx="${x}" cy="${y}" r="13" fill="#fdf9f0" stroke="${color}"/>`+center(x,y+6,all[i],16)).join('');
  return svg(400,172,`Net ${net}: ${driver} to ${sinks.join(' and ')}; one hyperedge`,
    output+wire('M191 32V139','#bdcec5')+label(211,22,'One hyperedge','font-size="16" font-weight="bold"')+
    edge+nodes+label(10,160,`${net} = {${all.join(', ')}}`,'font-size="17" font-weight="bold"'));
}
export function frame({net}) {
  const {driver,sinks}=nets[net];
  return {
    controls:[{key:'net',label:'比較網路',value:net,options:Object.keys(nets).map(value=>({value,label:value,name:'網路 '+value}))}],
    views:[{id:'correspondence',label:'電路端點與超邊對照',graphic:graphic(net)}],
    note:`${driver} 的輸出送往 ${sinks.join('、')}。右圖把所有端點圈成一條超邊。`,
    exports:[{label:'匯出對照 SVG',name:`hyperedge-${net}.svg`,content:()=>graphic(net)}]
  };
}
