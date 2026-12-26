export const lengths=[6,10,12,7],pairs=[[84,30],[35,8],[18,54],[45,15],[17,0],[0,0]];
export function div(a,b){if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<0||b<=0)throw RangeError('需要非負被除數與正除數');return {q:Math.floor(a/b),r:a%b};}
export function trial(d){if(!lengths.includes(d))throw RangeError('unknown gauge');const rows=[84,30,24].map(n=>({n,...div(n,d)})),left=rows[0].r===0&&rows[1].r===0,right=rows[1].r===0&&rows[2].r===0;return {rows,left,right,code:left?(right?'both':'before'):(right?'after':'neither')};}
export function start(pair){return {a:pair[0],b:pair[1],history:[]};}
export function status(s){return s.a===0&&s.b===0?'outside':s.b===0?'done':'work';}
export function advance(s,input){
 if(status(s)!=='work')return {s,error:'此組已沒有下一個除法。'};
 const raw=String(input).trim().replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248));
 if(!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw)))return {s,error:'請填一個非負整數餘數，例如 0。'};
 const {q,r}=div(s.a,s.b),n=Number(raw);if(n>=s.b)return {s,error:'餘數必須嚴格小於這次的除數 '+s.b+'；還夠放一整段就不能停。'};
 if(n!==r)return {s,error:'用商乘除數，再加上你填的餘數，沒有回到 '+s.a+'。再試一次。'};
 return {s:{a:s.b,b:r,history:[...s.history,{a:s.a,b:s.b,q,r}]},error:''};
}
const tx=(x,y,t,col='#294c40',size=13,w=600)=>'<text x="'+x+'" y="'+y+'" font-family="system-ui,sans-serif" fill="'+col+'" font-size="'+size+'" font-weight="'+w+'">'+t+'</text>';
export function ribbons(d=null){
 const selected=d!==null;if(selected&&!lengths.includes(d))throw Error('gauge');const scale=2.9,x=42,rows=[84,30,24],ys=[54,112,170];
 const ars=selected?rows.map(n=>n+' 除以 '+d+' 餘 '+(n%d)).join('；'):'三條帶長 84、30、24 公分，各條從同一起點畫，尚未放上量尺。';
 let s='<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+ars+'" viewBox="0 0 326 208"><rect width="326" height="208" rx="10" fill="#f8f7ef"/>';
 rows.forEach((n,i)=>{const y=ys[i],end=x+n*scale,label=['長帶','短帶（保留）','扣掉兩段短帶後'][i];s+=tx(x,y-13,label+' · '+n+' cm')+'<rect x="'+x+'" y="'+y+'" width="'+(n*scale).toFixed(2)+'" height="16" rx="2" fill="#d6e9dd" stroke="#375d4d" stroke-width="1.5"/>';
 if(selected){const {q,r}=div(n,d),last=x+(n-r)*scale;for(let k=1;k<=q;k++){const xx=x+k*d*scale;s+='<line x1="'+xx.toFixed(2)+'" x2="'+xx.toFixed(2)+'" y1="'+y+'" y2="'+(y+16)+'" stroke="#385f50" stroke-width="1.25"/>';}if(r>0)s+='<rect x="'+last.toFixed(2)+'" y="'+y+'" width="'+(r*scale).toFixed(2)+'" height="16" fill="#f2bf7d" stroke="#805222" stroke-width="1.3"/>';s+=tx(x,y+32,q+' 整段，餘 '+r,'#4c5e52',14);}
 });return s+'</svg>';
}
export function partition(){let s='<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="84 公分切成 30、30、24 三段；留下最後一段 24 及另一條 30。" viewBox="0 0 336 103"><rect width="336" height="103" rx="10" fill="#f8f7ef"/>';s+=tx(22,22,'原來的 84 cm',undefined,15);let x=22;for(const [n,fill] of [[30,'#cadfce'],[30,'#cadfce'],[24,'#f0cd96']]){let w=n*3.45;s+='<rect x="'+x+'" y="34" width="'+w+'" height="33" fill="'+fill+'" stroke="#466050" stroke-width="1.7"/>'+tx(x+w/2-11,56,String(n),undefined,15,700);x+=w;}return s+tx(22,91,'兩個完整的 30，加上一段 24。',undefined,13)+'</svg>';}
