import {transistorRows} from "./model.mjs";
const ink="#29483f",bg="#fffdf7";
const t=(x,y,s,style="")=>'<text x="'+x+'" y="'+y+'" '+style+'>'+s+'</text>';
const p=(d,k,style="")=>'<path d="'+d+'" data-net="'+k+'" fill="none" '+style+'/>';
const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="3.3" fill="'+ink+'"/>';
const gnd=(x,y)=>p("M"+x+" "+y+"v8m-11 0h22m-18 5h14m-11 5h8","0");
const centered='text-anchor="middle"';
const svg=(w,h,title,body)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+title+'" font-family="system-ui,sans-serif" font-size="18" fill="'+ink+'"><rect width="'+w+'" height="'+h+'" fill="'+bg+'"/>'+body+'</svg>';
export function circuit(symbols){
 const part=(key,i)=>{
  const s=i?"b":"a",by=new Map(transistorRows(key).map(r=>[r[0],r]));
  const q=(n,x,y,mirror=false)=>{
   const r=by.get(n+s),type=r[5]==="PDEV"?"p":"n";
   return '<g data-mos="'+r[0]+'" data-d="'+r[1]+'" data-g="'+r[2]+'" data-s="'+r[3]+'">'+
   symbols.transistor({type,id:r[0],x,y,mirror})+'</g>';
  };
  const feedback=i?135:105;
  return '<g class="schem" transform="translate('+(i*449)+' 0)" data-variant="'+key+'">'+
   t(222,25,i?"(b) 串接限制管與短通道回授管":"(a) 長通道回授保持器",centered+' font-weight="700"')+
   t(176,48,"VDD",centered)+p("M117 56H225M117 56V89","vdd")+dot(117,56)+
   q("MPre",117,105)+p("M117 121V201","x")+p("M25 105H65M33 105V323H79","phi")+dot(33,105)+t(13,110,"φ")+
   q("MData",117,249)+p("M117 201V233","x")+p("M117 265V307","tail")+p("M52 249H79","a")+t(36,254,"A")+
   q("MFoot",117,323)+p("M117 339V350","0")+gnd(117,350)+
   p("M117 201H284","x")+dot(117,201)+t(171,193,"X")+
   '<circle cx="291" cy="201" r="7" fill="'+bg+'" stroke="'+ink+'" stroke-width="2.3"/>'+
   p("M298 169V233L365 201Z","inv")+t(322,207,"H")+
   p("M365 201H416M380 201V"+feedback+"H277","y")+dot(380,201)+t(420,207,"Y")+
   (i?q("MLimit",225,55+20,true)+q("MKeep",225,105+30,true)+p("M225 56V59","vdd")+
      p("M225 91V119","k")+t(207,115,"K")+p("M277 75H302V82","0")+gnd(302,82)+
      p("M225 151V201","x")+dot(225,201)+
      t(183,73,"L−Lmin","text-anchor=\"end\" font-size=\"14\"")+t(211,163,"Lmin","text-anchor=\"end\" font-size=\"14\"")
     :q("MKeep",225,105,true)+p("M225 56V89","vdd")+p("M225 121V201","x")+dot(225,201)+t(212,135,"L","text-anchor=\"end\" font-size=\"15\""))+
   t(222,390,i?"Y 只驅動下方的 Wmin × Lmin 閘極":"Y 驅動 Wmin × L 的閘極",centered+' font-size="15"')+'</g>';
 };
 const css='<style>.schem path,.gate-bubble{stroke:'+ink+';stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}.mos-device path{fill:none}.gate-bubble{fill:'+bg+'}</style>';
 return svg(898,408,"Fig. 8.34：同一動態閘分別採長通道保持器和串接保持器；串接版下方由 Y 控制，上方長通道 PMOS 閘接地。",css+part("single",0)+p("M449 16V390","divider",'stroke="#ceddd4"')+part("series",1));
}
export function plot(r,focus="single"){
 const values=r.data.slice(0,6), names=["φ","A","X(a)","Y(a)","X(b)","Y(b)"];
 const color=["#2e5c83","#8f5922","#245748","#245748","#93396b","#93396b"],x=n=>76+n*96,y=(i,v)=>68+i*43-v*13;
 const grids=[0,1,2,3,4,5,6].map(n=>p("M"+x(n)+" 30V294","guide",'stroke="#e1e6df"')+t(x(n),315,n,centered)).join("");
 const plots=values.map((v,i)=>t(15,y(i,.85),names[i],'font-weight="700" fill="'+color[i]+'"')+
  p("M76 "+y(i,0)+"H652","axis",'stroke="#aabeb2"')+
  p(Array.from(r.time,(n,j)=>(j?"L":"M")+x(n*1e9).toFixed(2)+" "+y(i,v[j]).toFixed(2)).join(""),names[i],
   'stroke="'+color[i]+'" stroke-width="'+((focus==="series"?i>=4:i===2||i===3)?2.8:1.9)+'"')).join("");
 const dots=[r.samples[1],r.samples[3],r.samples[5]].map(s=>p("M"+x(s.ns)+" 33V291","sample",'stroke="#957d65" stroke-dasharray="4 3"')+
  s.v.slice(0,6).map((v,i)=>'<circle cx="'+x(s.ns)+'" cy="'+y(i,v)+'" r="3" fill="'+color[i]+'"/>').join("")).join("");
 return svg(685,350,"相同時脈及資料；兩種保持器的 X、Y 波形與保持、評估、預充取樣。",t(13,20,"同一 φ 與 A：兩組 X、Y",'font-size="18" font-weight="700"')+
  t(668,20,"各列 0–1.8 V",'font-size="13" text-anchor="end"')+grids+plots+dots+t(678,332,"ns",'text-anchor="end"')+
  t(14,338,"● 1.8 ns 保持　● 4.5 ns 評估　● 5.8 ns 再預充",'font-size="14"'));
}
