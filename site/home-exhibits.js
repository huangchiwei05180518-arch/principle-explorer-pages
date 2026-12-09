(()=>{'use strict';
const reasons={
 'flash-8':'第 8 秒只有乙閃。再找一欄，兩列都標了「閃」。',
 'flash-9':'第 9 秒只有甲閃。再比較同一欄的兩列。',
 'flash-13':'答對了。第 13 秒兩列都閃。甲從第 1 秒起經過 3 個四秒週期，乙從第 3 秒起經過 2 個五秒週期。',
 'hit-1':'答對了。位置 0 的 8 和目標不同，位置 1 是向右遇到的第一個 4。',
 'hit-2':'位置 2 的值也是 4。從左往右走，會更早在位置 1 遇到 4。'
};
for(const form of document.querySelectorAll('.home-quiz')){
 const result=form.querySelector('[role="status"]'),retry=form.querySelector('[type="reset"]');
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const choice=form.querySelector('input:checked');
  if(!choice)return;
  result.textContent=reasons[choice.id];
  retry.hidden=false;
 });
 form.addEventListener('change',()=>{result.textContent='';retry.hidden=true;});
 form.addEventListener('reset',()=>{
  result.textContent='';
  retry.hidden=true;
  form.querySelector('input').focus();
 });
}
const svg=document.getElementById('home-line-diagram'),result=document.getElementById('home-line-result');if(!svg||!result)return;
const NS='http://www.w3.org/2000/svg';
const node=(tag,attrs,text)=>{const el=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);if(text)el.textContent=text;return el;};
function render(shift){svg.querySelectorAll('.home-generated').forEach(el=>el.remove());const g=node('g',{class:'home-generated'});svg.append(g);
const guide=!!svg.closest('[data-guide="cover"]');
for(const [y,label]of [[20,guide?'上列：固定參考':'原排列'],[103,guide?(shift?'下列：右移 0.20 nm':'下列：維持原位'):(shift?'右移 0.20 nm 後':'原位比較')]])g.append(node('text',{x:10,y,fill:'#193f39','font-size':14},label));
for(let i=0;i<6;i++){const x=30+i*56;g.append(node('line',{x1:x,x2:x,y1:29,y2:145,stroke:'#a4b8af','stroke-dasharray':'3 4'}));
for(const [y,index]of [[48,i],[131,i-shift]]){const a=((index%2)+2)%2===0;g.append(node('circle',{cx:x,cy:y,r:14,fill:a?'#17685f':'#f1bc77',stroke:a?'#0e5149':'#82531e','stroke-width':1.5}),node('text',{x,y:y+5,'text-anchor':'middle','font-size':15,'font-weight':700,fill:a?'#fff':'#402a0f'},a?'A':'B'));}
g.append(node('text',{x,y:173,'text-anchor':'middle','font-size':12,fill:'#536a5f'},(i*.2).toFixed(2)));}
g.append(node('text',{x:170,y:196,'text-anchor':'middle','font-size':14,fill:'#536a5f'},'共用水平位置 x（nm）'));
const message=shift?'右移 0.20 nm：位置重合，但每個位置的 A、B 都交換了。原子種類不同，完整結構不重合。':'兩排目前相同。按「右移 0.20 nm」，觀察同一條虛線上的種類。';result.textContent=message;svg.querySelector('desc').textContent=message+' 上排 A、B 交替；下排'+(shift?'B、A':'A、B')+'交替。共同水平座標 x，以 nm 表示。';
for(const button of document.querySelectorAll('[data-home-shift]'))button.setAttribute('aria-pressed',String(Number(button.dataset.homeShift)===shift));}
for(const button of document.querySelectorAll('[data-home-shift]'))button.addEventListener('click',()=>render(Number(button.dataset.homeShift)));
render(0);
})();
