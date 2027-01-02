import {KINDS,LIMITS,PIN_NAMES,caseKeys,decode,encode,flatten,resolve,toDeck,withUnit,wiringNotes} from './definition.mjs';
import {inputsOf,interpolate,measure,runTests,waveform} from './simulate.mjs';
import {amps,currentIn,pathOf} from './flow.mjs';
import {liveLayer} from './live.mjs';
import {schematicSvg} from './schematic.mjs';
import {layoutSvg} from './layout.mjs';
import {waveSvg} from './wave.mjs';
import {esc} from './svg.mjs';
import {loadEngine} from '../cmos/spice-session.mjs';

const $=id=>document.getElementById(id), query=new URLSearchParams(location.search);
const wide=matchMedia('(min-width:860px)'), calm=matchMedia('(prefers-reduced-motion:reduce)');
const copyOf=value=>JSON.parse(JSON.stringify(value));
// original 是站上的整份定義；shape 是選中的條件，def 是那個條件攤平後的定義。station 是站上定義的 id，改過接線後為 null。
let original,shape,def,station=null,values={},circuit;
let wave=null,reference=null,focus=null,cut='n',view='sch',picked=null,playing=0,phase=0;
const history=[];
const say=(text,state='done')=>{$('status').textContent=text;$('status').dataset.state=state;};
const settings=()=>Object.entries(circuit.params).map(([name,param])=>`${param.label??name} ${withUnit(param.value,param.unit)}`);
const describe=()=>[...(circuit.label?[circuit.label]:[]),...settings()].join('、');

// ── 狀態與網址 ──
// 條件名只在它描述的參數沒被改過時使用，免得寫著 0.55 V 卻是別的電壓。
const label=()=>{const cases=station&&original.cases;return cases&&!Object.values(cases).some(item=>Object.keys(item.set??{}).some(name=>Object.hasOwn(values,name)&&values[name]!==def.params[name].value))?cases[shape].label:undefined;};
function build(at={}){return {...resolve(def,{...values,...at}),label:label()};}
const baked=()=>{const copy=copyOf(def);for(const [name,value] of Object.entries(values))copy.params[name].value=value;return copy;};
let addressTurn=0;
async function address(){
 const turn=++addressTurn, url=new URL(location.pathname,location.href);
 if(station){
  url.searchParams.set('def',station);
  if(shape!==caseKeys(original)[0])url.searchParams.set('case',shape);
  for(const [name,value] of Object.entries(values))if(value!==def.params[name].value)url.searchParams.set(name,value);
 }else{const {figures,...rest}=baked();url.hash='c='+await encode(rest);}
 if(view!=='sch')url.searchParams.set('view',view);
 if(url.href.length-url.origin.length<=LIMITS.url&&turn===addressTurn)window.history.replaceState(null,'',url);
 return url.href;
}
function change(next,nextValues=values){
 const before={def,values,station,shape};
 try{
  circuit=resolve(next,nextValues);
 }catch(error){$('picked').textContent='這一步沒有套用。'+error.message;return false;}
 history.push(before);
 def=next;values=nextValues;station=null;reference=null;picked=null;
 $('picked').textContent='';
 draw();run();
 return true;
}
function back(state){({def,values,station,shape}=state);circuit=build();reference=null;picked=null;$('picked').textContent='';draw();run();}

// 換條件時保留讀者調過的參數和對照波形，所以可以拿兩種接法相比。
function pickCase(key){
 shape=key;def=flatten(original,key);
 const set=original.cases[key].set??{};
 values=Object.fromEntries(Object.entries(values).filter(([name])=>Object.hasOwn(def.params,name)&&!Object.hasOwn(set,name)));
 circuit=build();picked=null;$('picked').textContent='';draw();run();
}

// 電路一變，舊結果立刻作廢：算完新的之前，不能釘選、下載或讀到上一個條件的波形。
let era=0;
const veil=()=>{for(const id of ['wave','measures'])$(id).setAttribute('aria-busy','true');};
const unlock=()=>{for(const id of ['play','cursor','pin','csv'])$(id).disabled=!wave||gliding;};
function expire(){stop();for(const id of ['play','cursor','pin','csv'])$(id).disabled=true;veil();$('deck').textContent='';}
function invalidate(){
 era++;
 wave=null;gliding=false;held=null;clearTimeout(timer);layer.hide();stop();
 expire();$('live').textContent='正在重新計算…';
 say('正在重新計算…','busy');
}
const settled=()=>{clearTimeout(late);for(const id of ['wave','measures'])$(id).removeAttribute('aria-busy');};

