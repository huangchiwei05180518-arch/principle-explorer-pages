export const controlLine='VD D 0 PWL(0 0 4n 0 4.08n 1.8 6n 1.8)';
export const channels=['A','B','C','D','X1','OUT'];
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const line=(d,color='#25474b',sw=2)=>'<path d="'+d+'" stroke="'+color+'" fill="none" stroke-width="'+sw+'" stroke-linejoin="round"/>';
const text=(x,y,t,align='start',sz=13)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-size="'+sz+'" fill="#203940">'+esc(t)+'</text>';
const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="#25474b"/>';
const whole=(w,h,title,body)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" font-family="system-ui,sans-serif"><title>'+esc(title)+'</title><rect x="1" y="1" width="'+(w-2)+'" height="'+(h-2)+'" rx="12" fill="#f7fbfa" stroke="#cbd9d7"/>'+body+'</svg>';
function parts(deck,k){
 const s=deck.split(/\r?\n/).find(x=>x.startsWith(k+' '));
 if(!s)throw Error('缺少 '+k);
 return s.trim().split(/\s+/);
}
const gnd=(x,y)=>line('M'+(x-10)+' '+y+'h20m-17 4h14m-11 4h8');
export function renderTopology(deck){
 const pm=['A','B','C','D'].map(k=>parts(deck,'MP'+k)), nm=['D','C','B','A'].map(k=>parts(deck,'MN'+k)), caps=['CL','C1','C2','C3'].map(k=>parts(deck,k));
 const nodes=['OUT','X1','X2','X3','0'];
 const rail=parts(deck,'VDD');
 if(rail[1]!=='VDD'||rail[2]!=='0'||!pm.every((p,i)=>p[1]==='OUT'&&p[2]===channels[i]&&p[3]==='VDD'&&p[4]==='VDD'&&p[5]==='PDEV')||
 !nm.every((n,i)=>n[1]===nodes[i]&&n[2]===channels[3-i]&&n[3]===nodes[i+1]&&n[4]==='0'&&n[5]==='NDEV')||
 !caps.every((c,i)=>c[1]===nodes[i]&&c[2]==='0'&&/^\d+(?:\.\d+)?f$/.test(c[3])))throw Error('網表與圖的接線或模型不符');
 const ns=[106,178,250,322,394], trunk=128, capx=252;
 let shape=text(16,22,'VDD = '+rail[3]+' V')+line('M32 38H264M32 106H264');
 for(let i=0;i<4;i++){const x=52+i*65;
 shape+=line('M'+x+' 38V59h-7M'+x+' 106V86h-7M'+(x-7)+' 55v35M'+(x+4)+' 63v19M'+(x+11)+' 72h10')+'<circle cx="'+(x+9)+'" cy="72" r="2.3" fill="white" stroke="#25474b"/>'+text(x+12,59,pm[i][2])+dot(x,38)+dot(x,106);
 }
 shape+=text(278,73,'PMOS 並聯');
 for(let i=0;i<4;i++){const y=ns[i], m=y+36;
 shape+=line('M'+trunk+' '+y+'V'+(m-13)+'h-7M'+trunk+' '+ns[i+1]+'V'+(m+13)+'h-7M'+(trunk-7)+' '+(m-17)+'v34M'+(trunk-16)+' '+(m-11)+'v22M'+(trunk-46)+' '+m+'h30')+text(60,m+5,nm[i][2],'end',14)+dot(trunk,y);
 shape+=line('M'+trunk+' '+y+'H'+capx+'v16m-11 0h22m-22 7h22m-11 0v11','#864116')+gnd(capx,y+34)+text(capx+16,y+18,caps[i][0]+' '+caps[i][3].slice(0,-1)+' fF');
 shape+=text(trunk+9,y-6,ns[i]===106?'OUT':nodes[i]);
 }
 shape+=gnd(trunk,394)+text(trunk+16,410,'GND')+text(16,435,'四顆下拉串聯；接地電容取自同一網表。','start',12);
 return whole(360,450,'四輸入 NAND 接線與接地電容',shape);
}
export function decodeWave(r) {
 const g=k=>r.data.find(t=>t.name.toLowerCase()===k)?.values;
 const time=g('time'), values=Object.fromEntries(channels.map(k=>[k,g('v('+k.toLowerCase()+')')]));
 if(!time?.length||!Object.values(values).every(x=>x?.length===time.length))throw Error('波形資料不完整');
 return {time,values};
}
export function renderWave({time,values},pulse){
 const axis=[60,335], yK=55, pitch=50, yBottom=401;
 const xpos=t=>axis[0]+t/6*(axis[1]-axis[0]);
 let s=text(16,23,pulse?'D 有早期短脈衝':'對照：D 沒有早期短脈衝','start',15)+text(16,41,'每列 0–1.8 V；共用時間軸。','start',12);
 for(let j=0;j<=6;j++){
   const x=xpos(j);s+=line('M'+x+' 52V'+yBottom,(j===4?'#986144':'#d6e3e0'),j===4?1.5:1)+text(x,421,String(j),'middle',13);
 }
 s+=text(343,421,'ns');
 channels.forEach((k,j)=>{
   const y=yK+j*pitch, h=36;
   s+=line('M'+axis[0]+' '+(y+h)+'H'+axis[1],'#b9cdca',1)+text(46,y+18,k==='X1'?'V_C1':k,'end',13);
   const trace=Array.from(time,(t,i)=>(i?'L':'M')+xpos(t*1e9).toFixed(2)+' '+(y+h-Math.max(0,Math.min(1.8,values[k][i]))/1.8*h).toFixed(2)).join('');
   s+=line(trace,k==='X1'?'#a7451d':k==='OUT'?'#695585':'#286463',2.1);
 });
 return whole(360,435,pulse?'早期 D 脈衝，C1 先升再降':'無早期 D 脈衝，C1 在共同上升前未充電',s);
}
export function sampleWave({time,values}, atNs){
 const i=time.findIndex(t=>t>=atNs*1e-9);
 if(i<0)throw Error('無取樣');
 return {ns:time[i]*1e9,x1:values.X1[i],out:values.OUT[i]};
}
export function toCsv({time,values}){
 return [['time_s',...channels.map(k=>k+'_V')],...Array.from(time,(t,i)=>[t,...channels.map(k=>values[k][i])])].map(row=>row.join(',')).join('\n')+'\n';
}
