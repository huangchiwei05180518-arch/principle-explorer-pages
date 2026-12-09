import {atMos} from './mos-transient.mjs';
import {domino847Project,runDomino847,phases} from './fig847-domino-model.mjs';
import {domino847CircuitSvg,domino847WaveSvg} from './fig847-domino-render.mjs';
const cases=['single','dual'];
const bit=(p,k,f)=>p.get(k)==='1'?1:p.get(k)==='0'?0:f;
const names={single:'單軌 Domino',dual:'雙軌 Domino'};
const plain=v=>(Math.abs(v)<.0005?0:v).toFixed(3);
export function mountFig847Phase(host,params,{download}={}){
 const bits={a:bit(params,'a',1),b:bit(params,'b',0),s:bit(params,'s',1)};
 let type=cases.includes(params.get('topology'))?params.get('topology'):'dual',tab='wave',rev=0,last=null;
 host.innerHTML=`<summary>圖 8.47｜Domino 的預充與評估</summary><div class="fig847-body">
 <p><a data-phase="back">回同輸入比較：靜態 CMOS、偽 NMOS、傳輸閘</a></p>
 <div class="fig847-ops" role="group" aria-label="Domino 多工器輸入">
 <label><input type="checkbox" data-phase="a"> A</label><label><input type="checkbox" data-phase="b"> B</label><label><input type="checkbox" data-phase="s"> S</label>
 <label>電路 <select data-phase="type"><option value="single">單軌 Domino</option><option value="dual">雙軌 Domino</option></select></label>
 <label>主圖 <select data-phase="tab"><option value="wave">模擬波形</option><option value="circuit">原圖接線</option></select></label>
 </div>
 <p class="phase-status" data-phase="status" role="status"></p>
 <div class="phase-layout"><div class="phase-main"><div class="phase-figure" data-phase="figure"></div>
 <div class="fig847-ops"><button data-phase="svg" type="button" disabled>下載目前 SVG</button><button data-phase="json" type="button" disabled>下載本次接線 JSON</button><button data-phase="cir" type="button" disabled>下載本次 SPICE</button></div>
 </div><div class="phase-readings"><div data-phase="samples"></div>
 <p>等待：φ 已升高，但資料還沒送入。此時輸出低，不是選到了 0。Q 是反相前的節點，Y 是反相後的輸出。</p></div></div>
 </div>`;
 const $=k=>host.querySelector('[data-phase="'+k+'"]');
 const save=(name,value,media)=>download?.('fig847-'+type+'-'+name,value,media);
 function figure(){
  if(!last){$('figure').innerHTML='';return;}
  $('figure').innerHTML=tab==='wave'?last.wave:last.circuit;
 }
 function table(p,r){
  const probes=type==='dual'?[['ql','Qₗ'],['qh','Qₕ'],['yl','Yₗ'],['yh','Yₕ']]:[['q','Q'],['y','Y']];
  const rows=[['預充',phases.precharge,r.samples.precharge],['等待資料',1.10,atMos(r.raw,1.10)],['評估',phases.evaluate,r.samples.evaluate],['重新預充',phases.reset,r.samples.reset]];
  $('samples').innerHTML=`<table><caption>由本次模擬讀值（V）</caption><thead><tr><th scope="col">階段</th><th scope="col">ns</th><th scope="col">φ</th>${probes.map(([,label])=>`<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${rows.map(([name,ns,v])=>`<tr><th scope="row">${name}</th><td>${ns.toFixed(2)}</td><td>${plain(v['v(phi)'])}</td>${probes.map(([n])=>`<td>${plain(v['v('+n+')'])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 }
 async function run(){
  const token=++rev,p=domino847Project(type,bits.a,bits.b,bits.s);
  last=null;figure();$('samples').innerHTML='';
  for(const k of ['svg','json','cir'])$(k).disabled=true;
  $('back').href='?'+new URLSearchParams({example:'a5-fig847',...bits});
  $('status').textContent='正在模擬'+names[type]+'…';
  try{
   const r=await runDomino847(p);
   if(token!==rev)return;
   last={p,r,circuit:domino847CircuitSvg(p),wave:domino847WaveSvg(p,r)};
   figure();table(p,r);
   for(const k of ['svg','json','cir'])$(k).disabled=false;
   $('status').textContent=(bits.s?'S＝1，選 A。':'S＝0，選 B。')+'資料在 φ 升高後送入。';
  }catch(e){if(token===rev)$('status').textContent='模擬未完成：'+(e.message||e);}
 }
 for(const k of ['a','b','s']){$(k).checked=Boolean(bits[k]);$(k).onchange=()=>{bits[k]=Number($(k).checked);return run();};}
 $('type').value=type;$('type').onchange=()=>{if(cases.includes($('type').value)){type=$('type').value;return run();}};
 $('tab').value=tab;$('tab').onchange=()=>{if(['wave','circuit'].includes($('tab').value)){tab=$('tab').value;figure();}};
 $('svg').onclick=()=>{if(last)save(tab+'.svg',last[tab],'image/svg+xml');};
 $('json').onclick=()=>{if(last)save('project.json',JSON.stringify(last.p,null,2)+'\n','application/json');};
 $('cir').onclick=()=>{if(last)save('simulation.cir',last.r.deck,'text/plain');};
 host.open=true;return run();
}