// ── 即時互動（定義裡寫了 live 的電路）──
// 拖滑桿時不等手停：每收到一次新值就重算，來不及的中間值略過，永遠接著算最新的。
// 拖動前的結果在第一下就作廢：讀數先遮住，等這次拖動的第一份結果；對照、下載和播放要等手停下、算完才恢復。
// 手停下來才更新網址、版圖、測試和狀態文字，免得一秒改幾十次。
const layer=liveLayer({host:$('schematic'),bubble:$('probe'),spoken:$('spoken'),button:$('flow'),calm,clock:()=>now()});
let gliding=false,late,held=null;
function glide(){
 if(!gliding){gliding=true;expire();say('正在跟著滑桿更新…','busy');drawTests();}
 drawParams();drawSchematic();if($('layout').offsetParent)drawLayout();
 clearTimeout(timer);timer=setTimeout(rest,250);
 // 電腦太慢、新波形遲遲沒好時，把舊的變淡，不讓人以為是現在的結果。
 clearTimeout(late);late=setTimeout(veil,400);
 run();
}
function rest(){gliding=false;drawLayout();drawTests();address();if(ready()){finish();unlock();}}
function finish(){$('deck').textContent=toDeck(wave.circuit,{title:wave.circuit.id});say(`已由 ngspice 計算：${describe()||'目前的電路'}。`);}

