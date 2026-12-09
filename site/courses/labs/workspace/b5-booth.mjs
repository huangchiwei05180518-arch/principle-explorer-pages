import {label,svg,wire} from "./svg.mjs";
import {boothTrace} from "./b5-booth-model.mjs";

const presets={
  "signed-4":{a:6,b:10,width:4,label:"0110 × 1010",signed:true},
  "unsigned-6":{a:25,b:39,width:6,label:"011001 × 100111",signed:false},
  "min-4":{a:8,b:14,width:4,label:"1000 × 1110",signed:true},
  "run-6":{a:3,b:30,width:6,label:"000011 × 011110",signed:true},
};
const teal="#087366", gold="#96532e", mid='text-anchor="middle"';
const binary=(word,width)=>word.toString(2).padStart(width,"0");
const asValue=(word,width,signed)=>signed && word>=2**(width-1)?word-2**width:word;
const select=(key,label,value,options)=>({kind:"select",key,label,value:String(value),options});
const options=object=>Object.entries(object).map(([value,label])=>({value,label}));
const plot=(id,label,graphic)=>({id,label,graphic});
const headings=(names,positions)=>names.map((name,i)=>label(positions[i],22,name,mid+' font-weight="700"')).join("");
const outlined=(x,y,w,h,fill,stroke)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`;

export const newBooth=()=>({mode:"booth",preset:"signed-4",radix:"4",encoding:"signed"});
export function updateBooth(state,key,value){
  if(key==="preset"&&Object.hasOwn(presets,value))return {...state,preset:value,encoding:presets[value].signed?"signed":"unsigned"};
  if(key==="radix"&&["2","4"].includes(value))return {...state,radix:value};
  if(key==="encoding"&&["signed","unsigned"].includes(value))return {...state,encoding:value};
  return state;
}
export function readBooth(params){
  const state=["preset","radix","encoding"].reduce((state,key)=>updateBooth(state,key,params.get(key)),newBooth());
  return state;
}
const signedText=value=>value>0?"+"+value:String(value);

function groups(rows,width){
  const positions=[28,117,240,309,374];
  let body=headings(["Group","Bit index","Bits","Digit","Weight"],positions);
  rows.forEach((group,i)=>{
    const y=50+i*25;
    body+=label(positions[0],y,i,mid)+
      label(positions[1],y,group.positions.join(", "),mid)+
      label(positions[3],y,signedText(group.digit),mid)+
      label(positions[4],y,2**group.shift,mid);
    group.bits.forEach((bit,j)=>{
      const x=positions[2]+(j-(group.bits.length-1)/2)*26;
      const extra=group.positions[j]<0||group.positions[j]>=width;
      body+=outlined(x-11,y-16,22,21,extra?"#f7e5d9":"#dceee8",extra?gold:"#9ab2a8")+label(x,y,bit,mid);
    });
  });
  const y=rows.length*25+47;
  body+=wire(`M10 ${y-10}H395`,teal)+label(11,y+12,"Orange: appended or extended bit");
  return svg(405,y+23,"Booth groups, source bit positions and signed digits",body);
}
function generatedRows(rows,resultWidth,product,encoded){
  const positions=[92,231,350];
  let body=headings(["Aligned row","Encoded in "+resultWidth+" bits","Run sum"],positions);
  rows.forEach((row,i)=>{
    const y=49+i*25;
    const expression=signedText(row.multiple)+" × "+(2**row.shift)+" = "+signedText(row.contribution);
    body+=label(positions[0],y,expression,mid)+label(positions[1],y,binary(row.encoded,resultWidth),mid+' font-family="monospace"')+label(positions[2],y,row.accumulated,mid);
  });
  const y=rows.length*25+51;
  body+=wire(`M10 ${y-13}H395`,teal)+label(11,y+10,"Product = "+product)+label(231,y+10,binary(encoded,resultWidth),mid+' font-family="monospace"');
  return svg(405,y+21,"Aligned Booth rows, fixed-width encodings and running sum",body);
}
function paths(rows,stages){
  const cells=Math.max(rows.length,2);
  const serial=[],parallel=[];
  for(let i=0;i<cells;i++){
    const x=90+i*42;
    serial.push(outlined(x-14,40,28,24,"#dceee8",teal)+label(x,57,String(i),mid));
    parallel.push(outlined(x-14,120,28,24,"#dceee8",teal)+label(x,137,String(i),mid));
    if(i>0)serial.push(wire(`M${x-28} 52h12m-5-4 5 4-5 4`,teal));
  }
  let body=label(10,25,"Serial: reuse one accumulator")+serial.join("")+
    label(10,105,"Parallel: generate all rows together")+parallel.join("");
  const center=219;
  const busRight=90+(cells-1)*42+14;
  const tap=Math.min(center,busRight-14);
  body+=wire(`M76 155H${busRight} M${tap} 155v10H${center}v8m-4-5 4 5 4-5`,teal);
  for(let i=0;i<cells;i++)body+=wire(`M${90+i*42} 144v11`,teal);
  const name=stages.length?stages.length+" carry-save stage"+(stages.length===1?"":"s")+" + CPA":"CPA";
  body+=outlined(104,176,229,31,"#f8f7ef","#9ab2a8")+label(center,197,name,mid);
  return svg(405,218,"Illustrative serial and parallel Booth accumulation paths",body);
}
export function boothFrame(state,modeControl){
  const preset=presets[state.preset];
  const signed=state.encoding==="signed";
  const a=asValue(preset.a,preset.width,signed);
  const b=asValue(preset.b,preset.width,signed);
  const result=boothTrace(a,preset.b,preset.width,{signed,radix:Number(state.radix)});
  const {rows,product,resultWidth,encoded,stages}=result;
  const views=[
    plot("booth-groups","位元分組",groups(rows,preset.width)),
    plot("booth-rows","對齊部分積",generatedRows(rows,resultWidth,product,encoded)),
    plot("booth-paths","逐輪與並行",paths(rows,stages))
  ];
  return {
    controls:[
      modeControl,
      select("preset","位元圖樣",state.preset,options(Object.fromEntries(Object.entries(presets).map(([id,p])=>[id,p.label])))),
      select("encoding","位元解讀",state.encoding,options({signed:"二補數",unsigned:"無號"})),
      select("radix","Booth 基數",state.radix,options({2:"Radix-2",4:"Radix-4"})),
    ],
    views,
    readings:[
      {label:"輸入",value:a+" × "+b},
      {label:"乘積",value:String(product)},
      {label:"非零部分積",value:String(rows.filter(row=>row.digit!==0).length)}
    ],
    note:"分組圖的橘格是最低端附加的 0，或最高端延伸的位元。看相鄰群共用的位元，再到部分積圖追每一列乘上哪個權重。",
    exports:[
      ...views.map(view=>({label:"匯出"+view.label+"圖",name:view.id+".svg",content:()=>view.graphic})),
      {label:"下載本例資料",name:"b5-booth-example.json",type:"application/json",content:()=>JSON.stringify({state,a,b,...result},null,2)+"\n"},
    ]
  };
}
