export const parse=x=>{const t=String(x).normalize('NFKC').trim().replace(/^−/,'-');return /^[+-]?\d{1,30}$/.test(t)?BigInt(t):null};
const mod=(x,m)=>(x%m+m)%m;
const period=(v,L)=>v===L?'':v<=0n?'間距要是正整數。':v%L===0n?'這個間距可以再遇到，但會跳過中間的合格值。找最小的共同倍數。':'這個間距不能同時保住所有條件；比較有效模數的最小公倍數。';
export function judge(id,k,raw){const n=parse(raw);if(n===null)return '請填一個可帶正負號的整數，最多 30 位數。';
 if(k==='time'||k==='sample'){if(n<0n)return '這裡要一個非負代表。';const pairs=k==='time'?[[8n,3n],[12n,7n]]:[[6n,2n],[10n,2n],[9n,5n]];
 for(const [m,r] of pairs){if(mod(n,m)!==r)return '你填的數除以 '+m+' 餘 '+mod(n,m)+'；這一欄要餘 '+r+'。';}return '';}
 if(k==='period')return period(n,id==='alarms'?24n:90n);
 if(k==='divisor'){if(n<=1n)return '需要大於 1 的正因數；1 也會整除餘數差。';if(30n%n||9n%n)return '這個數沒能同時整除 30 和 9，不能證明整列衝突。';return '';}
 if(k==='step'){if(mod(n,4n)||mod(n,9n))return '外盤也動了：你的步長模 4 餘 '+mod(n,4n)+'，模 9 餘 '+mod(n,9n)+'；兩者都要是 0。';if(mod(n,7n)!==1n)return '左右兩盤保住了，中盤卻前進 '+mod(n,7n)+' 格，不是 1 格。';return '';}
 if(k==='new'){const triple=[4n,7n,9n].map(m=>mod(n,m));if(String(triple)!=='1,6,7')return '這個編號的讀數是（'+triple.join('，')+'），與 B 批不同。';if(n<0n||n>=252n)return '三欄都對，但還不是 0 至 251 之間的代表；請再取一次餘數。';return '';}
 throw Error('unknown field');}
