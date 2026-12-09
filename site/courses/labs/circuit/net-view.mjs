import {hyperedges,kinds} from './project.mjs?v=u7-4bit-1';
import {frame as sourcePractice} from '../workspace/hypergraph.mjs';
import {colors,label,svg,wire} from '../workspace/svg.mjs';
import {legacyNetKey} from './net-entry.mjs';
const signature={
 p:['P','XOR','H:AND:A','S:XOR:A'],
 g:['G','AND','C:OR:A'],
 h:['H','AND','C:OR:B']
};
const text=(x,y,value,attrs='')=>label(x,y,value,attrs);
const center=(x,y,value)=>text(x,y,value,'text-anchor="middle" font-size="15"');
export function netView(project,id,{lesson=false}={}){
 const edge=hyperedges(project).find(e=>e.id===id);
 if(!edge)return null;
 const driver=project.nodes.find(n=>n.id===id),k=legacyNetKey(id);
 const targets=project.nodes.flatMap(n=>n.pins.flatMap((source,i)=>source===id?[{name:n.name,type:n.type,pin:kinds[n.type][i]}]:[]));
 const isSource=lesson&&k&&JSON.stringify([driver.name,driver.type,...targets.map(t=>t.name+':'+t.type+':'+t.pin).sort()])===JSON.stringify(signature[k]);
 if(isSource){
  const f=sourcePractice({net:k});
  return {edge,note:f.note,graphic:f.views[0].graphic,name:f.exports[0].name};
 }
 const rows=Math.max(targets.length,1), height=92+rows*49, mid=53+rows*49/2, color=colors[0];
 const box=(x,y,name,sub)=>'<rect x="'+x+'" y="'+(y-17)+'" width="134" height="37" rx="4" fill="#fffaf2" stroke="'+color+'"/>'+
  center(x+67,y,name)+text(x+67,y+14,sub,'text-anchor="middle" font-size="11"');
 const outline='<rect x="456" y="29" width="325" height="'+(height-53)+'" rx="10" fill="#eaf4ed" stroke="'+color+'" stroke-dasharray="5 4"/>';
 const side=targets.map((sink,j)=>{
   const y=62+j*49;
   return wire('M154 '+mid+'H188V'+y+'H218',color)+box(218,y,sink.name,sink.type+' · '+sink.pin)+
    center(655,y+3,sink.name+'／'+sink.pin);
 }).join('');
 const body=text(20,22,'電路端點','font-size="17" font-weight="bold"')+text(458,22,'同一條超邊','font-size="17" font-weight="bold"')+
  outline+box(20,mid,driver.name,driver.type)+center(528,mid+3,driver.name)+side+
  (!targets.length?center(270,mid+3,'未連接'):'');
 return {edge,note:driver.name+' 的輸出接到 '+targets.length+' 個腳位。',graphic:svg(808,height,driver.name+'：'+targets.length+' 個接收腳位',body),name:'hyperedge-'+id+'.svg'};
}
