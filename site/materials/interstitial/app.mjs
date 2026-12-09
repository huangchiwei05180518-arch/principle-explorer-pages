import{geometry,occupancy,edgePairs,conventionalHoles,cubeEdges,sharedEdgeCells}from'./model.mjs';const $=x=>document.getElementById(x);
function project(p,c){const [x,y,z]=p.map((q,i)=>(q-c[i])*280);return[250+.86*x-.5*y,235+.35*x+.60*y-z];}
function render(){const s=geometry($('kind').value),ps=s.neighbors.map(p=>project(p,s.center));let svg='<title>孔周圍的最近鄰幾何</title><desc>藍色編號點是母體原子中心，橘色空心圓是孔位。線是幾何連線，不表示化學鍵。</desc>';
for(const [i,j]of edgePairs(s.neighbors))svg+=`<line x1="${ps[i][0]}" y1="${ps[i][1]}" x2="${ps[j][0]}" y2="${ps[j][1]}" stroke="#91a9a4" stroke-width="2"/>`;
ps.forEach((p,i)=>{svg+=`<line x1="250" y1="235" x2="${p[0]}" y2="${p[1]}" stroke="#c27c2c" stroke-dasharray="6 5"/><circle cx="${p[0]}" cy="${p[1]}" r="15" fill="#226d89"/><text x="${p[0]}" y="${p[1]+6}" text-anchor="middle" fill="white">${i+1}</text>`});
svg+='<circle cx="250" cy="235" r="10" stroke="#b56218" stroke-width="3" fill="#fffaf0"/><text x="265" y="223" fill="#914a12">孔</text>';
for(const [label,v]of [['x',[.18,0,0]],['y',[0,.18,0]],['z',[0,0,.18]]]){const p=project(s.center.map((x,i)=>x+v[i]),s.center);svg+=`<path d="M65 425l${p[0]-250} ${p[1]-235}" stroke="#405e57" stroke-width="2"/><text x="${65+p[0]-250}" y="${425+p[1]-235}" fill="#405e57">${label}</text>`;}
$('geometry').innerHTML=svg;$('coordinates').innerHTML=s.neighbors.map((p,i)=>`<tr><th scope="row">${i+1}</th><td>(${p.join(', ')})</td><td>${s.distances[i].toFixed(4)} a</td></tr>`).join('');
$('geometry-status').textContent=`${s.name}中心 (${s.center.join(', ')})；有 ${s.neighbors.length} 個等距最近鄰。中心距離 d=${s.distances[0].toFixed(4)} a，理想母球 R=${s.hostRadius.toFixed(4)} a，故最大客體球 r/R=${s.ratio.toFixed(4)}。`;
$('sharing').textContent=$('kind').value==='tetra'?'FCC 慣用晶胞：8 個 (¼或¾,¼或¾,¼或¾) 孔全在內部，各屬本胞，8×1=8。':'FCC 慣用晶胞：中心 1 孔全屬本胞；12 個邊中點孔各由4胞共享，1+12×¼=4。';}
function calc(){const n=Number($('host').value),f=Number($('fraction').value)/100,k=$('fill-kind').value,o=occupancy(k,n,f);$('fraction-value').textContent=String(Math.round(f*100))+'%';$('occupancy').textContent=`母體 A：${n} 個；此類孔：${o.holes} 個。平均占據 B：${o.filled.toFixed(2)} 個；平均空孔：${o.empty.toFixed(2)} 個。B/A=${o.guestPerHost.toFixed(3)}，配方可寫 AB${o.guestPerHost.toFixed(3)}。這只是平均計數，不決定 B 在哪些孔，也不保證能形成穩定晶體。`;}
$('kind').onchange=render;for(const id of['host','fraction','fill-kind'])$(id).oninput=calc;render();calc();

const cellProject=p=>[90+235*p[0]+105*p[1],370-75*p[1]-245*p[2]];
function line(a,b,project,stroke,width=2){const p=project(a),q=project(b);return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${stroke}" stroke-width="${width}"/>`;}
function fullCell(){const kind=$('cell-kind').value,holes=conventionalHoles(kind),show=$('show-holes').checked;let svg='<title>FCC 慣用晶胞的完整孔位</title><desc>線框是0到1的立方胞，孔位可開關。四面體8個內部孔；八面體1個中心加12個共享邊中點。</desc>';
for(const[a,b]of cubeEdges())svg+=line(a,b,cellProject,'#738b87');
for(const[label,p]of[['O',[0,0,0]],['x=1',[1,0,0]],['y=1',[0,1,0]],['z=1',[0,0,1]]]){const q=cellProject(p);svg+=`<text x="${q[0]-10}" y="${q[1]+25}" fill="#375a50">${label}</text>`;}
if(show)holes.forEach((h,i)=>{const p=cellProject(h.p),color=h.weight===1?'#b35c12':'#6353a6';svg+=`<circle cx="${p[0]}" cy="${p[1]}" r="11" stroke="${color}" stroke-width="3" fill="#fffaf0"/><text x="${p[0]+12}" y="${p[1]-10}" fill="${color}">${i+1}</text>`;});
$('full-cell').innerHTML=svg;$('cell-status').textContent=show?(kind==='tetra'?'顯示8個內部孔，每孔算1，共8。':'顯示13個位置：橘色中心算1，紫色12個邊中點各算1/4，共4。'):'孔位已隱藏，只顯示慣用晶胞線框。';$('hole-list').innerHTML=holes.map((h,i)=>`<tr><th scope="row">${i+1}</th><td>(${h.p.join(', ')})</td><td>${h.where}</td><td>${h.weight===1?'1':'1/4'}</td></tr>`).join('');}
function sharedEdge(){const pr=p=>[260+100*p[0]+65*p[1],330-40*p[1]-155*p[2]],colors=['#486c9b','#33886d','#a76827','#8b5c8d'];let svg='<title>同一條邊周圍的四個晶胞</title><desc>四個單位立方胞位於x和y正負側，z從0到1；共同邊為x=y=0，其中央孔在z=1/2。</desc>';
sharedEdgeCells.forEach((o,i)=>{for(const[a,b]of cubeEdges(o))svg+=line(a,b,pr,colors[i],1.6);const p=pr([o[0]+.5,o[1]+.5,1]);svg+=`<text x="${p[0]}" y="${p[1]-14}" fill="${colors[i]}">胞 ${i+1}</text>`;});svg+=line([0,0,0],[0,0,1],pr,'#c33864',5);const p=pr([0,0,.5]);svg+=`<circle cx="${p[0]}" cy="${p[1]}" r="10" fill="#fffaf0" stroke="#c33864" stroke-width="3"/><text x="${p[0]+15}" y="${p[1]+5}" fill="#9b2349">共用邊中點</text>`;$('four-cells').innerHTML=svg;}
$('cell-kind').onchange=fullCell;$('show-holes').onchange=fullCell;fullCell();sharedEdge();
