"use strict";
const result=document.querySelector('#origin-result');
document.querySelector('#compare').addEventListener('click',()=>{try{const x=compareOrigins(document.querySelector('#left').value,document.querySelector('#right').value);result.textContent=`${x.same?'同來源':'不同來源'}：${x.left} ／ ${x.right}`;}catch(e){result.textContent='請填寫完整 http/https 網址；本工具不發出請求。';}});
document.querySelector('#run').addEventListener('click',()=>{const s=scenarios[document.querySelector('#scenario').value];const list=document.querySelector('#trace');list.replaceChildren();for(const text of s.steps){const li=document.createElement('li');li.textContent=text;list.append(li);}document.querySelector('#outcome').textContent=s.result;});
