'use strict';
(function(){
const sizes=[40,20,10],L=120,sx=x=>22+x*2.17,scaled={40:'粗',20:'中',10:'細'};
function crossings(d){return Array.from({length:L/d},(_,i)=>d*(i+.5));}
function grid(d,on){
const gap=d*2.17,hh=gap,y0=79-hh/2,y1=y0+hh,arr=['<rect x="22" y="28" width="260.4" height="102" fill="#e4ede1"/>'];
// The middle row contains centred half-grains at the two edges of the test line.
for(let r=-5;r<=5;r++){let y=y0+hh*r,bot=y+hh,lo=Math.max(28,y),hi=Math.min(130,bot);if(hi<=lo)continue;if(y>28)arr.push('<path d="M22 '+y.toFixed(2)+'h260.4" stroke="#69816e" stroke-width="1.5"/>');for(let xp=(Math.abs(r)%2?0:d/2);xp<120;xp+=d){let x=sx(xp);if(x<=22.05)continue;arr.push('<path d="M'+x.toFixed(2)+' '+lo.toFixed(2)+'V'+hi.toFixed(2)+'" stroke="#69816e" stroke-width="1.5"/>');}}
arr.push('<path d="M22 79h260.4" stroke="#773e26" stroke-width="2.8"/><path d="M22 72v14m260.4-14v14" stroke="#713d29" stroke-width="2"/>');if(on)for(let x of crossings(d))arr.push('<circle cx="'+sx(x).toFixed(2)+'" cy="79" r="4" stroke="#663c23" stroke-width="1.4" fill="#fff5d6"/>');
arr.push('<g fill="#2f493c" font-size="14"><text x="22" y="20">同長度截線</text><text x="20" y="151">0</text><text x="286" y="151" text-anchor="end">120 μm</text></g>');return arr.join('');}
const fit=d=>35+240/Math.sqrt(d),samples={x:['甲',25,'match','同批單相材料、加工狀態與測試條件相符。尺寸 25 μm，在校準範圍內。','模型給 83 MPa。另以相同條件製作的保留組量得中心值 84 MPa；三次結果為 82、84、86 MPa。預測落在這次實測跨度內，並非每根試片必為 83。'],y:['乙',9,'outside','同批單相材料、狀態與測試條件相符，但平均尺寸為 9 μm。','算式可給 115 MPa，但 9 μm 不在 16–100 μm 的校準區間；這是外推，需補測細晶資料，不能直接宣告實測強度。'],z:['丙',25,'confounded','材料成分相同，尺寸也為 25 μm，但在拉伸前額外冷加工；不同於校準組。','代入 d 仍得到 83 MPa，但它是原狀態模型的參考值，不能據此預測這個冷加工批次的強度。即使它真的更強，也不能把整個差額歸因於晶粒。']};
const hints={match:'不只要看尺寸是否落在區間，還要檢查材料狀態與量測條件。',outside:'外推指尺寸跨出校準範圍；加工狀態不同則是另一個問題。',confounded:'先確認除了尺寸以外是否真的有製程或試驗差異，不要憑空加入變項。'};
function judge(k,v){if(!v)return '先選你會怎麼使用這條式子。';let s=samples[k];return s[2]===v?'判斷正確。'+s[4]:'再看條件。'+hints[v];}
function count(d,v){return v===''?'先數交點，再選一個數。':Number(v)===L/d?'數對了。固定 120 μm 的線穿過 '+(L/d)+' 個內部晶界，兩端只是測線的邊界。':'再從左到右數一次：只記晶界與測線的交點，不把兩端或晶粒片段當作交點。';}
const xval=x=>58+(x-.10)*1320,yval=y=>144-(y-50)*2.15;
function plot(){const a=['<g stroke="#597168" stroke-width="1.4" fill="none"><path d="M48 27v117h224"/></g>','<g fill="#2e483e" font-size="13"><text x="17" y="18">σᵧ（MPa）</text><text x="104" y="190">1 / √d（1/√μm）</text></g>'];for(const x of [.1,.15,.2,.25]){let u=xval(x);a.push('<path d="M'+u+' 144v4" stroke="#536960"/><text x="'+u+'" y="166" text-anchor="middle" font-size="13" fill="#344b3d">'+x.toFixed(2)+'</text>');}for(const y of [60,75,90]){let v=yval(y);a.push('<path d="M44 '+v+'h4" stroke="#536960"/><text x="40" y="'+(v+4)+'" text-anchor="end" font-size="13" fill="#344b3d">'+y+'</text>');}
a.push('<path d="M'+xval(.1)+' '+yval(59)+'L'+xval(.25)+' '+yval(95)+'" stroke="#38624c" stroke-width="2.5"/>');
for(const [d,y]of [[100,59],[16,95]])a.push('<circle cx="'+xval(1/Math.sqrt(d))+'" cy="'+yval(y)+'" r="4.5" fill="#326147"/>');
for(const [d,y]of [[64,64],[36,76],[25,84]]){let u=xval(1/Math.sqrt(d)),v=yval(y);a.push('<path d="M'+u+' '+(v-4.5)+'l4.5 4.5-4.5 4.5-4.5-4.5z" fill="#fff7e8" stroke="#904823" stroke-width="1.8"/>');}return a.join('');}
if(typeof module!=='undefined')module.exports={sizes,L,crossings,grid,fit,samples,judge,count,plot};if(typeof document==='undefined')return;const $=i=>document.getElementById(i);function geom(reset){let d=Number($('measure').value),on=$('dots').checked;$('mesh').innerHTML=grid(d,on);$('mesh-note').textContent='同一條 120 μm 截線；網格由左至右均勻，現為'+scaled[d]+'組。'+(on?'交點已畫成圓圈。':'尚未圈出交點。');if(reset){$('cnt').value='';$('cnt-out').textContent='';}}
$('measure').addEventListener('change',()=>geom(true));$('dots').addEventListener('change',()=>geom(false));$('cnt').addEventListener('change',()=>{$('cnt-out').textContent='';});$('check-count').addEventListener('click',()=>{$('cnt-out').textContent=count(Number($('measure').value),$('cnt').value);});function sample(){let s=samples[$('sample').value];$('sample-card').textContent=s[3];$('decision').value='';$('sample-out').textContent='';}
$('sample').addEventListener('change',sample);$('decision').addEventListener('change',()=>{$('sample-out').textContent='';});$('check-sample').addEventListener('click',()=>{$('sample-out').textContent=judge($('sample').value,$('decision').value);});['mesh-controls','mesh-quiz','model-quiz'].forEach(i=>$(i).hidden=false);geom(true);sample();
})();
