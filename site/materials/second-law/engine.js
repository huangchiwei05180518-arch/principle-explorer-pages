(function(root){'use strict';
function evaluate(hot,cold,eta,q=1000){
 if(![hot,cold,eta,q].every(Number.isFinite)||hot<=cold||cold<=0||q<=0||eta<0||eta>1)return {valid:false};
 const limit=1-cold/hot,work=q*eta,rejected=q-work;
 return {valid:true,limit,work,rejected,balance:q-work-rejected,allowed:eta<=limit+1e-12,atLimit:Math.abs(eta-limit)<1e-12};
}
function carnot(hot=600,cold=300,n=1,va=.01,r=2,cv=1.5*8.314){
 const R=8.314,a=R/cv,vb=va*r,vd=va*(hot/cold)**(1/a),vc=vd*r;
 return {va,vb,vc,vd,hot,cold,a,n,QH:n*R*hot*Math.log(r),QC:n*R*cold*Math.log(r),work:n*R*(hot-cold)*Math.log(r),eta:1-cold/hot};
}
if(typeof module!=='undefined'&&module.exports)module.exports={evaluate,carnot};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),h=$('hot'),c=$('cold'),e=$('eta');
if(h&&c&&e){
const state=()=>evaluate(+h.value,+c.value,+e.value/100);
function refresh(reset=false){
 for(const [slider,unit] of [[h,'K'],[c,'K'],[e,'%']]){
  $(slider.id+'-value').textContent=slider.value;
  slider.setAttribute('aria-valuetext',slider.value+' '+unit);
 }
 const eta=+e.value,q=1000,work=q*eta/100,reject=q-work;
 $('work-bar').style.width=eta+'%';$('cold-bar').style.width=(100-eta)+'%';
 $('work-bar').textContent=work+' J 功';$('cold-bar').textContent=reject+' J 排熱';
 $('proposal').textContent=`提案能量帳：吸熱 1,000 J，淨輸出 ${work.toFixed(0)} J，排熱 ${reject.toFixed(0)} J。`;
 $('engine-feedback').textContent=reset?'已重設。先做預測，再按檢查。':'已修改，請重新檢查。';
}
[h,c,e].forEach(el=>el.addEventListener('input',()=>refresh()));
$('inspect').addEventListener('click',()=>{const x=state();if(!x.valid){$('engine-feedback').textContent='這不是本篇的熱機條件：高溫熱庫必須比低溫熱庫熱，且兩者皆高於 0 K。請先調整溫度。';return;}
const head=`第一定律：1,000 − ${x.rejected.toFixed(0)} − ${x.work.toFixed(0)} = 0 J，能量帳平衡。第二定律：相同兩熱庫的上限為 ${(x.limit*100).toFixed(1)}%。`;
$('engine-feedback').textContent=head+(x.allowed?(x.atLimit?'聲稱效率等於可逆上限；只有理想可逆極限可達，並非有限功率實機的保證。':'聲稱效率低於上限，未被這項必要條件否決，但仍未證明實機可建造。'):'聲稱效率超過上限，違反第二定律；即使能量帳平衡，也不可能是符合這些條件的循環熱機。');});
$('reset-engine').addEventListener('click',()=>{h.value=600;c.value=300;e.value=60;refresh(true);});
refresh();$('engine-feedback').textContent='先做預測，再按檢查。';
}
const plot=$('cycle-plot');if(plot){const m=carnot(),R=8.314,x=v=>60+v/.065*510,y=p=>330-p/550000*290;
const curve=(vi,vf,T,adiabat=false)=>Array.from({length:61},(_,i)=>{const v=vi+(vf-vi)*i/60;const p=m.n*R*T/vi*(vi/v)**(adiabat?m.a+1:1);return [x(v),y(p)];});
const paths=[curve(m.va,m.vb,600),curve(m.vb,m.vc,600,true),curve(m.vc,m.vd,300),curve(m.vd,m.va,300,true)];
const d=pts=>pts.map((p,i)=>(i?'L':'M')+p.map(x=>x.toFixed(2)).join(',')).join(' ');
plot.innerHTML='<path d="M60 35 V330 H580" fill="none" stroke="#567269" stroke-width="2"/><text x="20" y="30">P</text><text x="580" y="365">V</text><text x="75" y="365">體積增加 →</text><text x="68" y="35">高壓</text>'+`<path d="${paths.map(d).join(' ').replaceAll(' M',' L')} Z" fill="#e3ede5"/>`;
paths.forEach((pts,i)=>{const colors=['#b34b22','#3e745a','#285c9a','#3e745a'];plot.innerHTML+=`<path d="${d(pts)}" fill="none" stroke="${colors[i]}" stroke-width="4" ${i%2?'stroke-dasharray="8 5"':''}/>`;
const k=30,[px,py]=pts[k],[nx,ny]=pts[k+1],ang=Math.atan2(ny-py,nx-px)*180/Math.PI;plot.innerHTML+=`<path d="M-9,-6 L4,0 L-9,6" fill="none" stroke="${colors[i]}" stroke-width="3" transform="translate(${px},${py}) rotate(${ang})"/>`;});
[[m.va,600,'A',-30,-8],[m.vb,600,'B',8,-9],[m.vc,300,'C',10,8],[m.vd,300,'D',-20,28]].forEach(([v,t,label,dx,dy])=>{const px=x(v),py=y(R*t/v);plot.innerHTML+=`<circle cx="${px}" cy="${py}" r="5" fill="#18352d"/><text x="${px+dx}" y="${py+dy}">${label}</text>`;});plot.innerHTML+='<text x="260" y="150" fill="#b34b22">高溫等溫 600 K</text><text x="300" y="375" fill="#285c9a">低溫等溫 300 K</text><text x="335" y="230" fill="#3e745a">虛線：絕熱</text>';
}
})(typeof globalThis!=='undefined'?globalThis:this);