// ── 畫面 ──
// 返回課文和舊頁的連結跟著定義走；格式在 definition.mjs 檢查過。
function drawLinks(){
 const {lesson}=def;
 $('lesson').hidden=!lesson;
 if(lesson){$('back').href='/principle-explorer-pages/digital-integrated-circuits/'+lesson.page;$('back').textContent='返回課文：'+lesson.title;$('old').href='/principle-explorer-pages/courses/labs/cmos/'+(lesson.old??'');}
 const cases=station&&original.cases;
 $('cases').hidden=!cases;
 if(cases)$('case').innerHTML=Object.entries(cases).map(([key,item])=>`<option value="${esc(key)}"${key===shape?' selected':''}>${esc(item.label)}</option>`).join('');
}
function show(next){
 view=next;
 document.querySelector('.controls').dataset.for=wide.matches?'all':view;
 const active=wide.matches&&view==='sch'?'wave':view;
 for(const panel of document.querySelectorAll('[data-panel]'))panel.classList.toggle('active',panel.dataset.panel===active);
 for(const button of document.querySelectorAll('.tabs button'))button.setAttribute('aria-pressed',String(button.dataset.view===active));
 layer.wake();
}
const put=(host,svg)=>{host.innerHTML='<figure>'+svg+'</figure>';};
function draw(){
 invalidate();
 $('title').textContent=def.title;$('note').textContent=station?def.note??'':'這是改過的電路，和課文的原圖不同。';
 $('process').textContent=circuit.process.label;
 // 直流掃描的橫軸是輸入電壓，沒有延遲可量。
 $('cursor').setAttribute('aria-label',circuit.dc?`輸入 ${circuit.dc.net} 的電壓`:'時間');$('delay-hint').hidden=Boolean(circuit.dc);
 drawSchematic();drawLinks();
 drawLayout();drawParams();drawEditor();drawTests();paint();
 $('undo').disabled=!history.length;$('restore').disabled=!history.length&&station!==null;
 address();
}
function drawSchematic(){
 const drawing=schematicSvg(circuit,{live:true,row:Math.max(350,$('schematic').clientWidth*1.35)}), host=$('schematic');
 put(host,drawing.svg);host.classList.toggle('readable',Boolean(circuit.live));$('touch').hidden=!circuit.live;
 if(!circuit.live){for(const name of ['tabindex','role','aria-label'])host.removeAttribute(name);return;}
 host.tabIndex=0;host.setAttribute('role','group');host.setAttribute('aria-label','電路圖。按左右方向鍵，逐一讀導線和元件的電壓、電流。');
 layer.draw(drawing,circuit);
}
function drawLayout(){
 const layout=layoutSvg(circuit,{cut});
 if(layout.reason)$('layout').innerHTML=`<p>${esc(layout.reason)}</p>`;else put($('layout'),layout.svg);
 $('cuts').hidden=Boolean(layout.reason);
 for(const button of $('cuts').children)button.setAttribute('aria-pressed',String(button.dataset.cut===cut));
}
function drawParams(){
 if($('params').dataset.key===Object.keys(circuit.params).join()){for(const [name,param] of Object.entries(circuit.params)){$('p-'+name).value=param.value;$('v-'+name).textContent=withUnit(param.value,param.unit);}return;}
 $('params').dataset.key=Object.keys(circuit.params).join();
 $('params').innerHTML=Object.entries(circuit.params).map(([name,param])=>`<label><span>${esc(param.label??name)} <strong id="v-${name}">${withUnit(param.value,param.unit)}</strong></span><input type="range" id="p-${name}" data-param="${name}" min="${param.min}" max="${param.max}" step="${param.step??'any'}" value="${param.value}"></label>`).join('');
}
const freshNet=()=>{for(let i=1;;i++)if(!circuit.nets.some(net=>net.toLowerCase()==='n'+i))return 'N'+i;};
const netOptions=(selected)=>[...new Set(['0',...circuit.nets])].map(net=>`<option value="${esc(net)}"${net===selected?' selected':''}>${net==='0'?'地（0）':esc(net)}</option>`).join('')+'<option value="+">新的線</option>';
const sourceForm=item=>item.pulse?'pulse':item.pwl?'pwl':'dc'+item.dc;
function drawEditor(){
 const field=(part,name,unit)=>typeof part[name]==='string'?`<span class="hint">${name==='value'?'數值':name.toUpperCase()} 由滑桿決定</span>`:`<label>${name==='value'?'數值':name.toUpperCase()}（${unit.replace('um','µm').replace('ohm','Ω')}）<input type="number" data-field="${name}" value="${part[name]}" min="0.01" step="any"></label>`;
 $('parts').innerHTML=def.parts.map((part,index)=>`<fieldset data-index="${index}"><legend>${esc(part.id)} · ${KINDS[part.kind].label}</legend>${KINDS[part.kind].pins.map(pin=>`<label>${PIN_NAMES[pin]}<select data-pin-select="${pin}">${netOptions(part[pin])}</select></label>`).join('')}${Object.entries(KINDS[part.kind].fields).map(([name,unit])=>field(part,name,unit)).join('')}<button type="button" data-remove>刪除</button></fieldset>`).join('')
  +def.stimuli.map((item,index)=>circuit.supply.includes(item.p)?'':`<fieldset data-source="${index}"><legend>${esc(item.id)} · 輸入</legend><label>接到<select data-source-net>${netOptions(item.p)}</select></label>${item.id===circuit.dc?.source?`<span class="hint">電壓由直流掃描決定，從 ${circuit.start} V 調到 ${circuit.stop} V</span></fieldset>`:`<label>訊號<select data-source-form><option value="dc0"${sourceForm(item)==='dc0'?' selected':''}>固定 0</option><option value="dc1.8"${sourceForm(item)==='dc1.8'?' selected':''}>固定 1</option><option value="pulse"${item.pulse?' selected':''}>脈波</option>${item.pwl?'<option value="pwl" selected>折線</option>':''}</select></label><button type="button" data-remove>刪除</button></fieldset>`}`).join('');
 $('wiring').innerHTML=wiringNotes(circuit).map(note=>`<li>${esc(note)}</li>`).join('');
}
function drawWave(){
 if(!wave)return;
 const all=Object.entries(circuit.measures), delays=all.filter(([,item])=>item.from);
 // 有延遲可看時，不另列算延遲用的交越時刻。
 const listed=all.filter(([,item])=>!item.cross||!delays.length);
 const traces=watched().filter(net=>net!==circuit.dc?.net).map(net=>`v(${net})`), pair=reference?[wave,reference]:[wave];
 const seen=delays.filter(([name])=>pair.some(item=>item.circuit.measures[name]&&!measure(item,name).none));
 if(focus!=='all'&&!seen.some(([name])=>name===focus))focus=seen[0]?.[0]??'all';
 let window=circuit.dc?[circuit.start,circuit.stop]:['0n',def.runs.tran.stop];
 if(focus!=='all'){
  const points=pair.flatMap(item=>measure(item,focus).points??[]);
  if(points.length){const from=Math.max(0,Math.min(...points)-.12e-9), to=Math.min(circuit.stop,Math.max(...points)+.22e-9);window=[(from*1e9).toFixed(3)+'n',(to*1e9).toFixed(3)+'n'];
   // 拖滑桿時視窗先不動，才看得出曲線往哪邊移；量測點跑出視窗才重新取。
   if(circuit.live&&held?.focus===focus&&points.every(time=>time>held.from+.02e-9&&time<held.to-.02e-9))window=held.window;else held={focus,from,to,window};
  }
 }
 // 只寫兩次之間不同的條件和參數。
 const fixed=new Set(Object.values(original.cases??{}).flatMap(item=>Object.keys(item.set??{})));
 const name=item=>[...(pair.some(other=>other.circuit.label!==item.circuit.label)&&item.circuit.label?[item.circuit.label]:[]),...Object.entries(item.circuit.params).filter(([key,param])=>!(item.circuit.label&&fixed.has(key))&&pair.some(other=>other.circuit.params[key]&&other.circuit.params[key].value!==param.value)).map(([,param])=>withUnit(param.value,param.unit))].join('、');
 const drawn=waveSvg(pair,{traces,window,marks:delays.map(([key])=>key),names:pair.map(name),cursor:now(),width:Math.max(260,Math.min(640,$('wave').clientWidth||360)),height:wide.matches?330:252});
 put($('wave'),drawn.svg);$('unpin').hidden=!reference;
 $('windows').innerHTML=[...seen.map(([key,item])=>[key,(item.label??key).replace(/^(?=[A-Za-z])/,' ').replace(/^/,'看')]),['all','完整波形']].map(([key,text])=>`<button type="button" data-focus="${esc(key)}" aria-pressed="${key===focus}">${esc(text)}</button>`).join('');
 const shown=got=>got.none?'沒有跨越':got.error?'量不到':got.text+' '+got.unit.replace('uA','µA');
 $('measures').innerHTML=listed.map(([key,item])=>{const got=measure(wave,key),old=reference?.circuit.measures[key]&&measure(reference,key);return `<div><dt>${esc(item.label??key)}</dt><dd>${shown(got)}${old&&!(old.error&&!old.none)?` <small>對照 ${old.none?'沒有跨越':old.text}</small>`:''}</dd>${got.error&&!got.none?`<dd><small>${esc(got.error)}</small></dd>`:''}</div>`;}).join('');
}
// 波形和讀數列出的線：定義有寫 watch 就照它，否則列輸入和輸出。
const watched=()=>{const named=(circuit.watch??[]).filter(net=>circuit.nets.includes(net));return named.length?named:[...inputsOf(circuit),...outputs()].slice(0,5);};
// 輸出：沒有接訊號源、而且有被量測或測試提到的線；都沒有就列出其餘全部的線。
function outputs(){
 const inputs=new Set(circuit.stimuli.map(item=>item.p)), rest=circuit.nets.filter(net=>net!=='0'&&!inputs.has(net)), mentioned=JSON.stringify([def.measures,def.tests]);
 const named=rest.filter(net=>mentioned.includes(`v(${net})`)||mentioned.includes(`"${net}"`));
 return named.length?named:rest;
}
const now=()=>circuit.start+Number($('cursor').value)/1000*(circuit.stop-circuit.start);

