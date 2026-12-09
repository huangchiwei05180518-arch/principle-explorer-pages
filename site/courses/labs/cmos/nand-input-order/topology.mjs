import {svg,label,wire} from '../../workspace/svg.mjs';

export function renderNandTimingTopology(deck){
 const read=(name)=>{
  const row=deck.split('\n').find(line=>line.startsWith(name+' '));
  if(!row)throw new Error('missing '+name);
  return row.trim().split(/\s+/);
 };
 const up=read('MN1'),down=read('MN2'),yCap=read('Cload'),xCap=read('Cinternal');
 if(up[3]!==down[1]||up[1]!==yCap[1]||down[1]!==xCap[1]||
   [down[3],xCap[2],yCap[2]].some(v=>v!=='0'))throw new Error('timing topology mismatch');
 const pins={y:34,x:119,g:208},grid={branch:259,left:124};
 const ink='#203940',capColor='#963c1a';
 const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+ink+'"/>';
 const ground=(x,y,c)=>wire('M'+(x-11)+' '+y+'h22M'+(x-7)+' '+(y+5)+'h14M'+(x-3)+' '+(y+10)+'h6',c);
 const lane=(id,io,high,low)=>{const mid=(high+low)/2;return wire('M124 '+high+'V'+(mid-14)+'H112V'+(mid+14)+'H124V'+low)+wire('M104 '+(mid-12)+'v24M60 '+mid+'H104')+label(43,mid+5,io,'font-weight="bold"')+label(143,mid+5,id);};
 const value=(c)=>Number(c[3].slice(0,-1)).toFixed(2).replace(/\.00$/,'')+' fF';
 const capacitor=(y,c)=>wire('M'+grid.left+' '+y+'H'+grid.branch+'v18m-12 0h24m-24 7h24m-12 0v17',capColor)+ground(grid.branch,y+42,capColor)+label(280,y+20,value(c),'fill="'+capColor+'" font-weight="bold"');
 return svg(360,245,'NAND 下拉路徑與兩個負載電容',label(27,19,'下拉與負載（上拉網路略）','font-size="15" font-weight="bold"')+
   lane(up[0],up[2],pins.y,pins.x)+lane(down[0],down[2],pins.x,pins.g)+ground(grid.left,pins.g,ink)+
   capacitor(pins.y,yCap)+capacitor(pins.x,xCap)+dot(grid.left,pins.y)+dot(grid.left,pins.x)+
   label(105,pins.y+4,'Y','font-weight="bold"')+label(105,pins.x+5,'X','font-weight="bold"')+label(143,216,'GND')+
   label(27,238,'X = '+xCap[1]+'（兩顆 NMOS 中間）','font-size="14"'));
}
