// Units are whole seconds. Program data are small; reader-entered witnesses are exact BigInts.
export const presets=[
 {m:4,a:1,n:5,b:3},{m:4,a:1,n:6,b:3},{m:4,a:1,n:6,b:2},
 {m:6,a:2,n:3,b:2},{m:6,a:0,n:4,b:0},{m:8,a:0,n:12,b:1}
];
export const mod=(a,m)=>((a%m)+m)%m;
export function solve({m,a,n,b}){
 if(![m,n,a,b].every(Number.isSafeInteger)||m<2||n<2||m>100||n>100||Math.abs(a)>1e6||Math.abs(b)>1e6)throw RangeError('small integer model');
 let g=m,h=n,s=1,t=0;
 while(h){const q=Math.floor(g/h);[g,h]=[h,g-q*h];[s,t]=[t,s-q*t];}
 const period=(m/g)*n,delta=b-a;
 return {g,period,r:delta%g===0?mod(a+m*s*(delta/g),period):null};
}
export function nat(text){let s=String(text).normalize('NFKC').trim();return /^\+?\d{1,30}$/.test(s)?BigInt(s):null;}
export function judge(c,mode,time,gap,divisor){
 const {r,period}=solve(c),m=BigInt(c.m),n=BigInt(c.n),a=BigInt(c.a),b=BigInt(c.b);
 if(!['yes','no'].includes(mode))return 'mode';
 if(mode==='no'){const d=nat(divisor);if(d===null||d<=1n)return 'badfactor';if(m%d||n%d)return 'notcommon';if((b-a)%d===0n)return 'noclash';return 'pass-no';}
 const x=nat(time),p=nat(gap);if(x===null)return 'badtime';const goodA=(x-a)%m===0n,goodB=(x-b)%n===0n;
 if(!goodA||!goodB)return goodA?'only-a':goodB?'only-b':'neither';
 if(p===null||p===0n)return 'badperiod';if(p%m||p%n)return 'notperiod';if(p!==BigInt(period))return 'notleast';
 return r!==null?'pass-yes':'neither';
}
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function windowData(c,start){return Array.from({length:8},(_,i)=>{const t=start+i;return {t,A:mod(t-c.a,c.m)===0,B:mod(t-c.b,c.n)===0};});}
export function timeline(c,start=0){
 const data=windowData(c,start);const list=(tag)=>data.filter(d=>d[tag]).map(d=>d.t).join('、')||'無';const caption='第 '+start+' 至 '+(start+7)+' 秒。甲閃：'+list('A')+'；乙閃：'+list('B')+'。';
 const txt=(x,y,s,size=15)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" fill="#193f38" font-family="system-ui,sans-serif">'+s+'</text>';
 const nodes=data.map(({t,A,B},i)=>{const x=65+i*36;return '<g data-t="'+t+'"><line x1="'+x+'" x2="'+x+'" y1="30" y2="102" stroke="#cad6ce"/>'+txt(x,23,String(t))+(A?'<circle data-lamp="A" cx="'+x+'" cy="52" r="7.5" fill="#346e60" stroke="#194c3d" stroke-width="1.8"/>':'<path d="M'+(x-4)+' 52h8" stroke="#657b70"/>')+(B?'<rect data-lamp="B" x="'+(x-6.5)+'" y="80.5" width="13" height="13" rx="1" fill="#edbd67" stroke="#755521" stroke-width="1.8"/>':'<path d="M'+(x-4)+' 87h8" stroke="#657b70"/>')+'</g>';}).join('');
 return {caption,svg:'<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(caption)+'" viewBox="0 0 345 113"><rect x="1" y="1" width="343" height="111" rx="8" fill="#f1f5ed" stroke="#c0cfc2"/>'+txt(24,23,'秒',14)+txt(24,57,'甲',16)+txt(24,92,'乙',16)+nodes+'</svg>'};
}