// ── 時間軸：把同一份波形畫回電路圖 ──
const mix=share=>{const low=[47,102,179],high=[194,65,12];return `rgb(${low.map((value,i)=>Math.round(value+(high[i]-value)*Math.min(1,Math.max(0,share)))).join()})`;};
function paint(){
 if(!wave||wave.circuit!==circuit&&!circuit.live)return;
 const time=now(), root=$('schematic');
 $('clock').textContent=circuit.dc?`${circuit.dc.net} ${time.toFixed(3)} V`:(time*1e9).toFixed(3)+' ns';
 for(const path of root.querySelectorAll('[data-net]'))path.setAttribute('stroke',mix(interpolate(wave,`v(${path.dataset.net})`,time)/circuit.process.vdd));
 const currents=[];
 for(const path of root.querySelectorAll('[data-flow]')){
  // 導通的 PMOS 也是正值，方向是源極到汲極。
  const id=path.dataset.flow, amps=interpolate(wave,`id(${id})`,time), down=path.dataset.upper===pathOf(circuit.parts.find(part=>part.id===id))[0]?amps:-amps, size=Math.abs(amps);
  currents.push(`${id} ${(size*1e6).toFixed(size<1e-5?1:0)} µA`);
  if(circuit.live)continue;
  path.setAttribute('stroke',size<1e-6?'none':'#d99a00');
  path.setAttribute('stroke-width',String(Math.min(7,1.5+5*Math.sqrt(size/6e-4))));
  path.setAttribute('stroke-dasharray','7 6');path.setAttribute('stroke-dashoffset',String(-Math.sign(down)*phase));
 }
 if(circuit.live){layer.paint(wave);for(const part of circuit.parts)if(!part.kind.endsWith('mos')){const value=currentIn(wave,part.id,time);if(value!==null)currents.push(`${part.id} ${amps(value)}`);}}
 $('live').textContent=watched().map(net=>`${net} ${interpolate(wave,`v(${net})`,time).toFixed(2).replace('-0.00','0.00')} V`).join('、')+'。電流：'+(currents.slice(0,6).join('、')||'沒有電晶體')+'。';
}
// 切換的那一小段放慢、等待的部分快轉，不然看不到電流。直流掃描沒有等待的部分，等速走完。
function tick(stamp){
 if(!playing)return;
 const gone=Math.min(60,stamp-playing);playing=stamp;
 const time=now(), busy=circuit.parts.some(part=>part.kind.endsWith('mos')&&Math.abs(interpolate(wave,`id(${part.id})`,time))>2e-6);
 $('cursor').value=String(Number($('cursor').value)+gone/(circuit.dc?8:busy?90:6));
 if(!calm.matches)phase=(phase+gone*.04)%13;
 paint();drawWave();
 if(Number($('cursor').value)>=1000)return stop();
 requestAnimationFrame(tick);
}
function stop(){playing=0;$('play').textContent='播放';}

