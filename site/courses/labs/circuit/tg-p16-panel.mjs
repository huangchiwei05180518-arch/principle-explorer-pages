import {runDeck} from '../cmos/spice-session.mjs';
import {modes,tgDeck,readWave,sampleAt,toCsv} from './tg-p16-model.mjs';
import {topologySvg,waveSvg} from './tg-p16-diagram.mjs';

export function mountTgP16(root,download){
 const el=key=>root.querySelector('[data-tg="'+key+'"]');
 const connections=mode=>mode.endsWith('reverse')?{drive:'B′',sense:'B',key:'b'}:{drive:'B',sense:'B′',key:'bp'};
 let version=0,result=null;
 el('diagram').innerHTML=topologySvg();
 const clear=()=>{
  version++;result=null;
  const {drive,sense}=connections(el('mode').value);
  const on=!el('mode').value.startsWith('off');
  el('wiring').textContent=`A＝${on?'1.8':'0'} V、Ā＝${on?'0':'1.8'} V；${drive} 接脈波，${sense} 接 20 fF 與 100 kΩ 到地。`;
  el('wave').replaceChildren();
  el('files').hidden=true;
  el('status').textContent='請執行目前設定。';
 };
 el('mode').onchange=clear;
 el('settings').onsubmit=async event=>{
  event.preventDefault();clear();
  const token=version,mode=el('mode').value,deck=tgDeck(mode);
  const {sense,key}=connections(mode);
  el('status').textContent='正在運行 ngspice。';
  try{
   const wave=readWave(await runDeck(deck));
   if(token!==version)return;
   result={mode,deck,wave};
   el('status').textContent=`3 ns：${sense}＝${sampleAt(wave,3)[key].toFixed(3)} V（教學模型）。`;
   el('wave').innerHTML=waveSvg(wave);
   el('files').hidden=false;
  }catch(error){
   if(token===version)el('status').textContent='模擬未完成：'+error.message;
  }
 };
 el('topology').onclick=()=>download('a5-tg-topology.svg',topologySvg(),'image/svg+xml');
 el('deck').onclick=()=>{if(result)download('a5-tg-'+result.mode+'.cir',result.deck,'text/plain');};
 el('csv').onclick=()=>{if(result)download('a5-tg-'+result.mode+'.csv',toCsv(result.wave),'text/csv');};
 el('svg').onclick=()=>{if(result)download('a5-tg-'+result.mode+'.svg',waveSvg(result.wave),'image/svg+xml');};
 clear();
 return {open(query){const mode=query?.get('tg');if(modes.includes(mode))el('mode').value=mode;clear();root.open=true;}};
}
