import {modelOf,supported,compoundModelOf} from "./transistor-view.mjs?v=compound-mos-1";
import {inverterLayoutFromBank,topLayout,cutSection} from "./inverter-layout.mjs?v=cmos-layout-2";
import {escape as esc} from "../../../vlsi-test/circuit-editor/schematic.mjs";
const ink="#203c37", background="#f7fbf9", poly="#b54564", metal="#476985", well="#dce7fa", oxide="#ebb151", pd="#9bd2b9", nd="#94c3ed";
const regions=[148,298,448], gates=[223,373], mid='text-anchor="middle"';
const short=s=>s.length>13?s.slice(0,13)+"…":s;
const text=(x,y,s,a='')=>'<text x="'+x+'" y="'+y+'" '+a+'>'+esc(String(s))+'</text>';
const rect=(x,y,w,h,fill,a='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" '+a+'/>';
const line=(d,stroke=metal,w=3,a='')=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" '+a+'/>';
const circ=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="'+metal+'"/>';
const svg=(h,label,b)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 596 '+h+'" role="group" aria-label="'+esc(label)+'" fill="'+ink+'" font-family="system-ui,sans-serif" font-size="15">'+rect(0,0,596,h,background)+b+'</svg>';

export function gateLayout(project,id){
 const n=project.nodes.find(g=>g.id===id);
 if(!n||!supported.has(n.type))throw Error("版圖目前支援接線完整的 NOT、NAND 與 NOR。");
 return primitiveLayoutFromBank(n.type,n.name,modelOf(project,id));
}
export function primitiveLayoutFromBank(kind,title,m){
 if(kind==="NOT")return {kind,...inverterLayoutFromBank(title,m)};
 if(kind!=="NAND"&&kind!=="NOR")throw Error("不是可畫的教學單元。");
 const serial=m.p.parallel?m.n:m.p, parallel=m.p.parallel?m.p:m.n;
 if(serial.side.length!==2||parallel.side.length!==2)throw Error("圖面需要一列串聯與一列並聯。");
 const ordered=serial.side.map(x=>x.g), pool=[...parallel.side];
 // Duplicate inputs are allowed (both pins can be tied to the same source).
 const aligned=ordered.map(g=>{let i=pool.findIndex(d=>d.g===g);if(i<0)throw Error("閘極順序與網表不同。");return pool.splice(i,1)[0];});
 const rails=(row)=>row.side[0].polarity==="P"?"VDD":"0";
 const seriesRow={mode:"串聯",devices:serial.side,sites:[serial.top,serial.between,serial.bottom],contacts:[true,false,true]};
 const supply=rails(parallel);
 // A single central output contact is shared by the two parallel devices.
 const parallelRow={mode:"並聯",devices:aligned,sites:[supply,m.output,supply],contacts:[true,true,true]};
 return {kind,title,alias:m.alias,output:m.output,gates:ordered,p:m.p.parallel?parallelRow:seriesRow,n:m.n.parallel?parallelRow:seriesRow};
}

function labeledCut(k,y,active){
 const tag=k==="p"?"A":"B", type=k==="p"?"PMOS":"NMOS", on=k===active;
 return '<g data-layout-cut="'+k+'" role="button" tabindex="0" aria-pressed="'+on+'" aria-label="看 '+tag+'–'+tag+'′ '+type+' 剖面">'+line('M96 '+y+'H498','transparent',30,'pointer-events="stroke"')+
 line('M96 '+y+'H498',on?"#a95d1e":"#567482",on?2.5:1.6,'stroke-dasharray="5 4" pointer-events="none"')+
 rect(529,y-14,55,28,on?"#fff0d5":"#e6eff0",'rx="4"')+text(556,y+5,tag+'–'+tag+'′',mid+' pointer-events="none"')+'</g>';
}
const deviceData=(r,i)=>'data-device="'+r.devices[i].id+'" data-gate="'+r.devices[i].g+'"';
const label=(m,net)=>net===m.output?short(m.alias(net)):net==="VDD"||net==="0"?m.alias(net):"內部擴散";
function top2(m,active){
 let body=rect(84,43,421,88,well,'rx="6" stroke="#92a8ba" stroke-dasharray="6 4"')+
  text(503,61,"n 井",'text-anchor="end" font-size="12"');
 for(const [k,y] of [["p",99],["n",204]]){
  const r=m[k],out=r.sites.indexOf(m.output),xs=regions[out], yy=k==="p"?y-21:y+23;
  body+=rect(123,y-13,350,26,k==="p"?pd:nd,'rx="3"')+
    text(13,y-6,k==="p"?"PMOS":"NMOS",'font-weight="700"')+text(13,y+13,r.mode,'font-size="13"')+
    line('M'+xs+' '+y+'V'+yy+'H514')+circ(514,yy);
  r.sites.forEach((net,i)=>{
   if(r.contacts[i])body+=rect(regions[i]-5,y-5,10,10,ink,'stroke="white"');
   body+=text(regions[i],k==="p"?y+31:y-24,label(m,net),mid+' font-size="12"');
  });
  body+=labeledCut(k,y,active);
  gates.forEach((x,i)=>{body+=rect(x-6,y-17,12,34,poly,deviceData(r,i)+' pointer-events="none"');});
 }
 body+=line("M514 78V227",metal)+text(519,163,"輸出 "+short(m.alias(m.output)),'font-size="12"');
 gates.forEach((x,i)=>{body+=line("M"+x+" 32V225",poly,6,'pointer-events="none"')+text(x,23,"閘極 "+short(m.alias(m.gates[i])),mid);});
 body+=text(17,270,"黑方塊為接點；同名電源接點接同一電源。井與基板接點省略。",'font-size="12"');
 return svg(281,m.kind+" 俯視版圖；上下兩條切線分別穿過 PMOS 和 NMOS",body);
}
function cut2(m,k){
 const r=m[k],isP=k==="p",doping=isP?"p+":"n+",fill=isP?pd:nd,tag=isP?"A":"B";
 let b=rect(104,81,386,64,"#e6ede8",'stroke="#a2b2a8"')+(isP?rect(104,81,386,44,well,'stroke="#a2b4ca"'):"")+
  rect(104,38,386,43,"#edf1f4")+text(18,89,tag+"–"+tag+"′",'font-weight="700"')+
  text(112,139,"p 型基板",'font-size="13"')+(isP?text(112,120,"n 井",'font-size="13"'):"");
 const intervals=[[123,211],[235,361],[385,473]];
 r.sites.forEach((net,i)=>{
  const [L,H]=intervals[i],x=regions[i];
  b+=rect(L,81,H-L,17,fill)+text((L+H)/2,94,doping,mid+' font-size="11"')+
   text(x,34,label(m,net),mid+' font-size="13"');
  if(r.contacts[i])b+=rect(x-4,48,8,35,metal)+rect(x-11,45,22,5,metal);
 });
 gates.forEach((x,i)=>{b+=rect(x-12,77,24,4,oxide)+rect(x-8,57,16,20,poly,deviceData(r,i))+
  text(x,52,short(m.alias(m.gates[i])),mid+' font-size="12"');});
 b+=text(16,168,r.mode==="串聯"?"中間共用的擴散區不接到金屬，兩顆電晶體要依序通過。":"兩顆電晶體共用中間的輸出接點，任一支導通即可形成路徑。",'font-size="13"');
 return svg(179,tag+'–'+tag+'′ '+(isP?'PMOS':'NMOS')+' 剖面，'+r.mode,'<g data-section="'+k+'">'+b+'</g>');
}
export function gateTop(m,cut){return m.kind==="NOT"?topLayout(m,cut):top2(m,cut);}
export function gateSection(m,cut){return m.kind==="NOT"?cutSection(m,cut):cut2(m,cut);}

export function compoundLayout(project,id){
 const graph=compoundModelOf(project,id),[driver,sink]=graph.models;
 const net=graph.link.net;
 if(driver.output!==net||sink.p.side[0].g!==net||sink.n.side[0].g!==net||sink.p.side[0].d!==graph.stages[1].output||sink.n.side[0].d!==graph.stages[1].output)
  throw Error("兩級的共用節點無法配對。");
 return {...graph,tiles:graph.models.map((m,i)=>primitiveLayoutFromBank(graph.stages[i].kind,'第 '+(i+1)+' 級',m))};
}
function tileSVG(text,x,y,w,h,i,stage){
 return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" data-layout-stage="'+i+'" data-stage-id="'+esc(stage.id)+'">'+text.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')+'</svg>';
}
export function compoundLayoutTop(m,index,side){
 const stages=m.tiles.map((t,i)=>tileSVG(gateTop(t,i===index?side:null),i?636:0,56,i?552:596,i?210:281,i,m.stages[i]));
 const net=esc(m.link.net);
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1188 358" role="group" aria-label="'+esc(m.title+' 兩級教學版圖示意')+'" fill="'+ink+'" font-family="system-ui,sans-serif" font-size="16">'+
 rect(0,0,1188,358,background)+text(20,29,"第 1 級："+m.stages[0].kind,'font-weight="700"')+
 text(651,29,"第 2 級：NOT",'font-weight="700"')+text(966,29,"級間連線 "+m.link.net,'font-weight="700"')+stages.join('')+
 '<title>第一級輸出接到第二級共用閘極；'+net+'。象徵性接點，非製程設計。</title>'+
 line('M514 251H614V44H912V78',metal,4,'data-interstage="'+net+'" data-net="'+net+'"')+
 circ(514,251)+rect(907,73,10,10,metal,'stroke="white" data-interstage-contact="'+net+'"')+
 text(19,349,"藍線為級間金屬；第 2 級上方方塊為示意閘極接點，未檢查製程規則。",'font-size="13"')+'</svg>';
}
export function compoundLayoutSection(m,index,side){
 return gateSection(m.tiles[index],side);
}