// ── 模擬 ──
let busy=false,again=false,timer;
async function run(){
 if(busy){again=true;return;}
 busy=true;stop();
 do{
  again=false;
  const job=circuit;
  const mine=circuit.live&&gliding, born=era;
  if(!mine)say(`正在模擬：${describe()}…`,'busy');
  try{
   const result=await waveform(job);
   // 即時互動時，滑桿又動過也照樣顯示這一份（讀數和波形同一份），接著馬上算最新的。
   if(job!==circuit){again=true;if(!(job.live&&circuit.live&&born===era))continue;}
   wave=result;settled();
   if(job!==circuit||gliding){drawWave();paint();continue;}
   finish();
  }catch(error){if(job===circuit){wave=null;settled();say('模擬未完成：'+error.message,'error');$('live').textContent='這個接線沒有可用的波形。';$('wave').innerHTML='<p>這個接線沒有可用的波形。</p>';$('measures').innerHTML='';}}
 }while(again);
 busy=false;unlock();
 $('test').disabled=false;
 drawWave();paint();
}

// ── 測試 ──
let report=null,reportFor=null;
function drawTests(){
 const fresh=report&&reportFor===circuit, tests=def.tests??[];
 // 動態電路和互鎖電路的輸出要看先前的狀態，靜態真值表會誤導。
 $('combinations').hidden=Boolean(tests.length)&&!tests.some(test=>test.vectors);
 $('verdict').textContent=fresh?`${report.filter(item=>item.pass).length}／${report.length} 通過`:tests.length?'還沒用目前的電路測試。':'這個電路沒有測項。按「列出所有輸入組合」建立一組。';
 $('tests').innerHTML=tests.map((test,index)=>{
  const got=fresh?report[index]:null, fixed=test.at?'固定條件：'+Object.entries(test.at).map(([name,value])=>circuit.params[name]?`${circuit.params[name].label??name} ${withUnit(value,circuit.params[name].unit)}`:`${name} ${value}`).join('、')+'。':'';
  let table='';
  if(test.vectors){
   const inputs=inputsOf(circuit), outs=[...new Set(test.vectors.flatMap(row=>Object.keys(row)))].filter(net=>!inputs.includes(net));
   table=`<div class="scroll"><table><thead><tr>${inputs.map(net=>`<th scope="col">${esc(net)}</th>`).join('')}${outs.map(net=>`<th scope="col">預期 ${esc(net)}</th><th scope="col">實際 ${esc(net)}</th>`).join('')}</tr></thead><tbody>${test.vectors.map((row,r)=>`<tr>${inputs.map(net=>`<td>${row[net]??0}</td>`).join('')}${outs.map(net=>{const check=got?.rows[r]?.checks.find(item=>item.net===net);return `<td><button type="button" data-expect="${index},${r},${esc(net)}" aria-label="第 ${r+1} 列 ${esc(net)} 的預期值，目前 ${row[net]??'未填'}，按一下切換">${row[net]??'？'}</button></td><td class="${check?check.pass?'pass':'fail':''}">${check?`${check.got??'未定'}${check.pass?' ✓':' ✗'}`:'—'}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`;
  }else if(got?.rows.length)table=`<div class="scroll"><table><thead><tr><th scope="col">${test.expect?'量測':esc(circuit.params[test.trend.param]?.label??test.trend.param)}</th>${test.expect?'<th scope="col">允許範圍</th>':''}<th scope="col">結果</th></tr></thead><tbody>${got.rows.map(row=>`<tr><td>${esc(row.name??row.at)}</td>${test.expect?`<td>${row.quiet?'沒有跨越':`${row.lo}～${row.hi}`}</td>`:''}<td class="${row.pass?'pass':'fail'}">${row.none?'沒有跨越':row.error?'量不到':row.text+' '+row.unit.replace('uA','µA')}${row.pass?' ✓':' ✗'}</td></tr>`).join('')}</tbody></table></div>`;
  return `<article><h3>${esc(test.name)} ${got?`<span class="${got.pass?'pass':'fail'}">${got.pass?'通過':'未通過'}</span>`:''}</h3>${got?.detail?`<p class="fail">${esc(got.detail)}</p>`:''}${table}<p class="hint">${esc(fixed+'理由：'+test.why)}</p></article>`;
 }).join('');
}
async function test(){
 const job=circuit;
 $('test').disabled=true;$('verdict').textContent='測試中…';
 const result=await runTests(def.tests??[],build);
 if(job===circuit){report=result;reportFor=job;}
 $('test').disabled=false;drawTests();
}
// 這裡不帶入目前結果當答案；預期值由讀者自己填。
function combinations(){
 const inputs=inputsOf(circuit);
 if(!inputs.length||inputs.length>6)return void($('verdict').textContent=inputs.length?'輸入超過 6 個，組合太多，不自動列。':'先加一個輸入。');
 const next=copyOf(baked()), tests=next.tests??=[], old=tests.find(item=>item.vectors), outs=old?[...new Set(old.vectors.flatMap(row=>Object.keys(row)))].filter(net=>!inputs.includes(net)&&circuit.nets.includes(net)):outputs().slice(0,2);
 const same=(a,b)=>inputs.every(net=>a[net]===b[net]);
 const vectors=Array.from({length:2**inputs.length},(_,i)=>{const row=Object.fromEntries(inputs.map((net,k)=>[net,i>>(inputs.length-1-k)&1])), known=old?.vectors.find(item=>same(item,row));return {...row,...Object.fromEntries(outs.map(net=>[net,known?.[net]??null]))};});
 if(old&&JSON.stringify(old.vectors)===JSON.stringify(vectors))return void($('verdict').textContent='已經列出全部輸入組合。');
 if(old)old.vectors=vectors;else tests.unshift({name:'真值表',why:'讀者自填的預期輸出。',vectors});
 change(next);
}

// ── 操作 ──
const download=(name,type,text)=>{const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([text],{type}));link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);};
const edit=work=>{const {figures:_,...next}=copyOf(def);const message=work(next);if(typeof message==='string')return void($('picked').textContent=message);change(next);};
const choose=(net,target)=>target==='+'?freshNet():target;
document.querySelector('.tabs').onclick=event=>{const button=event.target.closest('button');if(button){show(button.dataset.view);address();}};
wide.onchange=()=>{show(view);drawSchematic();paint();drawWave();};
$('case').onchange=event=>pickCase(event.target.value);
$('params').oninput=event=>{
 const name=event.target.dataset.param;
 values={...values,[name]:Number(event.target.value)};circuit=build();
 if(circuit.live&&wave)return glide();
 invalidate();drawParams();drawTests();clearTimeout(timer);
 timer=setTimeout(()=>{drawSchematic();drawLayout();address();run();},120);
};
$('windows').onclick=event=>{const button=event.target.closest('button');if(button){focus=button.dataset.focus;held=null;drawWave();$('windows').querySelector(`[data-focus="${focus}"]`).focus();}};
$('cuts').onclick=event=>{const button=event.target.closest('button');if(button){cut=button.dataset.cut;drawLayout();}};
const ready=()=>Boolean(wave)&&wave.circuit===circuit;
$('pin').onclick=()=>{if(!ready())return;reference=wave;drawWave();};
$('unpin').onclick=()=>{reference=null;$('unpin').hidden=true;drawWave();$('pin').focus();};
$('cursor').oninput=()=>{stop();paint();drawWave();};
$('play').onclick=()=>{
 if(playing)return stop();
 if(Number($('cursor').value)>=1000)$('cursor').value='0';
 playing=performance.now();$('play').textContent='暫停';requestAnimationFrame(tick);
};
$('csv').onclick=()=>{if(!ready())return;const names=Object.keys(wave.values);download(`${def.id}.csv`,'text/csv',[(circuit.dc?`sweep_${circuit.dc.net}_V,`:'time_s,')+names.join(','),...wave.t.map((t,i)=>[t,...names.map(name=>wave.values[name][i])].join(','))].join('\n'));};
$('test').onclick=test;$('combinations').onclick=combinations;
$('tests').onclick=event=>{
 const key=event.target.closest('[data-expect]')?.dataset.expect;
 if(!key)return;
 const [index,row,net]=key.split(',');
 edit(next=>{const vector=next.tests[index].vectors[row];vector[net]=vector[net]===1?0:1;});
 $('tests').querySelector(`[data-expect="${key}"]`)?.focus();
};
$('editor').ontoggle=()=>$('schematic').classList.toggle('editing',$('editor').open);
function pick(pin){
 const [id,name]=pin.split('.'), part=def.parts.find(item=>item.id===id);
 if(!picked){
  picked={id,name};
  for(const node of $('schematic').querySelectorAll('.pin'))node.setAttribute('aria-pressed',String(node.dataset.pin===pin));
  $('picked').textContent=`已選 ${id} ${PIN_NAMES[name]}。再點另一個接腳，就改接到那條線；點同一個取消。`;return;
 }
 const from=picked;picked=null;
 for(const node of $('schematic').querySelectorAll('.pin'))node.setAttribute('aria-pressed','false');
 if(from.id===id&&from.name===name)return void($('picked').textContent='已取消。');
 edit(next=>{const target=next.parts.find(item=>item.id===from.id);if(target[from.name]===part[name])return '這兩個接腳本來就接在一起。';target[from.name]=part[name];});
 $('schematic').querySelector(`[data-pin="${from.id}.${from.name}"]`)?.focus();
}
$('schematic').onclick=event=>{const pin=event.target.closest?.('.pin');if(pin)pick(pin.dataset.pin);};
$('schematic').onkeydown=event=>{const pin=event.target.closest?.('.pin');if(pin&&['Enter',' '].includes(event.key)){event.preventDefault();pick(pin.dataset.pin);}};
$('parts').onchange=event=>{
 const box=event.target.closest('fieldset'), {target}=event;
 edit(next=>{
  if(box.dataset.source!==undefined){
   const item=next.stimuli[box.dataset.source];
   if(target.matches('[data-source-net]'))item.p=choose(item.p,target.value);
   else if(target.value!=='pwl'){
    delete item.dc;delete item.pulse;delete item.pwl;
    if(target.value==='pulse')item.pulse={lo:0,hi:circuit.process.vdd,delay:'1n',rise:'80p',fall:'80p',width:'3n',period:'7n'};else item.dc=Number(target.value.slice(2));
   }
   return;
  }
  const part=next.parts[box.dataset.index];
  if(target.dataset.pinSelect)part[target.dataset.pinSelect]=choose(part[target.dataset.pinSelect],target.value);
  else {if(!(target.valueAsNumber>0))return '數值要大於 0。';part[target.dataset.field]=target.valueAsNumber;}
 });
 drawEditor();
};
$('parts').onclick=event=>{
 if(!event.target.matches('[data-remove]'))return;
 const box=event.target.closest('fieldset');
 edit(next=>{box.dataset.source!==undefined?next.stimuli.splice(box.dataset.source,1):next.parts.splice(box.dataset.index,1);});
};
document.querySelector('#editor').addEventListener('click',event=>{
 const kind=event.target.dataset?.add;
 if(!kind)return;
 edit(next=>{
  const used=new Set([...next.parts,...next.stimuli].map(item=>item.id.toLowerCase()));
  const name=head=>{for(let i=1;;i++)if(!used.has((head+i).toLowerCase()))return head+i;};
  if(kind==='source'){next.stimuli.push({id:name('VS'),p:['A','B','C','D','E','F'].find(net=>!circuit.nets.some(item=>item.toLowerCase()===net.toLowerCase()))??freshNet(),dc:0});return;}
  // 新元件先全部接在同一條線上，不影響原本電路，再由讀者改接。
  const net=kind==='pmos'?circuit.supply[0]??'0':'0', part={id:name({nmos:'MN',pmos:'MP',cap:'C',res:'R'}[kind]),kind};
  for(const pin of KINDS[kind].pins)part[pin]=net;
  Object.assign(part,kind.endsWith('mos')?{w:kind==='pmos'?2:1,l:.18}:{value:kind==='cap'?10:1000});
  next.parts.push(part);
 });
});
$('undo').onclick=()=>{const state=history.pop();if(state)back(state);};
$('restore').onclick=()=>{history.length=0;back({def:flatten(original,shape),values:{},station:original.id,shape});};
$('copy').onclick=async()=>{
 const url=await address();
 if(url.length-location.origin.length>LIMITS.url)return void($('shared').textContent=`這個電路的網址超過 ${LIMITS.url} 字，請改用「下載定義 JSON」。`);
 try{await navigator.clipboard.writeText(url);$('shared').textContent='已複製網址。打開就會看到同一個電路和參數。';}
 catch{$('shared').textContent='無法自動複製，請手動複製：'+url;}
};
$('save').onclick=()=>download(def.id+'.json','application/json',JSON.stringify(baked(),null,2));
$('open').onchange=async event=>{
 const [file]=event.target.files;event.target.value='';
 if(!file)return;
 try{
  if(file.size>LIMITS.json)throw Error('檔案太大。');
  const next=JSON.parse(await file.text());resolve(next);
  if(change(flatten(next),{}))$('shared').textContent='已讀入 '+next.title+'。';
 }catch(error){$('shared').textContent='讀不進這個檔案。'+(error instanceof SyntaxError?'內容不是 JSON。':error.message);}
};

// ── 開始 ──
let stock=true; // 頁面裡預先算好的圖是反相器的預設條件
async function start(){
 let notice='';
 const load=async id=>{
  const response=await fetch(`./defs/${id}.json`);
  if(!response.ok)throw Error(`找不到電路 ${id}。`);
  return response.json();
 };
 const wanted=query.get('def')??'inv-load', shared=/^#c=(.+)$/.exec(location.hash)?.[1];
 try{original=await load(/^[a-z0-9][a-z0-9-]{0,39}$/.test(wanted)?wanted:'inv-load');}
 catch(error){notice=error.message+'改開反相器。';original=await load('inv-load');}
 shape=caseKeys(original)[0];
 if(query.has('case')&&!shared){if(Object.hasOwn(original.cases??{},query.get('case')))shape=query.get('case');else notice+=`找不到條件 ${query.get('case').slice(0,24)}，改用第一個。`;}
 def=flatten(original,shape);station=original.id;
 if(shared)try{def=await decode(shared);station=null;}catch(error){notice=error.message+'改開原本的電路。';}
 else{
  for(const name of Object.keys(def.params??{}))if(query.has(name)){
   const next={...values,[name]:Number(query.get(name))};
   try{resolve(def,next);values=next;}catch(error){notice=error.message+'改用預設值。';}
  }
 }
 circuit=build();
 view=['sch','wave','lay','test'].includes(query.get('view'))?query.get('view'):'sch';
 if(circuit.live)$('cursor').value=String((circuit.live.at-circuit.start)/(circuit.stop-circuit.start)*1000);
 show(view);draw();
 stock=station==='inv-load'&&!Object.keys(values).length;
 if(stock)settled();else{$('wave').innerHTML='<p>波形還沒算好。</p>';$('measures').innerHTML='';}
 say('正在下載模擬引擎（約 2 MB）…','busy');
 await loadEngine();
 await run();
 if(notice)say(notice+' '+$('status').textContent,'error');
}
window.onhashchange=()=>location.reload();
start().catch(error=>say('平台沒有啟動：'+error.message+(stock?'下面的波形是預設條件預先算好的。':''),'error'));
