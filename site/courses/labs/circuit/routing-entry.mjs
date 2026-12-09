import {initial,parameters} from './routing-lesson.mjs';
export const routingLesson='routing-grid';
export function routingURL(state){
 return '/principle-explorer-pages/courses/labs/circuit/?'+new URLSearchParams({tool:'cad',example:routingLesson,...parameters(state)});
}
export function oldRoutingDestination(params){
 return (!params.has('course')||params.get('course')==='vlsi-design')&&params.get('lab')==='routing'
  ?routingURL(initial(params)):null;
}
export function routingEntry(params){
 return params.get('tool')==='cad'&&params.get('example')===routingLesson?initial(params):null;
}
