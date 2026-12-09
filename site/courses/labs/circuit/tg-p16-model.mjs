const VDD=1.8;
export const modes=Object.freeze(['forward','reverse','off-forward','off-reverse']);
export const network=Object.freeze([
 {id:'MN',type:'n',d:'bp',g:'a',s:'b',bulk:'0'},
 {id:'MP',type:'p',d:'bp',g:'abar',s:'b',bulk:'vdd'},
]);
export function tgDeck(mode){
 if(!modes.includes(mode))throw new RangeError('未知的傳輸閘測試情境');
 const reverse=mode.endsWith('reverse'), enabled=!mode.startsWith('off');
 const drive=reverse?'bp':'b', sense=reverse?'b':'bp';
 return [
  'A5 p5-16 transmission gate, '+mode+', 1.8 V illustrative Level-1 models',
  'VDD vdd 0 '+VDD,
  'VA a 0 '+(enabled?VDD:0),
  'VABAR abar 0 '+(enabled?0:VDD),
  'Vin '+drive+' 0 PULSE(0 1.8 1n 100p 100p 3n 8n)',
  'Rref '+sense+' 0 100k',
  'Cload '+sense+' 0 20f',
  ...network.map(({id,type,d,g,s,bulk})=>`${id} ${d} ${g} ${s} ${bulk} ${type.toUpperCase()} W=${type==='n'?1:2}u L=0.18u`),
  '.model N NMOS (LEVEL=1 VTO=0.45 KP=110u GAMMA=0.4 PHI=0.7 LAMBDA=0.04)',
  '.model P PMOS (LEVEL=1 VTO=-0.45 KP=55u GAMMA=0.4 PHI=0.7 LAMBDA=0.04)',
  '.tran 10p 7n 0 10p',
  '.save v(b) v(bp) v(a) v(abar)',
  '.end',
  '',
 ].join('\n');
}
export function readWave(raw){
 const keys=['time','v(b)','v(bp)','v(a)','v(abar)'];
 const columns=keys.map(key=>raw.data.find(r=>r.name.toLowerCase()===key)?.values);
 if(!columns[0]?.length||columns.some(c=>c?.length!==columns[0].length))throw Error('缺少完整的原始波形');
 return Object.fromEntries(['t','b','bp','a','abar'].map((k,i)=>[k,columns[i]]));
}
export function sampleAt(wave,ns){
 const t=ns*1e-9;
 const j=wave.t.findIndex(x=>x>=t);
 if(j<0)throw new RangeError('取樣超出時間窗');
 const i=Math.max(0,j-1), f=i===j?1:(t-wave.t[i])/(wave.t[j]-wave.t[i]);
 return Object.fromEntries(['b','bp','a','abar'].map(k=>[k,wave[k][i]+f*(wave[k][j]-wave[k][i])]));
}
export function toCsv(wave){
 return 'time_s,B_V,Bprime_V,A_V,Abar_V\n'+Array.from(wave.t,(t,i)=>[t,...['b','bp','a','abar'].map(k=>wave[k][i])].join(',')).join('\n')+'\n';
}
