export const atpgLesson='atpg-mux-branch';
export function atpgURL(step){
 const params=new URLSearchParams({lesson:atpgLesson,tool:'test'});
 if(step!==null&&step!==undefined)params.set('step',String(step));
 return '/principle-explorer-pages/courses/labs/circuit/?'+params;
}
export function oldAtpgDestination(params){
 if(params.get('lab')!=='atpg'||params.get('course')&&params.get('course')!=='vlsi-test')return null;
 return atpgURL(params.get('step')??0);
}
