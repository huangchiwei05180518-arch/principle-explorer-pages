import{neighbors,cell,area,lattice,fccVectors,det3,probe,tracePoint}from'./model.mjs';
const $=id=>document.getElementById(id);let step=0;
const xy=p=>[260+135*p[0],260-135*p[1]],pt=p=>xy(p).join(',');
function render(){const kind=$('lattice').value,ns=neighbors(kind),n=ns.length;step=Math.min(step,n);const poly=cell(kind,step),v=ns[Math.max(0,step-1)],m=v.map(x=>x/2),t=[-v[1],v[0]];
let svg='<title>二維晶格的垂直平分線構造</title><desc>綠色是至目前步驟仍保留的區域；橘線是本次加入的垂直平分線。菱形 P 是固定的待測位置，圓形 R 是本次比較的格點，M 是中點。坐標以最近鄰距離為一單位。</desc><path d="M30 260H490 M260 490V30" stroke="#81948d"/>';
for(const k of [-1,1])svg+=`<text x="${260+135*k}" y="280">${k}</text><text x="268" y="${260-135*k}">${k}</text>`;
svg+='<text x="485" y="248">x</text><text x="270" y="27">y</text>';
svg+=`<polygon points="${poly.map(pt).join(' ')}" fill="#9dd4bc" fill-opacity=".65" stroke="#17685f" stroke-width="3"/>`;
for(const p of lattice(kind))svg+=`<circle cx="${xy(p)[0]}" cy="${xy(p)[1]}" r="${Math.hypot(...p)<.01?7:4}" fill="${Math.hypot(...p)<.01?'#17685f':'#405455'}"/>`;
if(step){svg+=`<line x1="260" y1="260" x2="${xy(v)[0]}" y2="${xy(v)[1]}" stroke="#b15b15" stroke-width="3"/><line x1="${xy(m.map((x,i)=>x-2*t[i]))[0]}" y1="${xy(m.map((x,i)=>x-2*t[i]))[1]}" x2="${xy(m.map((x,i)=>x+2*t[i]))[0]}" y2="${xy(m.map((x,i)=>x+2*t[i]))[1]}" stroke="#b15b15" stroke-dasharray="7 5" stroke-width="3"/>`;}
if(step){const rp=xy(v),mp=xy(m);svg+=`<circle cx="${rp[0]}" cy="${rp[1]}" r="8" fill="#b15b15"/><circle cx="${mp[0]}" cy="${mp[1]}" r="6" fill="#6d45a3"/><text x="${rp[0]+12}" y="${rp[1]-14}" class="ws-label">R</text><text x="${mp[0]-14}" y="${mp[1]+27}" class="ws-label">M</text>`;}svg+='<text x="271" y="250" class="ws-label">O</text>';const [px,py]=xy(probe);svg+=`<path d="M${px} ${py-8} l8 8 -8 8 -8 -8Z" class="ws-probe"/><text x="${px+12}" y="${py+24}" class="ws-label">P</text>`;$('ws').innerHTML=svg;
const fmt=x=>Math.abs(x)<1e-9?'0':Number(x.toFixed(3)).toString().replace('-','−');
const boundary=kind==='square'?['x ≤ ½','y ≤ ½','x ≥ −½','y ≥ −½']:['x ≤ ½','x/2 + √3·y/2 ≤ ½','−x/2 + √3·y/2 ≤ ½','x ≥ −½','−x/2 − √3·y/2 ≤ ½','x/2 − √3·y/2 ≤ ½'];
$('state').textContent=step?`第 ${step} / ${n} 步：保留 ${boundary[step-1]}。`:'第 0 / '+n+' 步：觀察 O 與 P。外框只是繪圖範圍。';
if(step===n)$('state').textContent+=`完成：${kind==='square'?'正方形':'正六邊形'}，面積 ${area(poly).toFixed(6)}。`;
const check=tracePoint(probe,ns,step), first=check.firstExcluded;
const local=check.current==='origin'?'P 較靠近 O，通過這次比較':check.current==='neighbor'?'P 較靠近 R，不通過這次比較':'P 到兩點等距，落在這條邊界上';
const total=first===null?(step<n?'目前暫留，還有別的格點要比。':'通過所有限制，在 O 的胞內或邊界上。'):first===step?'從這一步起排除。':`第 ${first} 步已排除 P，仍在區域外。`;
$('probe-state').textContent=step?`${local}；${total}`:'還不能判定。加入右鄰的平分線後，P 會留下嗎？';
$('probe-math').textContent=step?`本次鄰點 R≈(${fmt(v[0])}, ${fmt(v[1])})；中點 M≈(${fmt(m[0])}, ${fmt(m[1])})。P 到 O 的距離平方 PO²≈${fmt(check.origin2)}，到 R 的距離平方 PR²≈${fmt(check.neighbor2)}。`:'還沒有選到鄰點。PO²=0.25²+0.75²=0.625；下一步再比較 PR²，不必開根號。';
$('prev').disabled=step===0;$('next').disabled=step===n;
}
$('next').onclick=()=>{step++;render()};$('prev').onclick=()=>{step--;render()};$('reset').onclick=()=>{step=0;render()};$('lattice').onchange=()=>{step=0;render()};
function volume(){const a=Number($('edge').value);$('edge-value').textContent=a.toFixed(2);$('vol').textContent=`慣用晶胞：${(a**3).toFixed(6)} nm³；原始胞：${Math.abs(det3(fccVectors(a))).toFixed(6)} nm³。兩者體積比始終為 4，並非只在某個尺寸成立。`;}
$('edge').oninput=volume;render();volume();
$('ws-paper').hidden=true;$('ws-live').hidden=false;
