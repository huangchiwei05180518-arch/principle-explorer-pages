export const u5DelayLesson='u5-two-vector-delay';
export const delaySettings=Object.freeze({a:'a',b:'b',observe:'y',site:'a',aTime:1000,bTime:6000,late:false,gateDelay:1000,extra:3000,sample:3000});
export function delayFixture(){return {version:1,title:'U5 兩向量延遲｜A 與 B → AND',stimulus:'a',load:20,bits:{a:0,b:1},nodes:[
 {id:'a',type:'INPUT',name:'A',pins:[]},{id:'b',type:'INPUT',name:'B',pins:[]},
 {id:'g',type:'AND',name:'AND',pins:['a','b']},{id:'y',type:'OUTPUT',name:'Y',pins:['g']}
]};}
