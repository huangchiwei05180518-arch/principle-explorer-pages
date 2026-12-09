'use strict';
(function(){
const samples=[
{label:'A｜未加熱對照',outcome:'在相同的彎曲配置下，要用較大的力才能留下新彎曲。',note:'原來的長條晶粒內，短線許多且散亂。這是處理前的比較基準。',key:'drawn'},
{label:'B｜熱處理試段',outcome:'與 A 比較，電阻率略降；彎曲反應的變化不明顯。',note:'外圍的長條晶界仍可對應。粒內部分短線減少，部分排列成牆；這個視野沒有辨認出取代舊組織的新晶粒。',key:'recovery'},
{label:'C｜熱處理試段',outcome:'與 A 比較，較小的力便能留下同樣的新彎曲。',note:'同位置比對可見左側新晶粒已取代一部分舊長條組織；右方仍是舊組織。新區的線符較稀疏。',key:'partial'},
{label:'D｜熱處理試段',outcome:'與 A 比較，較小的力便能留下同樣的新彎曲。',note:'示意視野已由新晶粒占滿；和處理前相比，它們已取代所有舊長條區。這只描述選定的截面視野。',key:'field'}];
const answers={unknown:'只憑整段試片的性質，證據不夠',drawn:'截面保留長條舊晶粒，粒內線符密而散亂',recovery:'在舊晶粒裡主要看見回復的證據',partial:'視野內新晶粒和舊組織並存',field:'視野內舊組織已被新晶粒取代'};
const front=[[0,105],[43,124],[90,83],[134,137],[184,126]]; // y, x on local front
function fx(y){let i=1;while(i<front.length-1&&y>front[i][0])i++;const [y0,x0]=front[i-1],[y1,x1]=front[i];return x0+(x1-x0)*(y-y0)/(y1-y0);}
const pts=[];for(let y of [23,69,115,161])for(let x of [30,90,150,210,270])pts.push([x,y]);
const isNew=(k,x,y)=>k===3||(k===2&&x<fx(y));
const count=k=>pts.filter(p=>isNew(k,...p)).length;
const rect='<rect x="0" y="0" width="300" height="184"';
function map(k,grid,neutral=false,id="anneal-new-zone"){
const old='<path d="M0 38L90 46 180 32 300 42M0 93L83 87 200 99 300 86M0 139L110 151 193 135 300 145M170 0L154 36M54 42L70 88M241 94L227 138M101 150L87 184" fill="none" stroke="#6c4b32" stroke-width="2.4"/>';
let s=rect+' fill="#f6e8d2"/>'+old;let marks=[];
if(k===0){for(let i=0;i<84;i++){let x=9+((i*61)%282),y=8+((i*37)%168),dir=i%3-1;marks.push('M'+x+' '+y+'l3 '+(dir*3+2)+' 4 -2');}}
else {for(let wall of [29,80,133,190,237,277])for(let j=0;j<7;j++){let x=wall+(j%4)*1.5,y=11+j*25;marks.push('M'+x+' '+y+'l3 5 -1 3');}}
s+='<path d="'+marks.join(' ')+'" fill="none" stroke="#805439" stroke-width="1.45"/>';
const fresh='M0 0H300V184H0Z',part='M0 0 L'+front.map(([y,x])=>x+' '+y).join(' L')+' L0 184Z';
if(k>=2){const shape=k===3?fresh:part;
s+='<defs><clipPath id="anneal-new-zone"><path d="'+shape+'"/></clipPath></defs><g clip-path="url(#anneal-new-zone)">'+rect+' fill="#dcece6"/><path d="M0 52L51 65 79 27 69 0 M51 65L34 115 0 127 M34 115L93 153 83 184 M93 153L137 117 112 64 51 65 M112 64L139 27 119 0 M79 27L139 27 M139 27L185 53 217 0 M185 53L174 111 137 117 M174 111L221 147 206 184 M221 147L272 123 300 143 M272 123L265 67 300 46 M265 67L225 49 185 53" fill="none" stroke="#2b6057" stroke-width="2.5"/><path d="M14 72l4 1 3 -3M61 127l2 3 3 -1M145 61l2 3 3 -1M251 154l4 1 3 -3" fill="none" stroke="#48645d" stroke-width="1.5"/></g>';
if(k===2)s+='<path d="M'+front.map(([y,x])=>x+' '+y).join(' L')+'" stroke="#294f47" stroke-width="3" fill="none"/>';
}
if(grid&&!neutral){for(let [x,y]of pts){let n=isNew(k,x,y);s+='<circle cx="'+x+'" cy="'+y+'" r="5.5" fill="'+(n?'#133e64':'#fffaf2')+'" stroke="#16354f" stroke-width="2"/>';}}
s+=rect+' fill="none" stroke="#40564b" stroke-width="2"/>';s=s.replaceAll('anneal-new-zone',id);
if(neutral)s=s.replace(/#f6e8d2|#dcece6/g,'#f6f5ef').replace(/#6c4b32|#2b6057|#294f47/g,'#40554e').replace(/#805439|#48645d/g,'#596962').replace(/stroke-width="(?:2\.5|3)"/g,'stroke-width="2.4"');
return s;}
function judge(k,mode,ans){if(!ans)return '先選一個判讀，再按核對。';const wanted=mode==='property'?'unknown':samples[k].key;let explain=mode==='property'?'此時沒有微結構的前後對照；即使知道比較組，性質本身也辨不出新晶粒。':samples[k].note;return (ans===wanted?'有證據支持。':'再檢查一次。')+explain;}
if(typeof module!=='undefined')module.exports={samples,answers,pts,isNew,count,map,judge,fx};if(typeof document==='undefined')return;
let $=id=>document.getElementById(id),current=() => Number($('anneal-sample').value),mode=()=>$('anneal-evidence').value;let pick=$('anneal-judgment'),result=$('anneal-feedback');
const side=$('anneal-side'),grid=$('anneal-points'),drawing=$('anneal-drawing');
const neutralDesc='處理後：左框伸入的兩條斜邊在視野內轉折並與其他邊相接；右框在約四分之一、二分之一、五分之四高度各接到一條近水平邊線。';
let revealed=false;
function clearJudgment(){pick.value='';result.textContent=''}
function display(){
 const k=current(),visible=mode()==='map',isC=visible&&k===2,locked=isC&&!revealed,canCount=visible&&!locked,g=canCount&&grid.checked;
 $('anneal-reference').hidden=!isC;$('anneal-fig').hidden=!visible;
 $('anneal-side-lab').hidden=!isC;$('anneal-overlay').hidden=!canCount;
 $('anneal-decision').hidden=locked;$('anneal-property').textContent=samples[k].outcome;
 $('anneal-map-name').textContent=isC?'試段 C｜處理後，同一視野':'所選試段的縱截面';
 $('anneal-caption').textContent=locked?'橫向是拉線方向。先對照輪廓，不把短折線當成晶界。兩圖都是同位置的教學示意，不是顯微照片。':'橫向為拉線方向。短折線是差排示意，不是逐條量測。已分類圖中，新區用青綠底；若疊測點，實心屬新區、空心屬其他區域。不是實測照片或比例圖。';
 $('anneal-compare').textContent=locked?'還沒有分類。先對照兩圖，找出哪些長邊仍能接得上。':visible?samples[k].note:'目前只有整段試片的反應，未顯示截面比對。';
 $('anneal-desc').textContent=locked?neutralDesc:visible?samples[k].note:'目前沒有截面。';
 drawing.innerHTML=visible?map(k,g,locked):'';
 $('anneal-count').textContent=g?'20 個測點中有 '+count(k)+' 個在新區，這個視野的點分率為 '+count(k)*5+'%。':'';
 $('anneal-explanation').hidden=!isC||locked;
}
function reset(){side.value='';revealed=false;grid.checked=false;$('anneal-side-feedback').textContent='';clearJudgment();display()}
function changeSide(){revealed=false;grid.checked=false;$('anneal-side-feedback').textContent='';clearJudgment();display()}
function confirmSide(){
 if(current()!==2||mode()!=='map')return;
 if(!side.value){$('anneal-side-feedback').textContent='先選一個位置，再和分類圖核對。';side.focus();return}
 revealed=true;clearJudgment();display();
 $('anneal-side-feedback').textContent=side.value==='right'?'你找到了：右側。處理前後在相近高度的長邊仍能對上。':side.value==='left'?'再沿左側的斜邊走一次：它們圍出較短的多邊形。能和處理前長邊接上的在右側。':'兩邊並不相同：左側原先的長條輪廓中斷，右側仍能找到對應的長邊。';
}
$('anneal-sample').addEventListener('change',reset);$('anneal-evidence').addEventListener('change',reset);
side.addEventListener('change',changeSide);$('anneal-check-side').addEventListener('click',confirmSide);
grid.addEventListener('change',()=>{clearJudgment();display()});pick.addEventListener('change',()=>result.textContent='');
$('anneal-submit').addEventListener('click',()=>{if(current()===2&&mode()==='map'&&!revealed)return;result.textContent=judge(current(),mode(),pick.value)});
$('anneal-controls').hidden=false;reset();
})();
