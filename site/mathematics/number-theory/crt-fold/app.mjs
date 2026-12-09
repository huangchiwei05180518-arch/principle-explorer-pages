export const slips={sift:{m:8,c:2,note:'18 除以 8 餘 2，四步才回到原餘數。這不是只剩編號 50，而是每隔 72 就有一個。'},clash:{m:8,c:1,note:'前兩張留下的數一定是偶數。除以 8 餘 1 卻要求奇數，所以不只這四個，整列都被排除。'},same:{m:3,c:2,note:'3 整除間距 18，所以餘數永遠和 14 一樣是 2。整列保留，不需放大間距。'}};
export const samples=[14,32,50,68];
export const row=key=>samples.map(x=>({x,rem:x%slips[key].m,keep:x%slips[key].m===slips[key].c}));
export function assess(key,selected){
 const cells=row(key),correct=cells.filter(t=>t.keep).map(t=>String(t.x));
 if(!selected.length)return '先勾選符合的編號；若判斷四個都不符合，請選「都沒有」。';
 if(selected.includes('none')&&selected.length>1)return '「都沒有」和具體編號不能同時成立；請保留你的判斷。';
 const actual=selected.filter(x=>x!=='none'),bad=actual.find(v=>!correct.includes(v)),missing=correct.find(v=>!actual.includes(v));
 if(bad){const t=cells.find(p=>String(p.x)===bad);return '再查 '+t.x+'：除以 '+slips[key].m+' 餘 '+t.rem+'，不是丙要的 '+slips[key].c+'。';}
 if(missing)return '還漏了一個。再算 '+missing+' 除以 '+slips[key].m+' 的餘數。';
 return '';
}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id),checks=[...$('check-slip').querySelectorAll('input')],third=$('third');
 function clear(){ $('feedback').textContent='';$('evidence').hidden=true;$('tiles').replaceChildren();$('why').textContent=''; }
 function reset(){checks.forEach(el=>el.checked=false);clear()}
 third.addEventListener('change',reset);checks.forEach(el=>el.addEventListener('change',clear));
 $('again').addEventListener('click',()=>{reset();checks[0].focus()});
 $('check-slip').addEventListener('submit',e=>{e.preventDefault();clear();const key=third.value,res=assess(key,checks.filter(el=>el.checked).map(el=>el.value));if(res){$('feedback').textContent=res;return}
 $('feedback').textContent='四個候選都核對正確。';for(const t of row(key)){const s=document.createElement('span'),b=document.createElement('b');s.dataset.keep=t.keep;b.textContent=t.x;s.append(b,document.createTextNode('餘 '+t.rem+' · '+(t.keep?'留':'排除')));$('tiles').append(s)}$('why').textContent=slips[key].note;$('evidence').hidden=false;});
 $('paper').hidden=true;$('bench').hidden=false;
}
