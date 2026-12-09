import {atTime,graphic,nodes} from "./model.mjs";
const start=document.querySelector("#start"), second=document.querySelector("#second"), result=document.querySelector("#result"), diagram=document.querySelector("#diagram"), download=document.querySelector("#export");
function render(){
  const seconds=second.valueAsNumber;
  if(!Number.isSafeInteger(seconds)||seconds<0){result.textContent="請輸入非負整數秒。";diagram.innerHTML=graphic();return;}
  const row=atTime(start.value,seconds);
  result.textContent=`現在是${nodes[row.state].label}；已亮 ${row.elapsed} 秒，再過 ${row.until} 秒換成${nodes[row.next].label}。`;
  diagram.innerHTML=graphic(row.state);
}
start.disabled=second.disabled=false;
start.addEventListener("change",render);
second.addEventListener("input",render);
const svgURL=URL.createObjectURL(new Blob([graphic()],{type:"image/svg+xml"}));
download.href=svgURL;download.hidden=false;
render();
