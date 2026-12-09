import {decode,destinations} from './review-route.mjs';
const token=new URLSearchParams(location.search).get('returnCase'),d=decode(token);
if(d&&location.pathname===d.path&&location.hash==='#'+d.section){
 const h=document.getElementById(d.section)?.querySelector('h2');if(h){
  const link=document.createElement('a');link.className='crt-review-back';link.href=destinations(token).back;link.textContent='← 回到第 '+d.n+' 案：重算'+d.label;
  const n=document.createElement('p');n.className='crt-review-context';n.append(link);h.after(n);
 }
}
