(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StackMap = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const viewBox = '0 0 304 224';
  const s = 42, h = Math.sqrt(3) * s / 2;
  const origin = [152, 102];
  const A = [0, 0], B = [s / 2, h / 3], C = [0, 2*h/3];
  const S = [-s/2,h/3], T = [s/2,h/3];
  const triangleA = [S,T,[0,-2*h/3]], triangleC = [S,T,[0,4*h/3]];
  function xy([x,y]) { return [+(x+origin[0]).toFixed(3), +(y+origin[1]).toFixed(3)]; }
  function dots(offset) {
    const out = [];
    for (let row=-2;row<=2;row++) for (let col=-4;col<=4;col++) {
      const p=[(col+row/2)*s+offset[0],row*h+offset[1]];
      const [x,y]=xy(p);
      if(x>=24 && x<=280 && y>=26 && y<=177) out.push(p);
    }
    return out;
  }
  const circle = (p,r,attrs) => {
    const [cx,cy]=xy(p);
    return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" '+attrs+'/>';
  };
  const polygon = (pts,attrs) => '<polygon points="'+pts.map(p=>xy(p).join(',')).join(' ')+'" '+attrs+'/>';
  const label = (x,y,t,attrs='') => {
    // Scoped, explicit SVG text paint: page-wide figure rules otherwise mask the legend colors.
    const value=k=>(attrs.match(new RegExp(k+'="([^"]+)"'))||[])[1];
    const styles='font-family:system-ui,sans-serif;fill:'+value('fill')+';font-size:'+value('font-size')+'px;font-weight:'+(value('font-weight')||'500')+';'+(value('style')||'');
    return '<text x="'+x+'" y="'+y+'" '+attrs.replace(/ style="[^"]*"/,'')+' style="'+styles+'">'+t+'</text>';
  };
  function strokeEdge(a,b,attrs) {
    const [x1,y1]=xy(a),[x2,y2]=xy(b);
    return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attrs+'/>';
  }
  function diamond(p,r,attrs) {
    const [x,y]=p;
    return polygon([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],attrs);
  }
  function render(register) {
    if (register !== null && register !== 'A' && register !== 'C')
      throw new TypeError('StackMap.render expects null, A or C');
    const state = register===null?'第三層還沒放上去。':register==='A'?'第三層的點與底層 A 的投影位置重合。':'第三層的點落在底層 A 沒有圓心的新位置。';
    const parts = [
      '<title>從正上方比較兩組密堆積凹槽</title>',
      '<desc>第一層 A 圓環、第二層 B 實點。兩個三角形都以 B 層的三個球心為頂點，共用中間兩個 B 點。'+state+'符號只標球心位置，不是實球的大小。</desc>',
      label(16,19,'Top view · centers','fill="#20352e" font-size="13" font-weight="700"'),
      '<g aria-hidden="true">',
      ...dots(A).map(p=>circle(p,6,'fill="none" stroke="#237394" stroke-width="1.7"')),
      ...dots(B).map(p=>circle(p,4,'fill="#d29451"')),
      polygon(triangleA,'fill="#237394" fill-opacity=".14" stroke="#237394" stroke-width="1.7"'),
      polygon(triangleC,'fill="#684583" fill-opacity=".14" stroke="#684583" stroke-width="1.7" stroke-dasharray="4 2"'),
      strokeEdge(S,T,'stroke="#985014" stroke-width="2.5"'),
      ...[S,T,triangleA[2],triangleC[2]].map(p=>circle(p,4.4,'fill="#d29451" stroke="#20352e" stroke-width=".9"'))
    ];
    if(register!==null) {
      const layer=register==='A'?A:C;
      parts.push(...dots(layer).map(p=>diamond(p,register==='A'?3.5:4.8,'data-packing-layer="3" fill="#91b66f" stroke="#20352e" stroke-width="1.1"')));
    }
    if(register!=='A') parts.push(circle(A,2.5,'fill="#237394"'));
    if(register!=='C') parts.push(circle(C,3,'fill="#684583"'));
    parts.push(
      '<path d="M177 94 L158 100 M177 135 L158 128" fill="none" stroke="#20352e" stroke-width="1.4"/>',
      '<rect x="177" y="84" width="17" height="19" rx="2" fill="#dce9ef" stroke="#237394"/>',
      label(185.5,98,'1','text-anchor="middle" fill="#345f83" font-size="15" font-weight="700"'),
      '<rect x="177" y="127" width="17" height="19" rx="2" fill="#eee4f3" stroke="#684583"/>',
      label(185.5,141,'2','text-anchor="middle" fill="#684583" font-size="15" font-weight="700"'),
      '<path d="M15 184H289" stroke="#596b61"/>',
      '<circle cx="20" cy="202" r="5" fill="none" stroke="#237394" stroke-width="1.6"/>',
      label(30,207,'Layer A','fill="#345f83" font-size="13"'),
      '<circle cx="98" cy="202" r="4.5" fill="#d29451"/>',
      label(108,207,'Layer B','fill="#345f83" font-size="13"')
    );
    if(register!==null) parts.push(
      '<path d="M197 196 L203 202 L197 208 L191 202 Z" fill="#91b66f"/>',
      label(210,207,'Layer 3','fill="#345f83" font-size="13"')
    );
    parts.push('</g>');
    return parts.join('');
  }
  return Object.freeze({viewBox,render});
}));
