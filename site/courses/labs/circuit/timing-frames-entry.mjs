export const u5FramesLesson='u5-two-frames';
export const framesSettings=Object.freeze({feed:'q',capture:'d',observe:'y',enable:'b',level0:0,level1:1,fault:'d:0'});
export function framesFixture(){
 return {version:1,title:'U5 兩拍時間框架｜A → D、Q AND B → Y',stimulus:'b',load:20,bits:{a:1,b:0,q:0},nodes:[
  {id:'a',type:'INPUT',name:'A',pins:[]},{id:'b',type:'INPUT',name:'B',pins:[]},{id:'q',type:'INPUT',name:'Q 回接',pins:[]},
  {id:'d',type:'BUF',name:'D',pins:['a']},{id:'g',type:'AND',name:'AND',pins:['q','b']},{id:'y',type:'OUTPUT',name:'Y',pins:['g']}]};
}
