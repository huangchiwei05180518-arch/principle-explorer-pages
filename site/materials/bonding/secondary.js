(()=>{'use strict';
const min=2**(1/6),places={zero:1,inner:1.05,min,outer:1.5,far:2};
const state=k=>{const r=places[k],a=r**(-6);return {r,u:4*(a*a-a),force:k==='min'?'none':r<min?'repel':'attract'}};
const sx=r=>39+(r-.94)*275/(2.22-.94),sy=u=>83-48*u;
function curve(){const line=[];for(let i=0;i<=256;i++){const r=.96+1.26*i/256,a=r**(-6),u=4*(a*a-a);line.push((i?'L':'M')+sx(r).toFixed(2)+' '+sy(u).toFixed(2))}return line.join(' ')}
const poses={aim:{x:178,angle:0,dash:true,msg:'靠近而對準：外圈的 H 位於兩個 O 之間。兩個分子共有四條 O–H 實線；虛線不是第五條共價鍵。'},turn:{x:178,angle:-72,dash:false,msg:'同樣的氧氧距離，指定的氫轉向上方，不再對準右氧。圖中移除這條指定接觸的虛線；四條分子內實線仍在。'},apart:{x:294,angle:0,dash:false,msg:'方向未變，右邊的 O 和自己的兩個 H 一起移遠，原來的分子間聯繫減弱。兩個 H₂O 內仍共四條實線。'}};
const feedback=(k,g)=>{if(!g)return '先選淨力方向，再核對。';const z=state(k);return (z.force===g?'判斷正確。':'再看圓圈兩側。')+({repel:'此處往右能量降低，淨力傾向把兩中心推遠；不由能量的正負判斷。',none:'圓圈在谷底。任一小位移都使能量上升，此刻吸引與排斥抵消。',attract:'此處若往左，能量降低，因此淨力吸引，傾向縮短兩中心距離。'}[z.force]);};
if(typeof module!=='undefined'&&module.exports)module.exports={state,min,places,sx,sy,curve,poses,feedback};if(typeof document==='undefined')return;
const el=id=>document.getElementById(id),pose=el('pose'),space=el('spacing'),guess=el('prediction');
function drawWater(){const s=poses[pose.value];el('donor').setAttribute('transform','translate(62 77) rotate('+s.angle+')');el('donor').querySelectorAll('text').forEach(t=>{let x=Number(t.getAttribute('x')||0),y=Number(t.getAttribute('y'))-5;t.setAttribute('transform','rotate('+(-s.angle)+' '+x+' '+y+')')});el('acceptor').setAttribute('transform','translate('+s.x+' 77)');el('wat-dash').style.display=s.dash?'':'none';el('water-read').textContent=s.msg;}
function drawEnergy(){const z=state(space.value);el('lj-marker').setAttribute('cx',sx(z.r));el('lj-marker').setAttribute('cy',sy(z.u));el('lj-read').textContent='r/σ='+z.r.toFixed(3)+(space.value==='min'?'（精確取谷底）':'')+'，U/ε='+z.u.toFixed(3).replace('-','−')+'。';guess.value='';el('force-feedback').textContent='';}
pose.addEventListener('change',drawWater);space.addEventListener('change',drawEnergy);guess.addEventListener('change',()=>el('force-feedback').textContent='');el('test-force').addEventListener('click',()=>{el('force-feedback').textContent=feedback(space.value,guess.value)});el('lj-line').setAttribute('d',curve());drawWater();drawEnergy();el('water-lab').hidden=false;el('lj-lab').hidden=false;
})();
