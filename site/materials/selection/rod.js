(()=>{'use strict';
const $=id=>document.getElementById(id);
const note=(id,s)=>{$(id).textContent=s};
const props={steel:{E:200000,rho:7.8,min:56,name:'鋼'},al:{E:70000,rho:2.7,min:160,name:'鋁'}};
const area=k=>Number($(k).value);
const state=(k,A=area(k))=>{const p=props[k];return {A,m:p.rho*A*200/1000,um:1000*1400*200/(p.E*A),kind:A<p.min?'超過上限':A===p.min?'恰好達標':'低於上限，有餘量'}};
const response={neither:'不能只看質量。鋁桿雖然輕，但伸長 40 µm 已比容許值多 15 µm；至少這支要改。',s:'再看鋁桿：它的 40 µm 已越過 25 µm，而鋼桿的 14 µm 未越線。需要加粗的只有鋁。',a:'讀對了。只有鋁超過上限；鋼的 14 µm 比 25 µm 少，若只驗這項，還有改細的空間。',both:'不是兩者都超過。鋼的 14 µm 在虛線左邊；鋁的 40 µm 在右邊，因此只有鋁必須改尺寸。'};
const expectText={closer:'對。鋼可減少用料、鋁要增加用料；最後差多少、哪個較輕，仍得算兩支。',wider:'鋼變細會減少質量，鋁變粗會增加質量。兩端先靠近；實際差多少，再調截面核對。',same:'同樣的伸長限制不會讓質量自動相等。還要分別算需要多少體積、每單位體積有多重。'};
function draw(){for(const k of Object.keys(props)){const t=state(k);$(k+'-face').style.setProperty('--edge',(3.2*Math.sqrt(t.A)).toFixed(3)+'px');note(k+'-read','伸長 '+Number(t.um.toFixed(2))+' µm（'+t.kind+'）｜質量 '+t.m.toFixed(2)+' g');}note('benchmark','');}
function reset(){for(const k of Object.keys(props))$(k).value='100';draw();}
function compare(){const s=state('steel'),a=state('al'),v=[s,a];if(s.A===56&&a.A===160){note('benchmark','兩支都剛好伸長 25 µm。鋼 87.36 g，鋁 86.40 g：這組數值只差 0.96 g，約為鋼桿的 1.1%。');return;}
const fail=v.map((t,i)=>t.A<[56,160][i]?['鋼','鋁'][i]:'').filter(Boolean);
if(fail.length){note('benchmark',fail.join('、')+'超過伸長上限，這組不能拿來比較兩支合格桿的最小質量。先加大未達標桿的截面。');return;}
const slack=v.map((t,i)=>t.A>[56,160][i]?['鋼','鋁'][i]:'').filter(Boolean);
note('benchmark','兩支均未超過上限，但'+slack.join('、')+'還有餘量，可以再做細。請找兩支都剛好 25 µm 的那一組。');}
$('observe-form').hidden=$('expect-form').hidden=false;
$('observe-form').addEventListener('submit',e=>{e.preventDefault();note('obs-msg',response[$('obs').value]||'請先比較兩個讀數。')});
$('obs').addEventListener('change',()=>note('obs-msg',''));
$('expect-form').addEventListener('submit',e=>{e.preventDefault();const v=$('expect').value;if(!v)return;note('expect-msg',expectText[v]);$('desk').hidden=false;reset();$('desk-heading').focus()});
$('expect').addEventListener('change',()=>{$('desk').hidden=true;reset();note('expect-msg','');$('worked').open=false});
for(const k of Object.keys(props))$(k).addEventListener('change',draw);
$('compare').addEventListener('click',compare);$('reset-areas').addEventListener('click',reset);
})();
