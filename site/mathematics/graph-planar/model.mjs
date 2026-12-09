export const ids=['A','B','C','D'],edges=['AB','AC','AD','BC','BD','CD'];
const xy={A:[32,32],B:[278,32],C:[278,206]},cross=[32,206],flat=[191,92];
export function coords(t){if(!Number.isFinite(t)||t<0||t>1)throw Error('position outside path');return {...xy,D:cross.map((n,i)=>n+(flat[i]-n)*t)};}
export const faces={complete:[['A','B','D'],['B','C','D'],['C','A','D']],cut:[['A','B','D','C'],['B','C','D']]};
const fills=['#e6edd5','#f5ddb1','#daebed'];
export function picture(t=0,mark=false,cut=false){
 if((mark||cut)&&t!==1)throw Error('faces only on noncrossing drawing');const p=coords(t),active=edges.filter(v=>!cut||v!=='AD'),arr=faces[cut?'cut':'complete'];
 let s='<rect width="330" height="239" rx="10" fill="#faf8f1"/>';
 if(mark)arr.forEach((list,i)=>{s+='<polygon points="'+list.map(v=>p[v].join(',')).join(' ')+'" fill="'+fills[i]+'"/>';});
 for(const e of active){const [u,v]=[...e].map(x=>p[x]);s+='<line x1="'+u[0]+'" y1="'+u[1]+'" x2="'+v[0]+'" y2="'+v[1]+'" stroke="#465e53" stroke-width="3"/>';}
 if(mark){const spots=cut?[[151,72],[251,106]]:[[142,48],[251,106],[167,103]];arr.forEach((_,i)=>{const [x,y]=spots[i];s+='<g transform="translate('+x+' '+y+')"><circle r="9.2" fill="white" stroke="#637767"/><text y="3.9" text-anchor="middle" fill="#163e31" font-size="11" font-weight="700">'+(i+1)+'</text></g>';});s+='<text x="80" y="204" text-anchor="middle" font-size="13" font-weight="700" fill="#495d51">外側面</text>';}
 for(const id of ids){const [x,y]=p[id];s+='<g transform="translate('+x+' '+y+')"><circle r="13" fill="'+(id==='D'?'#ffe6af':'white')+'" stroke="#355847" stroke-width="2"/><text y="5" text-anchor="middle" fill="#163e31" font-size="15" font-weight="700">'+id+'</text></g>';}
 const desc=t===0?'外框加兩條對角線，有一個未標為頂點的交叉':t===1?'D 位於三角形 ABC 內，無交叉':'D 換位置途中，不能在這一幀套面數公式';return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 239" role="img" aria-label="'+desc+'；頂點 A、B、C、D；邊 '+active.join('、')+(mark?'；'+arr.length+' 個內部面與 1 個外側面':'')+'">'+s+'</svg>';
}
