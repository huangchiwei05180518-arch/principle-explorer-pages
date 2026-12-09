'use strict';
(()=>{
const SQ=Math.sqrt(3),D=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(v=>v.map(x=>x/SQ));
const G=[15,135,255].map(x=>[Math.cos(x*Math.PI/180),Math.sin(x*Math.PI/180),0]);
function project(v,t){const rad=t*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);return [v[0],c*v[1]-s*v[2],s*v[1]+c*v[2]]}
function sample(which,area){const rho=which==='in'?1.4e-5:1e-2;return {rho,R:rho*0.010/(area*1e-6)}}
if(typeof module!=='undefined'&&module.exports)module.exports={D,G,project,sample};
if(typeof document==='undefined')return;
const q=id=>document.getElementById(id),txt=(x,y,w,attrs='')=>'<text x="'+x+'" y="'+y+'" '+attrs+'>'+w+'</text>';
function geometry(){
 const diamond=q('structure').value==='diamond',t=+q('tilt').value,vs=diamond?D:G,projected=vs.map((v,i)=>({n:i+1,v:project(v,t)}));q('tilt-v').value=t+'°';q('tilt').setAttribute('aria-valuetext',t+' 度');
 let html='<title>由目前方向看中心碳的最近鄰</title>';
 const pts=projected.map(p=>({n:p.n,x:180+85*p.v[0],y:107-85*p.v[1],z:p.v[2]})).sort((a,b)=>a.z-b.z);
 for(const p of pts){let back=p.z < -1e-8,front=p.z>1e-8;html+='<path d="M180 107L'+p.x+' '+p.y+'" stroke="'+(back?'#8c6b54':front?'#245646':'#46806a')+'" stroke-width="'+(front?4:2)+'" '+(back?'stroke-dasharray="6 3"':'')+' fill="none"/>';}
 html+='<circle cx="180" cy="107" r="9" fill="#183d33"/>';let offset=false;for(const p of pts){const paired=pts.find(other=>other.n!==p.n&&Math.hypot(other.x-p.x,other.y-p.y)<25);let lx=p.x,ly=p.y;if(paired){offset=true;lx=p.x+35;ly=p.y+(p.y<paired.y?-15:p.y>paired.y?15:p.z>paired.z?-15:15);html+='<circle cx="'+p.x+'" cy="'+p.y+'" r="4" fill="#396651"/><path d="M'+p.x+' '+p.y+'L'+lx+' '+ly+'" stroke="#86988d" stroke-width="1"/>';}html+='<circle cx="'+lx+'" cy="'+ly+'" r="11" stroke="#3e6b55" fill="#f2f6eb"/>'+txt(lx,ly+5,p.n,'text-anchor="middle" font-size="15" fill="#274b40"');}
 q('geometry-chart').innerHTML=html;q('geometry-result').textContent=(diamond?'鑽石：四個不共平面的鄰居，任兩鍵的空間角約 109.47°。':'石墨：三個同層鄰居，任兩鍵的空間角都是 120°。')+'目前傾斜 '+t+'°，紙面角不一定等於空間角。'+(offset?' 1、2 號投影接近或重疊，兩個編號用細引線移開標示，不表示兩顆碳碰在一起。':'')+(t===0&&diamond?'此俯視中四個鍵端在正方形四角，但它們不在同一平面。':'');
}
function transport(){const inward=q('direction').value==='in';let g='<title>石墨各層的側視及量測的主方向</title>';for(const y of [41,62,83,104]){g+='<path d="M67 '+y+'H204" fill="none" stroke="#648270" stroke-width="3"/>';for(const x of [75,99,123,147,171,195])g+='<circle cx="'+x+'" cy="'+y+'" r="3.8" fill="#355e4c"/>'}
 g+='<path d="'+(inward?'M72 126H195m-9-5 9 5-9 5':'M228 40V105m-5-9 5 9 5-9')+'" stroke="#954b24" stroke-width="3" fill="none"/>'+txt(inward?210:240,inward?131:79,inward?'沿層面':'垂直層面','font-size="16" fill="#744321"');q('transport-chart').innerHTML=g;q('prediction').value='';clearResult();
}
function verify(){const dir=q('direction').value,ar=+q('area').value,pred=q('prediction').value,m=sample(dir,ar),r=m.R<1?(ar===2?'0.070':'0.14'):String(Math.round(m.R));q('r-feedback').textContent=pred?(Math.abs(parseFloat(pred)-m.R)<1e-8?'正確。':'再檢查方向的 ρ 與截面單位。')+(dir==='in'?'沿層面：ρ≈1.4×10⁻⁵':'垂直層面：ρ≈10⁻²')+' Ω·m，A='+ar+'×10⁻⁶ m²；R=ρ×0.010/A≈'+r+' Ω。'+(ar===2?'截面加倍，電阻減半，材料的 ρ 不變。':'尺寸相同才能直接比較方向造成的電阻差。'):'請選一個預測值，再驗算。'}
function clearResult(){
 q('r-feedback').textContent='';
 q('retry-r').hidden=true;
}
q('structure').addEventListener('change',geometry);
q('tilt').addEventListener('input',geometry);
q('direction').addEventListener('change',transport);
q('area').addEventListener('change',transport);
q('prediction').addEventListener('change',clearResult);
q('transport-answer').addEventListener('submit',event=>{
 event.preventDefault();
 verify();
 q('retry-r').hidden=false;
});
q('transport-answer').addEventListener('reset',()=>{
 clearResult();
 q('prediction').focus();
});
geometry();
transport();
q('geometry-lab').hidden=false;
q('transport-lab').hidden=false;
})();
