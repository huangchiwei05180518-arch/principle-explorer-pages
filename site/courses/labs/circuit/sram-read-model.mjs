import {makeDeck} from '../cmos/b4/sram-model.mjs';
import {build8T} from '../cmos/b8/deck.mjs';
import {runDeck} from '../cmos/spice-session.mjs';

export function readDecks(bit, selected, load) {
  if (![0,1].includes(bit) || typeof selected !== 'boolean' || !Number.isInteger(load) || load<1 || load>200) throw Error('請選擇有效的位元、讀取狀態與 1–200 fF 整數負載。');
  const six=makeDeck({id:'8T comparison',width:1},'read',400);
  const eight=build8T(bit,selected);
  const target=/^Crbl rbl 0 20f$/gm;
  if (eight.match(target)?.length!==1) throw Error('找不到唯一的 8T RBL 負載元件。');
  return {six,eight:eight.replace(target,`Crbl rbl 0 ${load}f`)};
}
export function readTrace(raw, bit, probes) {
  const cols=Object.fromEntries(raw.data.map(x=>[x.name.toLowerCase(),x.values]));
  const time=cols.time.map(t=>t*1e12);
  const signals=Object.fromEntries(probes.map(n=>[n,cols['v('+n+')']]));
  if (time.length<100 || time.at(-1)<1999.99 || Object.values(signals).some(x=>x?.length!==time.length||x.some(v=>!Number.isFinite(v)))) throw Error('波形不完整。');
  const peak=Math.max(...signals.q.map(v=>Math.abs(v-1.8*bit)));
  const q=signals.q.at(-1),qb=signals.qb.at(-1);
  return {time,signals,peak,retained:bit?q>=1.62&&qb<=.18:q<=.18&&qb>=1.62};
}
export function valueAt(trace,name,t){
  const i=trace.time.findIndex(x=>x>=t);
  if(i===0&&trace.time[0]===t)return trace.signals[name][0];
  if(i<1)throw Error('取樣時間超出波形。');
  const v=trace.signals[name], x=trace.time;
  return v[i-1]+(v[i]-v[i-1])*(t-x[i-1])/(x[i]-x[i-1]);
}
export async function compareRead(bit, selected, load){
  const decks=readDecks(bit,selected,load);
  const six=readTrace(await runDeck(decks.six),0,['bl','blb','q','qb','wl']);
  const eight=readTrace(await runDeck(decks.eight),bit,['rbl','q','qb','rwl']);
  return {decks,six,eight};
}
