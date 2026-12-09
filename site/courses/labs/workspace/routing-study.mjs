import {colors,label,svg,wire} from './svg.mjs';

const modes=['steiner','tracks','clock','power','vertical'];
const options=['三端點連線','通道軌道','時脈到達','供電壓降','垂直限制'].map((label,i)=>({label,value:modes[i]}));
const headings=['Rectilinear tree','Channel tracks','Clock timing','Power distribution','Vertical constraints'];
const title=(text)=>label(12,24,text,'font-size="19" font-weight="bold"');
function circle(x,y,c,fill){
  return `<circle cx="${x}" cy="${y}" r="12" fill="${fill}" stroke="#31534e"/>`+
    label(x,y+5,c,'text-anchor="middle" font-size="14" font-weight="bold"');
}
function steiner(shared){
  const lines=shared?'M64 148H328M196 148V62':'M64 148V62H328V148';
  return wire(lines,colors[0],'style="stroke-width:4;stroke-linejoin:round"')+
    circle(64,148,'A','#f9f6ee')+circle(196,62,'B','#f9f6ee')+circle(328,148,'C','#f9f6ee')+
    (shared?circle(196,148,'S','#cae7db'):'')+
    label(196,197,`Wire length ${shared?6:8} · HPWL 6`,'text-anchor="middle" font-size="17" font-weight="bold"');
}
function tracks(changed){
  const spans=[[0,3],[1,4],[2,5],[changed?3:4,6]], last=[];
  const x=col=>64+49*col;
  const traces=spans.map(([begin,end],i)=>{
    let track=last.findIndex(pos=>pos<begin);
    if(track===-1) track=last.length;
    last[track]=end;
    const a=x(begin),b=x(end), y=158-track*28, name='ABCD'[i];
    return wire(`M${a} ${y}H${b}`,colors[i%3],'style="stroke-width:5"')+
      label(a+9,y-6,name,'font-size="15" font-weight="bold"');
  }).join('');
  return [...Array(7)].map((_,i)=>wire(`M${x(i)} 47V168`,'#ccd5ce')+
    label(x(i),190,i,'text-anchor="middle"')).join('')+traces+
    label(15,209,`${last.length} tracks · horizontal constraints only`,'font-size="15" font-weight="bold"');
}
function clock(balanced){
  const launch=100,capture=balanced?115:140,skew=capture-launch;
  const T=250,maxDelay=230,minDelay=45,setup=30,hold=20;
  const setupSlack=T+skew-setup-maxDelay,holdSlack=minDelay-skew-hold;
  const x=t=>52+t*.81;
  return ['Launch','Capture'].map((name,i)=>{
    const y=86+i*50, edge=i?capture:launch;
    return label(14,y-11,name,'font-size="15"')+
      wire(`M${x(80)} ${y}H${x(edge)}v-22h44v22H378`,colors[i],'style="stroke-width:2.7"')+
      label(x(edge)+3,y-27,edge+' ps','font-size="16" font-weight="bold"');
  }).join('')+wire('M12 158H382','#c6d3c8')+
    label(15,192,`Setup slack ${setupSlack} ps`,'font-size="16" font-weight="bold"')+
    label(208,192,`Hold slack ${holdSlack} ps`,'font-size="16" font-weight="bold"');
}
function power(wider){
  const commonR=wider?.25:.5,commonDrop=20*commonR;
  return wire('M40 106H186V65H347M186 106v51h161',colors[0],'style="stroke-width:2.6"')+
    circle(38,106,'V','#e0efe8')+circle(350,65,'1','#f9f6ee')+circle(350,157,'2','#f9f6ee')+
    label(66,95,commonR+' Ω · 20 mA')+
    label(205,58,'1 Ω · 8 mA')+label(205,149,'1.5 Ω · 12 mA')+
    label(211,92,'Drop '+(commonDrop+8)+' mV','font-weight="bold"')+
    label(211,183,'Drop '+(commonDrop+18)+' mV','font-weight="bold"');
}

const intervals=[[0,3],[1,4],[2,5],[4,6]];
const pinsByColumn=[['A'],['A','B'],['B','C'],['A'],['B','D'],['C','D'],[null,'D']];
function vertical(enabled){
  const x=i=>65+i*49;
  const y=[81,104,127,150];
  const assigned=enabled?y:[150,127,104,150];
  const pins=enabled?pinsByColumn.flatMap((row,col)=>row.map((name,side)=>{
    if(!name) return '';
    const xx=x(col),y=assigned['ABCD'.indexOf(name)];
    return wire(`M${xx} ${side?163:65}V${y}`,colors[1])+
      `<circle cx="${xx}" cy="${y}" r="3" fill="${colors[1]}"/>`+
      label(xx,side?176:61,name,'text-anchor="middle" font-size="13"');
  })).join(''):'';
  return label(15,49,enabled?'Top pins above · bottom pins below':'Horizontal intervals only','font-size="14"')+
    [...Array(7)].map((_,i)=>wire(`M${x(i)} 66V162`,'#d4ddd6')+label(x(i),192,i,'text-anchor="middle" font-size="12"')).join('')+
    pins+intervals.map(([a,b],i)=>wire(`M${x(a)} ${assigned[i]}H${x(b)}`,colors[0],'style="stroke-width:3"')+
      label(x(a)+4,assigned[i]-5,'ABCD'[i],'font-size="13" font-weight="bold"')).join('')+
    label(15,211,enabled?'A → B → C → D · 4 tracks':'Density 3 · 3 tracks','font-size="16" font-weight="bold"');
}

export function initial(params){
  const mode=params.get('mode');
  return {mode:modes.includes(mode)?mode:'steiner',variant:params.get('variant')==='1'};
}
export const parameters=({mode,variant})=>({mode,variant:Number(variant)});
export function update(state,key,value){
  if(key==='mode'&&modes.includes(value)) return {mode:value,variant:false};
  if(key==='variant'&&['0','1'].includes(value)) return {...state,variant:value==='1'};
  return state;
}
export function frame({mode,variant}){
  const i=modes.indexOf(mode), heading=headings[i];
  const views=[steiner,tracks,clock,power,vertical];
  const states=[['兩路分開','共享 S'],['D 左端 4','D 左端 3'],['擷取 140 ps','擷取 115 ps'],['原幹線','加寬幹線'],['只看水平','加上上下端點']][i];
  const current=()=>svg(396,218,heading,title(heading)+views[i](variant));
  const note=[
    ['這次 A–B、B–C 各走四格。','三路在 S 分支。長度 6 達 HPWL 下界。'],
    ['欄 2 有三網，D 可以回到最低軌。','欄 3 同時有四網，必須再加一軌。'],
    ['擷取時脈晚到 40 ps，hold 少 15 ps。','擷取提前後 hold 過關，setup 只剩 5 ps。'],
    ['共用幹線掉 10 mV，第二支總共掉 28 mV。','幹線壓降降到 5 mV，兩支都改善。'],
    ['沿用四個區間，欄 2 同時有三條網路。','同欄的上端點必須在下端點之上。A、B、C、D 因此需要四個不同的軌道。']
  ][i][Number(variant)];
  return {
    controls:[{kind:'select',key:'mode',label:'繞線教材例',value:mode,options},
      {key:'variant',label:'比較情境',value:String(Number(variant)),options:states.map((label,i)=>({value:String(i),label}))}],
    views:[{id:'routing-study',label:heading,graphic:current()}],note,
    exports:[{label:'當步 SVG',name:`routing-${mode}-${Number(variant)}.svg`,content:current}]
  };
}
