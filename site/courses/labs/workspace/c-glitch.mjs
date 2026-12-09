import {label,svg,wire} from "./svg.mjs";
import {simulate,skews,toSAIF,toVCD} from "./c-glitch-model.mjs";

const green="#087366", orange="#a24928", grid="#beccc6";
const bold='font-weight="700"';
const center='text-anchor="middle"';
const route=skew=>"/principle-explorer-pages/courses/labs/workspace/?"+new URLSearchParams({course:"digital-ic",lab:"c-glitch",skew});
const gate=(x,y,type,width=48)=>'<rect x="'+x+'" y="'+(y-11)+'" width="'+width+'" height="22" rx="2" fill="#edf4ef" stroke="#508176"/>'+
  label(x+width/2,y+4,type,center+' font-size="11" font-weight="700"');

export function circuit(){
  let body=label(12,18,"Balanced paths",bold)+label(12,122,"Unequal paths",bold);
  body+=gate(58,46,"NAND")+gate(58,78,"NAND")+gate(229,62,"NOR");
  body+=wire("M27 39H58 M27 53H58 M27 71H58 M27 85H58 M106 46H191V57H229 M106 78H191V67H229 M277 62H369");
  body+=label(13,43,"A")+label(13,57,"B")+label(13,75,"C")+label(13,89,"D")+
    label(137,42,"n1")+label(137,74,"n2")+label(375,66,"Y",bold);
  body+=wire("M12 103H389",grid);
  const chain=[[32,44,"NAND"],[92,33,"INV"],[143,44,"NAND"],[203,33,"INV"],[254,44,"NAND"],[315,33,"INV"]];
  for(const [x,width,type] of chain)body+=gate(x,154,type,width);
  body+=wire("M20 147H32 M20 161H32 M76 154H92 M125 154H134V149H143 M187 154H203 M236 154H245V149H254 M298 154H315 M348 154H369");
  body+=wire("M134 180V159H143 M245 180V159H254");
  body+=label(7,151,"A")+label(7,165,"B")+label(134,195,"C",center)+label(245,195,"D",center)+
    label(83,138,"n3",center)+label(133,138,"n4",center)+label(195,138,"n5",center)+
    label(244,138,"n6",center)+label(306,138,"n7",center)+label(375,158,"Z",bold);
  return svg(400,204,"Two four-input AND implementations. Y uses two NAND gates into NOR. Z uses a cascade of NAND and inverter stages.",body);
}

function waveform(data){
  const x=time=>38+time*1.12;
  const track=["A","C","n4","n5","Y","Z"];
  let body=label(11,17,"B = D = 1",bold)+label(373,17,"Time (ps)",'text-anchor="end"');
  for(const time of [0,50,100,150,200,250,300]){
    body+=wire("M"+x(time)+" 23V195",grid,'stroke-dasharray="2 3"')+label(x(time),214,time,center);
  }
  for(const [i,name] of track.entries()){
    const base=44+i*29;
    const events=data.signals[name];
    let path="M"+x(0)+" "+(base-events[0][1]*12);
    for(const [time,value] of events.slice(1))path+="H"+x(time)+"V"+(base-value*12);
    path+="H"+x(data.duration);
    if(data.stats[name].t1&&i>=4){
      const start=events[1][0],end=events[2][0];
      body+='<rect x="'+x(start)+'" y="'+(base-15)+'" width="'+(x(end)-x(start))+'" height="18" fill="#f9e2c8"/>';
    }
    body+=label(12,base-1,name,i>=4?bold:"")+wire(path,i===5?orange:green,'style="stroke-width:2.3" stroke-linejoin="round"');
    if(i>=4&&data.stats[name].tc>0)body+=label(Math.min(x(events[2][0])+5,321),base-8,data.stats[name].t1+" ps",'fill="'+orange+'" font-weight="700"');
  }
  return svg(400,222,"Timing from 0 to 300 ps. Y has "+data.stats.Y.tc+" transitions and Z has "+data.stats.Z.tc+" transitions.",body);
}

export function initial(p){
  const value=Number(p.get("skew"));
  return {skew:skews.includes(value)?value:0};
}
export function parameters(state){return state;}
export function update(state,key,value){
  const skew=Number(value);
  return key==="skew"&&skews.includes(skew)?{skew}:state;
}

export function frame(state){
  const data=simulate(state.skew);
  const views=[{id:"waveform",label:"波形",graphic:waveform(data)},{id:"circuit",label:"接線",graphic:circuit()}];
  const stem="c-glitch-"+state.skew;
  const readings=["Y","Z"].map(name=>{
    const {tc,t1}=data.stats[name];
    return {label:name+" 的輸出",value:tc?t1+" ps 高脈波 · "+tc+" 次切換":"維持 0 · 0 次切換"};
  });
  return {views,controls:[{kind:"select",key:"skew",label:"C 上升相對 A 下降",value:String(state.skew),options:[
    {value:"-20",label:"C 比 A 提早 20 ps"},{value:"0",label:"C 與 A 同時切換"},{value:"40",label:"C 比 A 延後 40 ps"}]}],readings,
    note:"每閘固定傳輸延遲 20 ps。圖顯示 A、C 與關鍵節點，B、D 維持 1。匯出資料包含全部節點。",
    exports:[...views.map(v=>({label:"匯出"+v.label,name:stem+"-"+v.id+".svg",content:()=>v.graphic})),
      {label:"下載 VCD",name:stem+".vcd",type:"text/plain",content:()=>toVCD(data)},
      {label:"下載 SAIF",name:stem+".saif",type:"text/plain",content:()=>toSAIF(data)},
      {label:"下載實驗設定",name:stem+".json",type:"application/json",content:()=>JSON.stringify({route:route(state.skew),...data},null,2)+"\n"}]};
}
