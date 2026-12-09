export const stages={
  n:{title:"N⁺ source/drain implant",open:"NMOS",covered:"PMOS",retains:[],
    note:"光阻蓋住左側 PMOS。右側閘極擋住正下方，N⁺ 源汲區沿閘極兩側形成。"},
  p:{title:"P⁺ source/drain implant",open:"PMOS",covered:"NMOS",retains:["N⁺"],
    note:"改用另一張遮罩，保護右側 NMOS。左側形成 P⁺，右側原有的 N⁺ 留在原位。"},
  contacts:{title:"Contacts and metal",open:null,covered:null,retains:["N⁺","P⁺"],
    note:"外側井接點和左側源極接 VDD，基板接點和右側源極接 GND。Y 接兩個內側汲極。"},
};

const paint={n:"#94cbbc",p:"#e5a9a2",well:"#d9e9f4",sub:"#f4e4d1",gate:"#c07b36",oxide:"#a7becd",metal:"#385f8c"};
const ink="#213e3b";
const text=(x,y,value,anchor="start")=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="system-ui,sans-serif" font-size="15" fill="${ink}">${value}</text>`;
const rect=(x,y,w,h,fill,attributes="")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${attributes}/>`;
const line=(d,stroke,width=2)=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"/>`;

export function implantFigure(step){
  const data=stages[step],done=step==="contacts";
  let body=text(17,23,data.title);
  body+=rect(13,150,394,64,paint.sub,'stroke="#90796c"')+
    `<path d="M16 150H206V185Q206 195 195 195H16Z" fill="${paint.well}" stroke="#607f92"/>`;
  for(const [x,w] of [[45,17],[190,42],[356,17]])body+=rect(x,150,w,9,paint.oxide);
  if(done)body+=rect(13,45,394,105,"#eef4f8");
  for(const x of [112,280])body+=rect(x,148,28,3,"#58758c")+rect(x,121,28,27,paint.gate);
  const diffusion=(x,w,kind,label)=>{
    return rect(x,151,w,17,paint[kind],'stroke="#526f69"')+text(x+w/2,165,label,"middle");
  };
  if(step!=="n")body+=diffusion(68,44,"p","P⁺")+diffusion(140,46,"p","P⁺");
  body+=diffusion(236,44,"n","N⁺")+diffusion(308,44,"n","N⁺");
  body+=text(104,189,"N-well","middle")+text(302,201,"P-type substrate","middle");
  if(!done){
    const left=step==="n";
    const maskX=left?13:215,openX=left?294:126;
    body+=rect(maskX,95,192,16,"#ada3c8",'stroke="#6f648a"')+text(maskX+96,89,"Photoresist","middle");
    body+=text(openX,50,"Implant window","middle");
    for(const [x,end] of [[openX-38,145],[openX,117],[openX+38,145]]){
      body+=line(`M${x} 60V${end}m-4-6 4 6 4-6`,"#8b432b");
    }
    body+=text(openX,140,"G","middle");
  }else{
    body+=diffusion(22,21,"n","N⁺")+diffusion(377,21,"p","P⁺");
    const routes=[
      {d:"M32 86H90",ports:[32,90],y:86,label:"VDD",x:61},
      {d:"M163 58H257",ports:[163,257],y:58,label:"Y",x:210},
      {d:"M330 86H387",ports:[330,387],y:86,label:"GND",x:358},
    ];
    for(const route of routes){
      body+=line(route.d,paint.metal,4)+text(route.x,route.y-8,route.label,"middle");
      for(const x of route.ports)body+=line(`M${x} ${route.y}V149`,paint.metal,3)+rect(x-4,145,8,9,"#26394d");
    }
    body+=text(32,185,"Tap","middle")+text(387,185,"Tap","middle");
    body+=text(126,115,"Gate A","middle")+text(294,115,"Gate A","middle");
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 224" role="img" aria-label="${data.title}. Same ideal planar CMOS cross-section.">${body}</svg>`;
}
