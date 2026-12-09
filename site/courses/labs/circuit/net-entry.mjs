const legacyId={p:'x',g:'g1',h:'g2'};
const byId={x:'p',g1:'g',g2:'h'};
export const legacyNetId=key=>Object.hasOwn(legacyId,key)?legacyId[key]:'x';
export const legacyNetKey=id=>Object.hasOwn(byId,id)?byId[id]:null;
export function practiceURL(key='p'){
 return '/principle-explorer-pages/courses/labs/circuit/?'+new URLSearchParams({lesson:'u1-full-adder',tool:'net',net:Object.hasOwn(legacyId,key)?key:'p'});
}
export function oldPracticeDestination(params){
 if(params.get('lab')!=='hypergraph'||(params.get('course')&&params.get('course')!=='vlsi-design')||params.get('preset')==='lecture')return null;
 return practiceURL(params.get('net'));
}
