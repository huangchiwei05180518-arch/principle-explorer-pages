(() => {
  const root = document.querySelector('[data-cube-share]');
  if (!root) return;
  const fallback = root.querySelector('[data-count-fallback]');
  const live = root.querySelector('[data-count-live]');
  const controls = root.querySelector('#countControls');
  const diagram = root.querySelector('#countDiagram');
  const context = root.querySelector('[data-count-context]');
  const result = root.querySelector('#countResult');
  const reveal = root.querySelector('[data-count-reveal]');
  const note = root.querySelector('[data-count-note]');
  const siteControls = root.querySelector('[data-site-controls]');
  const crosscheck = root.querySelector('[data-ab-lesson]');
  if (![controls, diagram, context, result, reveal, note, siteControls, fallback, live].every(Boolean)) return;

  const structures = {
    sc: { name:'SC 簡單立方', types:['corner'], total:'8 × 1/8 = 1 顆' },
    bcc: { name:'BCC 體心立方', types:['corner','body'], total:'8 × 1/8 + 1 × 1 = 2 顆' },
    fcc: { name:'FCC 面心立方', types:['corner','face'], total:'8 × 1/8 + 6 × 1/2 = 4 顆' },
    ab: { name:'異種 A 角、B 體心', types:['corner','body'], total:'A：8 × 1/8 = 1 顆；B：1 × 1 = 1 顆，所以 A:B = 1:1。角與中心的元素不同，不是單元素 BCC。' }
  };
  const kind = {
    corner:{ name:'角原子', share:8, fraction:'1/8' },
    face:{ name:'面心原子', share:2, fraction:'1/2' },
    body:{ name:'體心原子', share:1, fraction:'1' }
  };
  let structure = 'sc', selected = 'c000';
  const ns = 'http://www.w3.org/2000/svg';
  const svgNode = (tag, attrs = {}) => {
    const el = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([k,v]) => el.setAttribute(k,v));
    return el;
  };
  const corners = [];
  for (const x of [0,1]) for (const y of [0,1]) for (const z of [0,1]) {
    corners.push({ id:'c'+x+y+z, xyz:[x,y,z], type:'corner', name:`角位 (${x}, ${y}, ${z})`, hidden:x===0&&y===1&&z===0 });
  }
  const faces = [
    ['x0',[0,.5,.5],'左側背面',true], ['x1',[1,.5,.5],'右側面',false],
    ['y0',[.5,0,.5],'左側正面',false], ['y1',[.5,1,.5],'右側背面',true],
    ['z0',[.5,.5,0],'底面',true], ['z1',[.5,.5,1],'頂面',false]
  ].map(([id,xyz,name,hidden]) => ({ id, xyz, name:name+'中心', hidden, type:'face' }));
  const body = {id:'body',xyz:[.5,.5,.5],name:'晶胞內部的體心',hidden:false,type:'body'};
  const points = () => [...corners, ...(structures[structure].types.includes('body')?[body]:[]), ...(structure==='fcc'?faces:[])];
  const project = ([x,y,z]) => [71*x+42*y, 33*x-35*y-71*z];
  const offset = (p,o) => p.map((v,i)=>v+o[i]);
  const line = (g,a,b,cls) => {
    const [x1,y1] = project(a), [x2,y2] = project(b);
    g.append(svgNode('line',{x1,y1,x2,y2,class:cls}));
  };
  function cell(g,o,cls) {
    for (const {xyz:p,hidden} of corners) for (let i=0;i<3;i++) if (!p[i]) {
      const q = p.map((v,j)=>j===i?1:v);
      const concealed = hidden || (q[0]===0&&q[1]===1&&q[2]===0);
      line(g,offset(p,o),offset(q,o),cls + (concealed?' cs-hidden-edge':''));
    }
  }
  function svgView(label,box) {
    const svg=svgNode('svg',{viewBox:box,role:'img','aria-label':label});
    return svg;
  }
  function shape(site) {
    if (site.type==='corner') return svgNode('circle',{r:5.3,class:'cs-atom cs-corner'});
    if (site.type==='body') return svgNode('rect',{x:-5,y:-5,width:10,height:10,rx:1.5,class:'cs-atom cs-body'+(structure==='ab'?' cs-species-b':'')});
    return svgNode('path',{d:'M0,-6 L6,0 L0,6 L-6,0 Z',class:'cs-atom cs-face'});
  }
  function setDiagram(focusId) {
    const svg=svgView(structures[structure].name+' 的原子位置；虛線標示背側或底面','-15 -121 143 169');
    svg.setAttribute('role','group');
    cell(svg,[0,0,0],'cs-edge');
    const list = points();
    [...list].sort((a,b)=>Number(b.hidden)-Number(a.hidden)).forEach(site=>{
      const xy = project(site.xyz), active = selected===site.id;
      const name = site.name + (structure==='ab'?(site.type==='body'?'，B 原子':'，A 原子'):'');
      const marker=svgNode('g',{transform:`translate(${xy.join(' ')})`,class:'cs-marker'+(site.hidden?' cs-back':'')+(active?' cs-selected':''),'data-cs-point':site.id, role:'button',tabindex:'0','aria-pressed':String(active),'aria-label':name});
      const hint=svgNode('title'); hint.textContent=name;
      marker.append(hint,svgNode('circle',{r:(structure==='bcc'||structure==='ab')?7.2:8.5,class:'cs-hit'}),shape(site));
      if (structure==='ab' && (site.type==='body' || site.id==='c000')) {
        const tag=svgNode('text',{x:site.type==='body'?0:8,y:site.type==='body'?-12:13,'text-anchor':site.type==='body'?'middle':'start',class:'cs-ab-label','aria-hidden':'true'});
        tag.textContent=site.type==='body'?'B':'A';
        marker.append(tag);
      }
      svg.append(marker);
    });
    diagram.replaceChildren(svg);
    if(focusId) svg.querySelector(`[data-cs-point="${focusId}"]`)?.focus();
  }
  function setNeighbors(site) {
    const offsets=[];
    if (site.type==='corner') {
      for (const x of [-1,0]) for (const y of [-1,0]) for (const z of [-1,0])
        offsets.push([site.xyz[0]+x,site.xyz[1]+y,site.xyz[2]+z]);
    } else if (site.type==='face') {
      const axis=site.xyz.findIndex(v=>v!==.5);
      offsets.push([0,0,0],[0,0,0].map((v,i)=>i===axis?(site.xyz[i]===0?-1:1):v));
    } else offsets.push([0,0,0]);
    const projected=offsets.flatMap(o=>corners.map(c=>project(offset(c.xyz,o))));
    const x=projected.map(p=>p[0]), y=projected.map(p=>p[1]);
    const x0=Math.min(...x)-15,y0=Math.min(...y)-15;
    const svg=svgView(site.name+'的共用示意，深色線是原晶胞',`${x0} ${y0} ${Math.max(...x)-x0+15} ${Math.max(...y)-y0+15}`);
    // Draw neighbor edges once where cells share an edge. Then overlay the reference cell.
    const pairs=new Map();
    offsets.forEach(o=>{
      for(const {xyz:p} of corners) for(let i=0;i<3;i++) if(!p[i]) {
        const a=offset(p,o), b=offset(p.map((v,j)=>j===i?1:v),o);
        pairs.set(a.join()+':'+b.join(),[a,b]);
      }
    });
    pairs.forEach(([a,b])=>line(svg,a,b,'cs-neighbor'));
    if (site.type==='face') {
      const axis=site.xyz.findIndex(v=>v!==.5);
      const u=(axis+1)%3,v=(axis+2)%3;
      const face=[[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>{
        const w=site.xyz.slice(); w[u]=a;w[v]=b; return project(w).join(',');
      });
      svg.append(svgNode('polygon',{points:face.join(' '),class:'cs-share-plane'}));
    }
    cell(svg,[0,0,0],'cs-edge');
    const q=svgNode('g',{transform:`translate(${project(site.xyz).join(' ')})`,class:'cs-selected'});
    q.append(svgNode('circle',{r:9,class:'cs-share-halo'}),shape(site));
    svg.append(q);
    const question=document.createElement('p');
    question.textContent=site.type==='corner'?'看看相交的格線：每個軸上，選中的角落兩側都各有一個晶胞位置，排成 2 × 2 × 2。':site.type==='face'?'找出共用的那一面：著色面是原晶胞與鄰胞相接的面。':'這個位置在晶胞內，沒有落在晶胞的面或角上。';
    context.replaceChildren(svg,question);
  }
  function render(focusId) {
    const site=points().find(p=>p.id===selected);
    controls.querySelectorAll('[data-cs-structure]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.csStructure===structure)));
    siteControls.querySelectorAll('[data-cs-select]').forEach(el=>{
      el.hidden=!structures[structure].types.includes(el.dataset.csSelect);
      el.setAttribute('aria-pressed',String(site.type===el.dataset.csSelect));
    });
    if(crosscheck)crosscheck.hidden=structure!=='ab';
    setDiagram(focusId);
    setNeighbors(site);
    note.textContent='目前選中：'+site.name+(structure==='ab'?(site.type==='body'?'（B）':'（A）'):'')+'。';
    result.hidden=true;
    reveal.setAttribute('aria-expanded','false');
    reveal.textContent='揭曉分攤與整格總數';
    result.textContent=`${kind[site.type].name}由 ${kind[site.type].share} 個晶胞分攤，一格算 ${kind[site.type].fraction} 顆。${structures[structure].name} 每個晶胞：${structures[structure].total}`;
  }
  controls.addEventListener('click',e=>{
    const button=e.target.closest('[data-cs-structure]');
    if (!button || !Object.hasOwn(structures,button.dataset.csStructure)) return;
    structure=button.dataset.csStructure;
    if (!points().some(p=>p.id===selected)) selected='c000';
    render();
  });
  siteControls.addEventListener('click',e=>{
    const button=e.target.closest('[data-cs-select]');
    const target=button && points().find(p=>p.type===button.dataset.csSelect);
    if(target){ selected=target.id; render(); }
  });
  function pointAction(e) {
    if (e.type==='keydown') {
      if (!['Enter',' '].includes(e.key)) return;
      e.preventDefault();
    }
    const p=e.target.closest('[data-cs-point]');
    if(!p)return;
    selected=p.dataset.csPoint;
    render(selected);
  }
  diagram.addEventListener('click',pointAction);
  diagram.addEventListener('keydown',pointAction);
  reveal.addEventListener('click',()=>{
    result.hidden=!result.hidden;
    reveal.setAttribute('aria-expanded',String(!result.hidden));
    reveal.textContent=result.hidden?'揭曉分攤與整格總數':'收起分攤結果';
  });
  render();
  controls.querySelectorAll('[data-cs-structure]').forEach(el=>el.disabled=false);
  live.hidden=false;
  fallback.hidden=true;
})();
