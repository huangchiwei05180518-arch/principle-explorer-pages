const label = (x,y,value,kind="") => `<text class="${kind}" x="${x}" y="${y}" text-anchor="middle">${value}</text>`;
const wire = (d,kind="") => `<path class="wire ${kind}" d="${d}"/>`;
const dot = (x,y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#34534b"/>`;
const ground = (x,y) => wire(`M${x} ${y}v10m-13 0h26m-9 6h18m-5 6h8`);
const supply = (x,y) => wire(`M${x} ${y}v-10m-13 0h26`)+label(x,y-17,"VDD");
const device = (deck,key) => deck.get(key);

function circuit(width,height,title,key,body) {
  return `<svg class="wired-experiment" data-circuit="${key}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}">${body}</svg>` +
    '<p class="hint">實心圓是接點。交叉處沒有實心圓時，導線各自通過。PMOS 基體接 VDD，NMOS 基體接 GND。</p>';
}

function mos(deck,key,x,y,mirror=false,labelDistance=32) {
  const data=device(deck,key);
  const type=(data[4]==="PDEV"||data[4]==="P")?"p":"n";
  const offset=window.CmosSchematic.gateOffset(type);
  return window.CmosSchematic.transistor({type,id:key,x,y,mirror})+
    wire(`M${x} ${y-16}v-12 M${x} ${y+16}v12`)+
    label(x+(mirror?-1:1)*labelDistance,y-5,key,"part")+
    label(x+(mirror?-1:1)*labelDistance,y+15,dimension(data.find(t=>t.startsWith("W="))?.slice(2)),"part")+
    wire(`M${x+(mirror?offset:-offset)} ${y}h${mirror?12:-12}`);
}
function dimension(value) {
  if(/^\d+(\.\d+)?u$/.test(value||"")) return Number(value.slice(0,-1)).toFixed(2).replace(/\.?0+$/,"")+" µm";
  if(/^\d+(\.\d+)?f$/.test(value||"")) return Number(value.slice(0,-1)).toFixed(2).replace(/\.?0+$/,"")+" fF";
  return "";
}

function cap(deck,key,x,top,bottom,side=1) {
  const mid=(top+bottom)/2;
  return wire(`M${x} ${top}V${mid-5}m-10 0h20 M${x-10} ${mid+5}h20m-10 0V${bottom}`)+
    (side ? label(x+side*37,mid+5,dimension(device(deck,key)[2]),"part") : "");
}

function inverter(deck,p,n,x,y,inlet) {
  return mos(deck,p,x,y-53)+mos(deck,n,x,y+53)+
    supply(x,y-81)+ground(x,y+81)+wire(`M${x} ${y-25}v50 M${x-64} ${y-53}v106 M${x-50} ${y+53}h-14 M${inlet} ${y}H${x-64}`)+dot(x-64,y);
}

function sizing(deck) {
  const componentLabel=(key,x)=>label(x,492,key,"part")+label(x,514,dimension(device(deck,key)[2]),"part");
  const body =
    inverter(deck,"M1","M2",132,170,72)+label(54,176,"A")+
    wire("M132 170H245V108H264 M245 170V260H315")+dot(132,170)+dot(245,170)+label(194,160,"P")+
    mos(deck,"M3",328,108,false,23)+mos(deck,"M4",442,108,true,23)+mos(deck,"M5",365,260)+mos(deck,"M6",365,339)+
    supply(328,80)+supply(442,80)+wire("M506 108h15v-28")+supply(521,80)+
    wire("M328 136v47h114v-47 M365 183v49 M365 288v23")+ground(365,367)+
    wire("M315 339H287V317")+supply(287,317)+
    wire("M365 183H530V170H565")+dot(365,183)+dot(530,183)+label(485,171,"Q")+
    inverter(deck,"M7","M8",629,170,565)+wire("M629 170H724")+dot(629,170)+label(725,158,"Y")+
    wire("M188 170V378H94 M94 378H228")+dot(188,170)+
    cap(deck,"Cpath",94,378,453,0)+cap(deck,"Coffpath",157,378,453,0)+cap(deck,"Cpar1",228,378,453,0)+
    ground(94,453)+ground(157,453)+ground(228,453)+dot(157,378)+
    componentLabel("Cpath",94)+componentLabel("Coffpath",157)+componentLabel("Cpar1",228)+
    wire("M530 183V378H480 M480 378H560")+cap(deck,"Cnext",480,378,453,0)+cap(deck,"Cpar2",560,378,453,0)+
    ground(480,453)+ground(560,453)+componentLabel("Cnext",480)+componentLabel("Cpar2",560)+
    wire("M698 170V378H642 M642 378H722")+dot(698,170)+cap(deck,"Cpar3",642,378,453,0)+cap(deck,"Cout",722,378,453,0)+
    ground(642,453)+ground(722,453)+componentLabel("Cpar3",642)+componentLabel("Cout",722);
  // M5 is NMOS with its gate lead starting 50 units left, M3 is PMOS at 64.
  return circuit(780,533,"分支閘尺寸完整接線圖，含分支等效電容和負載","sizing",body);
}

function sharing(deck) {
  const keeper=deck.has("Mkeep");
  const bPulsed=device(deck,"Vb")[2].startsWith("PWL(");
  const body=
    mos(deck,"Mpre",239,114)+mos(deck,"Mupper",239,228)+mos(deck,"Mlower",239,328)+mos(deck,"Mfoot",239,417)+
    supply(239,86)+ground(239,445)+wire("M239 142v58 M239 256v44 M239 356v33")+
    wire("M175 114h-86v303h100","clock")+label(89,100,"CLK","clock-label")+
    wire("M189 228h-49")+label(129,234,"A")+wire("M189 328h-34")+label(125,334,bPulsed?"B":"B = 0")+
    wire("M239 176H633V245H648 M239 277H326V315")+dot(239,176)+dot(239,277)+
    label(276,165,"D")+label(268,270,"X")+label(258,374,"F","part")+
    cap(deck,"Cdyn",424,176,244)+dot(424,176)+ground(424,244)+
    cap(deck,"Cinternal",326,315,394,-1)+ground(326,394)+
    wire("M326 277H438V321")+dot(326,277)+mos(deck,"Mreset",438,349,true)+
    wire("M488 349h36","clock")+label(584,355,"RST = ¬CLK","clock-label")+ground(438,377)+
    inverter(deck,"Mbufp","Mbufn",712,245,648)+wire("M712 245H782V340")+
    dot(712,245)+label(790,231,"O")+cap(deck,"Cout",782,340,415,-1)+ground(782,415)+
    (keeper?mos(deck,"Mkeep",535,95,true)+supply(535,67)+wire("M535 123v53 M599 95H782V245","feedback")+dot(535,176)+dot(782,245)+label(682,81,"Keeper feedback","clock-label"):"");
  return circuit(842,485,keeper?"含 keeper 的電荷分享完整接線圖":"無 keeper 的電荷分享完整接線圖",keeper?"sharing-keeper":"sharing-floating",body);
}

function dominoFig927(deck) {
  const col=(x,bus,n,capX,node,gate)=>mos(deck,"Mpre"+n,x,112)+mos(deck,"Meval"+n,x,245)+mos(deck,"Mfoot"+n,x,340)+
    supply(x,84)+ground(x,368)+wire("M"+x+" 140V217M"+x+" 273V312")+
    wire("M"+bus+" 48V340H"+(x-50)+" M"+bus+" 112H"+(x-64),"clock")+dot(bus,112)+dot(bus,48)+
    dot(x,190)+wire("M"+x+" 190H"+capX)+cap(deck,"Cd"+n,capX,190,286)+ground(capX,286)+
    dot(capX,190)+label(x+25,177,node)+wire(gate);
  const body=wire("M37 48H381","clock")+label(36,36,"φ","clock-label")+
    col(164,63,1,233,"X","M86 245H114")+label(90,234,"A = 1")+
    col(495,381,2,570,"Y","M318 245H445")+label(466,222,"N1","part")+
    wire("M233 190H318V245","feedback")+wire("M570 190H613");
  return circuit(630,413,"圖 9.27：兩級動態閘直接相接。共用 φ；A 固定高，X 直接控制第二級 N1，Y 為動態輸出。","domino-fig927-fixed",body);
}
export function fig927SchematicSvg(source) {
  const html=wiredExperiment(source);
  return html.split("</svg>")[0].replace("<svg ","<svg xmlns=\"http://www.w3.org/2000/svg\" ").replace(
    '">','"><style>.wire,.channel,.gate-plate,.gate-bubble{fill:none;stroke:#34534b;stroke-width:2.3;stroke-linejoin:round}.gate-bubble{fill:#fffdf7}.clock{stroke:#315780}.feedback{stroke:#875727} text{font:18px system-ui;fill:#233e38}.part{font-size:14px}.clock-label{font-weight:700}</style><rect width="630" height="413" fill="#fffdf7"/>'
  )+"</svg>";
}

function dominoFig928(deck){
  const col=(xx,bus,n,top,bot,pre,buf)=>{
    return mos(deck,"Mpre"+n,xx,108)+supply(xx,80)+
     mos(deck,top,xx,228)+mos(deck,bot,xx,302)+mos(deck,"Mfoot"+n,xx,376)+ground(xx,404)+
     wire("M"+xx+" 136V200M"+xx+" 256V274M"+xx+" 330V348")+
     wire("M"+bus+" 47V376H"+(xx-50)+"M"+bus+" 108H"+(xx-64),"clock")+dot(bus,47)+dot(bus,108)+
     wire("M"+xx+" 168H"+(buf-64))+dot(xx,168)+label(xx+26,158,pre)+
     inverter(deck,"Mbuf"+n+"p","Mbuf"+n+"n",buf,168,buf-64)+dot(buf,168);
  };
  const c=device(deck,"Vc")[2]==="0"?0:1;
  const body=wire("M25 47H430","clock")+label(28,34,"φ","clock-label")+
    col(144,50,1,"Ma","Mb","W",320)+col(580,430,2,"Mx","Mc","Y",769)+
    wire("M73 228H94M73 302H94M510 302H530")+label(73,219,"A")+
    label(73,291,"B")+label(483,294,"C = "+c)+
    wire("M320 168H395V228H530","feedback")+label(356,156,"X")+wire("M769 168H851")+label(838,156,"Z")+
    label(430,455,"有效評估時： X = A·B； Z = X·C","clock-label");
  return circuit(880,480,"圖 9.28：兩級 Domino NAND 與靜態反相器，W、X、Y、Z，各級共用 φ。","domino-fig928",body);
}
export function fig928SchematicSvg(source){
  return wiredExperiment(source).split("</svg>")[0].replace("<svg ","<svg xmlns=\"http://www.w3.org/2000/svg\" ").replace(
    '">','"><style>.wire,.channel,.gate-plate,.gate-bubble{fill:none;stroke:#34534b;stroke-width:2.3;stroke-linejoin:round}.gate-bubble{fill:#fffdf7}.clock{stroke:#315780}.feedback{stroke:#875727} text{font:18px system-ui;fill:#233e38}.part{font-size:14px}.clock-label{font-weight:700}</style><rect width="880" height="480" fill="#fffdf7"/>'
  )+"</svg>";
}

function domino(deck) {
  const buffered=device(deck,"Meval2")[1]==="o1";
  const idle=device(deck,"Va")[2]==="0";
  const column=(x,i,gx,clockBus,capX)=>{
    const y=203;
    return mos(deck,"Mpre"+i,x,112)+mos(deck,"Meval"+i,x,257)+mos(deck,"Mfoot"+i,x,352)+
      supply(x,84)+ground(x,380)+wire(`M${x} 140v89 M${x} 285v39`)+
      wire(`M${clockBus} 38V352H${x-50} M${clockBus} 112H${x-64}`,"clock")+dot(clockBus,112)+dot(clockBus,38)+
      dot(x,y)+label(x+18,y-12,"D"+i)+label(x+18,309,"F"+i,"part")+
      wire(`M${gx} 257H${x-50} M${x} ${y}H${capX}`)+cap(deck,"Cd"+i,capX,y,307)+ground(capX,307);
  };
  const body=wire("M46 38H520","clock")+label(44,27,"CLK","clock-label")+
    column(173,1,107,74,243)+column(647,2,583,520,714)+
    label(103,240,idle?"A = 0":"A")+wire("M173 203H308")+dot(243,203)+
    inverter(deck,"Mbuf1p","Mbuf1n",372,203,308)+wire("M372 203H439V324")+dot(372,203)+label(429,188,"O1")+
    cap(deck,"Co1",439,324,397,-1)+ground(439,397)+
    wire("M647 203H779")+dot(714,203)+inverter(deck,"Mbuf2p","Mbuf2n",843,203,779)+
    wire("M843 203H914V324")+dot(843,203)+label(909,188,"O2")+
    cap(deck,"Co2",914,324,397,-1)+ground(914,397)+
    (buffered ? wire("M439 203H492V257H583","feedback")+dot(439,203) :
      wire("M284 203V162H492V257H583","feedback")+dot(284,203))+
    label(417,76,buffered?"O1 → Stage 2":"D1 → Stage 2","clock-label");
  return circuit(970,425,buffered?"有級間反相器的兩級 Domino 完整接線圖":"D1 直接驅動第二級的完整接線圖",buffered?(idle?"domino-idle":"domino-buffered"):"domino-direct",body);
}

function deadlinePath(deck, spacing) {
  const y=126, stages=[130,280,430,580,730];
  const body=stages.map((x,i)=>{
    const inlet=i===0?39:stages[i-1], branch=x+52;
    return inverter(deck,"MP"+i,"MN"+i,x,y,inlet)+
      wire(`M${x} ${y}H${branch}`)+dot(x,y)+dot(branch,y)+
      cap(deck,"C"+i,branch,y,223,0)+ground(branch,223)+
      label(branch,254,dimension(device(deck,"C"+i)[2]),"part")+
      label(x+16,y-12,i===4?"Y":"N"+(i+1),"part");
  }).join("");
  return circuit(831,286,"五級反相器與各級負載的完整接線","dvfs",body+
    label(29,y+6,"A")+wire("M782 126h21")+
    label(416,270,"VDD = "+Number(device(deck,"Vdd")[2]).toFixed(1)+" V · "+spacing+" ps","part"));
}

function levelShift(deck) {
  const amplitude=Number(device(deck,"VA")[7]);
  const body=mos(deck,"MPL",200,85,true)+mos(deck,"MPR",465,85)+
    mos(deck,"MNL",200,240,true)+mos(deck,"MNR",465,240)+
    wire("M200 57V45H465V57 M315 45V31h35 M200 113V212 M465 113V212")+
    label(333,23,"VDDH")+dot(315,45)+
    wire("M264 85H277V132H382q6 -10 12 0H465 M401 85H388V124 M388 130V173H200")+
    dot(465,132)+dot(200,173)+
    wire("M250 240h29V298H618V166H648 M415 240h-29 M200 173H109 M465 132H560")+
    label(296,246,"A")+label(369,246,"AB")+label(125,163,"X")+label(538,123,"Y")+
    cap(deck,"CX",109,173,270,0)+cap(deck,"CY",560,132,270,0)+
    ground(200,268)+ground(465,268)+ground(109,270)+ground(560,270)+
    label(105,254,"20 fF","part")+label(564,254,"20 fF","part")+
    inverter(deck,"MPD","MND",742,166,648)+dot(742,166)+
    wire("M742 166H819")+label(819,155,"D")+cap(deck,"CD",819,166,270,0)+
    ground(819,270)+label(818,254,"20 fF","part")+
    label(315,322,"Level shifter · "+amplitude.toFixed(amplitude===1?1:2)+" V input")+label(748,322,"Direct inverter");
  return circuit(862,328,"交叉耦合位準轉換器與直連高壓反相器，對照 X、Y、D","level-shifter",body);
}

export function wiredExperiment(source) {
  const parts = new Map(source.split("\n").slice(1).map(line=>{
    const [key,...values]=line.trim().split(/\s+/);
    return [key,values];
  }));
  if (source.startsWith("Five inverter path at ")) return deadlinePath(parts, Number(source.split("\n",1)[0].match(/and (\d+) ps/)[1]));
  if (source.startsWith("Low-to-high level shifter ")) return levelShift(parts);
  if (source.startsWith("Branched logical effort design:")) return sizing(parts);
  if (source.startsWith("Dynamic node charge sharing,")) return sharing(parts);
  if (source.startsWith("Two dynamic stages: Fig. 9.27 fixed-A")) return dominoFig927(parts);
  if (source.startsWith("Two dynamic stages: Fig. 9.28")) return dominoFig928(parts);
  if (source.startsWith("Two dynamic stages:")) return domino(parts);
  return null;
}
