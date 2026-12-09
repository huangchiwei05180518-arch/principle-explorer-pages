export const placementLesson='placement-grid';
const optionStep=s=>{const n=Number(s);return Number.isInteger(n)&&n>=0&&n<=4?n:0;};
export function placementURL(step=0){
 const p=new URLSearchParams({tool:'cad',example:placementLesson,step:optionStep(String(step))});
 return '/principle-explorer-pages/courses/labs/circuit/?'+p;
}
export function oldPlacementDestination(params){
 return (!params.has('course')||params.get('course')==='vlsi-design')&&params.get('lab')==='placement'
  ?placementURL(params.get('step')):null;
}
export function placementEntry(params){
 return params.get('tool')==='cad'&&params.get('example')===placementLesson?optionStep(params.get('step')):null;
}
