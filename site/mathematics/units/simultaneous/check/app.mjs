import {judge} from './model.mjs';
import {decode,destinations} from '../../../number-theory/review-route.mjs';
const invalidators=new Map();export function invalidateCase(id){invalidators.get(id)?.()}
const cases=[...document.querySelectorAll('.rd-case')],tally=document.getElementById('tally'),scores=new Map();
function update(){tally.textContent='已核對 '+scores.size+'／'+cases.length+' 案，其中 '+[...scores.values()].filter(Boolean).length+' 案的方法與數值證據都成立。';}
for(const sec of cases){const find=s=>sec.querySelector(s),all=s=>[...sec.querySelectorAll(s)],rad=all('input[type=radio]'),fields=all('input[data-field]'),status=find('.notice'),feed=find('.feedback'),ans=find('.solution'),links=all('.solution nav a'),memo=find('textarea');
 const clear=()=>{scores.delete(sec);feed.replaceChildren();feed.hidden=true;status.textContent='';for(const f of fields)f.removeAttribute('aria-invalid');ans.open=false;update()};
 invalidators.set(sec.id,clear);
 for(const r of rad)r.addEventListener('change',clear);for(const f of fields)f.addEventListener('input',clear);
 find('.reset').addEventListener('click',()=>{rad.forEach(r=>r.checked=false);fields.forEach(f=>f.value='');memo.value='';clear();status.textContent='已清除本案；其他案例不變。';rad[0].focus()});
 find('.check').addEventListener('click',()=>{clear();const r=rad.find(r=>r.checked);if(!r){status.textContent='先選一個符合這份任務的方法。';rad[0].focus();return}
 const blank=fields.find(f=>!f.value.trim());if(blank){status.textContent='還缺「'+blank.labels[0].textContent+'」；先試一個值，再一起核對。';blank.focus();return}
 const correct=r.dataset.right==='yes',errors=fields.map(f=>judge(sec.id,f.dataset.field,f.value)),passed=correct&&errors.every(e=>!e);
 const line=(s,a,field='method')=>{const q=document.createElement('p');q.append(s);if(a){const link=a.cloneNode(true),token=sec.id+'.'+field;link.textContent=decode(token).linkLabel;link.setAttribute('href',destinations(token).proof);link.setAttribute('data-review-key',field);q.append(' ',link)}feed.append(q)};
 line((correct?'方法成立。':'方法需要再想。')+r.dataset.why,correct?null:links[0]);
 fields.forEach((f,i)=>{if(errors[i])f.setAttribute('aria-invalid','true');line(f.labels[0].textContent+'：'+(errors[i]||'成立。'),errors[i]?links[1]:null,f.dataset.field)});
 feed.hidden=false;scores.set(sec,passed);update();status.textContent=passed?'方法與所有數值證據都成立。可展開詳解比對自己的理由。':'已核對，下面指出要重算哪一欄。';});
 find('.actions').hidden=false;
}
tally.hidden=false;update();
