import {mountFootedWorkbench} from './footed-workbench.mjs';
import {runDeck} from '../cmos/spice-session.mjs';
import {plot} from '../cmos/footed-unfooted/figure.mjs';

export async function mountEditableMosEntry(host,params,{
 loadShared=()=>import('./mos-graph-editor.mjs?v=fig847-2'),
 loadCpl=()=>import('./cpl19-model.mjs'),
 loadPass=()=>import('./fig847-pass-presets.mjs'),
 loadFig847=()=>import('./fig847-compare.mjs?v=phase-link-1'),
 loadPhase=()=>import('./fig847-phase.mjs?v=phase-layout-2'),
 footed=mountFootedWorkbench,loadDeck=runDeck,graphPlot=plot,doc=host.ownerDocument,
 download=(name,contents,type)=>{
  const a=doc.createElement('a'),url=URL.createObjectURL(new Blob([contents],{type}));
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 },
}={}){
 if(params.get('example')==='a5-fig847'){
  try{
   if(params.get('mode')==='phase')return await (await loadPhase()).mountFig847Phase(host,params,{download});
   return await (await loadFig847()).mountFig847(host,params,{download});
  }
  catch(e){host.open=true;host.textContent='圖 8.47 未能載入：'+(e.message||e);return null;}
 }
 if(params.get('example')==='mos-graph'){
  try{
   const [{mountMosGraph},cpl]=await Promise.all([loadShared(),loadCpl().catch(()=>null)]);
   const source=params.get('source')||'';
   const extraFixtures=source.startsWith('fig847-pass-')?(await loadPass()).fig847PassPresets(params):
    source.startsWith('fig847-')?(await loadFig847()).fig847Fixtures(params):undefined;
   return mountMosGraph(host,{params,runDeck:loadDeck,download,doc,cplProject:cpl?.cplProject,extraFixtures});
  }catch(e){
   host.open=true;host.textContent='電晶體接線編輯未能載入：'+(e.message||e);
   return null;
  }
 }
 footed(host,{params,runDeck:loadDeck,plot:graphPlot,download});
 const link=doc.createElement('a');
 link.href='?example=mos-graph&source=cpl';link.textContent='用通用 MOS 編輯器改接 CPL';
 const p=doc.createElement('p'), comparison=doc.createElement('a');
 comparison.href='?example=mos-graph&source=footed';comparison.textContent='用通用 MOS 編輯器改接這組動態閘';
 p.append(comparison,' · ',link);host.append(p);
 return null;
}

const host=document.getElementById('editable-mos-compare');
if(host)mountEditableMosEntry(host,new URLSearchParams(location.search));
