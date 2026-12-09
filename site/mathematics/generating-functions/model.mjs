// A row groups solutions by the exact number of long (length 2) pieces. UI range is intentionally small.
export function groups(n){
  if(!Number.isInteger(n)||n<0||n>8) throw new RangeError('目標長度必須是 0 到 8 的整數');
  function words(s,l){if(!s&&!l)return [''];return [...(s?words(s-1,l).map(w=>'S'+w):[]),...(l?words(s,l-1).map(w=>'L'+w):[])];}
  return Array.from({length:Math.floor(n/2)+1},(_,l)=>({l,s:n-2*l,words:words(n-2*l,l)}));
}
export function guessValue(value){const s=String(value).trim();return /^\d{1,5}$/.test(s)?Number(s):null;}
