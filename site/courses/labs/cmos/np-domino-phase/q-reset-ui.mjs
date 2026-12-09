import { runDeck } from "../spice-session.mjs";
import { qDeck, qResult } from "./q-reset-model.mjs";
import { waveformSVG, schematicSVG } from "./q-reset-svg.mjs";
const $=id=>document.getElementById(id), schematic=$('schematic'),wave=$('waveform'),status=$('status'),button=$('replay'),m1=$('m1');
function save(id,name,content,type){
  const a=$(id);
  if(a.href.startsWith('blob:'))URL.revokeObjectURL(a.href);
  a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;
}
schematic.innerHTML=schematicSVG;
async function refresh(){
  const enabled=m1.checked;
  const deckLeft=qDeck(false,enabled),deckRight=qDeck(true,enabled);
  button.disabled=m1.disabled=true;
  $('files').hidden=$('summary').hidden=true;
  status.textContent='正在用 ngspice 重跑兩組接線…';wave.replaceChildren();
  try{
    const left=qResult(await runDeck(deckLeft)),right=qResult(await runDeck(deckRight));
    const svg=waveformSVG(left,right);
    wave.innerHTML=svg;
    const vals=r=>'② '+r.n2.toFixed(3)+' V、③ '+r.n3.toFixed(3)+' V';
    for(const [id,j] of [['before',1],['after',2]])$(id).textContent='無 Q：'+vals(left.points[j])+'；有 Q：'+vals(right.points[j])+'。';
    save('download-figure','q-reset-circuit.svg',schematicSVG,'image/svg+xml');
    save('download-wave','q-reset-wave.svg',svg,'image/svg+xml');
    save('download-left','without-q.cir',deckLeft,'text/plain');
    save('download-right','with-q.cir',deckRight,'text/plain');
    const csv=['time_ns,without_Q_node2_V,without_Q_node3_V,with_Q_node2_V,with_Q_node3_V',...left.points.map((p,i)=>[p.ns,p.n2,p.n3,right.points[i].n2,right.points[i].n3].join(','))].join('\n')+'\n';
    save('download-points','q-reset-samples.csv',csv,'text/csv');
    $('files').hidden=$('summary').hidden=false;
    status.textContent='已重跑兩組。第二輪 M1 '+(enabled?'接通。':'截止。');
  }catch(e){status.textContent='未取得波形：'+e.message;}
  finally{button.disabled=m1.disabled=false;}
}
button.addEventListener('click',refresh);
m1.addEventListener('change',refresh);
refresh();
