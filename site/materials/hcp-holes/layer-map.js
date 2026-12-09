(function(root,factory){
  if(typeof module==='object'&&module.exports) module.exports=factory();
  else root.HcpLayerMap=factory();
}(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const viewBox='0 0 250 226';
  const eps=1e-7;
  const number=x=>{
    if(typeof x==='number')return x;
    const [a,b]=String(x).split('/');
    return b===undefined?Number(a):Number(a)/Number(b);
  };
  const rounded=x=>Number(x.toFixed(3));
  const project=([u,v])=>[rounded(109+58*(u-v/2)),rounded(119-29*Math.sqrt(3)*v)];
  const equal=(x,y)=>Math.abs(x-y)<eps;
  const coincides=(a,b)=>equal(a[0],b[0])&&equal(a[1],b[1]);
  const within=(v)=>v>=-eps&&v<1-eps;
  const inCell=xyz=>xyz.every(within);
  function geometry(site,layer){
    if(layer!=='upper'&&layer!=='lower') throw new TypeError('HcpLayerMap expects upper or lower');
    const fractional=site.fractional.map(number);
    const lower=Math.floor((fractional[2]+eps)*2)/2;
    const z=layer==='lower'?lower:lower+.5;
    const shift=equal(z-Math.floor(z),.5)?[2/3,1/3]:[0,0];
    const hole=project(fractional);
    const atoms=[];
    for(let v=-5;v<=5;v++)for(let u=-5;u<=5;u++){
      const xyz=[u+shift[0],v+shift[1],z], xy=project(xyz);
      if(xy[0]>=12&&xy[0]<=238&&xy[1]>=17&&xy[1]<=171) atoms.push({xyz,xy});
    }
    const neighbors=site.neighbors.map(p=>p.map(number)).filter(p=>equal(p[2],z))
      .map(xyz=>({xyz,xy:project(xyz),outside:!inCell(xyz)}));
    return {hole,z,atoms,neighbors,coincident:atoms.some(p=>coincides(p.xy,hole)),
      cell:[[0,0],[1,0],[1,1],[0,1]].map(project)};
  }
  const circle=([cx,cy],r,style)=>`<circle cx="${cx}" cy="${cy}" r="${r}" style="${style}"/>`;
  const line=([x1,y1],[x2,y2],style)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="${style}"/>`;
  const label=(x,y,txt,style)=>`<text x="${x}" y="${y}" style="font:600 13px system-ui,sans-serif;${style}">${txt}</text>`;
  function render(site,layer,revealed=false){
    const g=geometry(site,layer), lower=layer==='lower';
    const layerName=lower?'孔下方這一層':'孔上方這一層';
    const atomColor=lower?'#72b1ce':'#ad9ade';
    const detail=g.coincident?'孔標記與這層的某個球心投影重疊，其他格點分布在周圍；俯視重合不代表高度相同。':'孔標記位於這層球心圍成的正三角形中央。請沿孔周圍找距離相同且最靠近的圓心。';
    const full= revealed ? ' 本層最近鄰 '+g.neighbors.length+' 顆。虛線外環代表相對於半開原胞的胞外點。' : ' 虛線菱形標示參考原胞的平面投影。相鄰兩層方向一致，請分開觀察。';
    const out=[`<title>${layerName}的球心俯視圖</title><desc>${detail}${full}</desc>`,
      '<g aria-hidden="true">',
      '<rect x="1" y="1" width="248" height="224" rx="12" style="fill:#102637;stroke:#7495a7;stroke-width:1"/>',
      `<polygon points="${g.cell.map(p=>p.join(',')).join(' ')}" style="fill:#3a6675;fill-opacity:.32;stroke:#99bfcb;stroke-width:1.4;stroke-dasharray:4 3"/>`,
      ...g.atoms.map(p=>circle(p.xy,5,`fill:${atomColor};stroke:#0b2030;stroke-width:1.1`))];
    if(revealed){
      out.push(...g.neighbors.filter(p=>!coincides(p.xy,g.hole)).map(p=>
        line(g.hole,p.xy,'stroke:#ffdb90;stroke-width:2;stroke-dasharray:3 2')));
      g.neighbors.forEach(p=>{
        out.push(circle(p.xy,coincides(p.xy,g.hole)?11.5:8,
          p.outside?'fill:none;stroke:#ffdb90;stroke-width:2;stroke-dasharray:3 2':'fill:none;stroke:#ffdb90;stroke-width:2'));
      });
    }
    const[x,y]=g.hole;
    out.push(circle(g.hole,8,'fill:none;stroke:#fff7cb;stroke-width:1.7'));
    out.push(line([x-2.5,y],[x+2.5,y],'stroke:#fff7cb;stroke-width:1.6;stroke-linecap:round'),
      line([x,y-2.5],[x,y+2.5],'stroke:#fff7cb;stroke-width:1.6;stroke-linecap:round'),
      '<path d="M12 179H238" style="fill:none;stroke:#476e81"/>');
    if(!revealed){
      out.push(label(13,198,'⊕ 孔投影  ·  虛線框：參考晶胞','fill:#edf5fa'));
    }else{
      out.push(label(13,197,g.coincident?'同心：投影重合，高度不同':'虛線：等距鄰居的投影','fill:#edf5fa'),
        label(13,216,'虛線外環：半開原胞以外','fill:#ffdb90'));
    }
    out.push('</g>');
    return out.join('');
  }
  return Object.freeze({viewBox,geometry,render});
}));
